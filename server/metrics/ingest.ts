import { getVerifiedSources, type MetricSource } from "@shared/metricSources";
import { SINGULARITY_THRESHOLDS } from "@shared/sri";
import { extract, latestCsvDate } from "./extract";
import { readPayload } from "./payload";
import { validateValue } from "./validate";
import { loadMetricOverlay, recordReading, saveMetricValue } from "./store";

/**
 * The ingestion pipeline.
 *
 * For each verified source: fetch, extract a number, validate it against the
 * plausibility rules, and persist it only if it passes. Every attempt is logged
 * either way.
 *
 * Design commitments worth keeping:
 * - A failure never clears a value. The previous number stays in place; the
 *   dashboard falls back to the compiled-in default only if nothing was ever
 *   stored.
 * - Unverified sources are skipped entirely. See `shared/metricSources.ts`.
 * - `fetchImpl` is injectable so the whole pipeline is testable without a
 *   network, which is the only way to test it honestly.
 */

const FETCH_TIMEOUT_MS = 20_000;
const USER_AGENT = "SingularityDashboard/2.0 (Metric Ingestion)";

const ACCEPT: Record<MetricSource["format"], string> = {
  json: "application/json",
  text: "text/html,*/*",
  zip: "application/zip",
};

export type FetchLike = (
  url: string,
  init?: { signal?: AbortSignal; headers?: Record<string, string> }
) => Promise<{
  ok: boolean;
  status: number;
  text: () => Promise<string>;
  arrayBuffer?: () => Promise<ArrayBuffer>;
}>;

export interface IngestOutcome {
  metricId: string;
  publisher: string;
  status: "accepted" | "rejected" | "unchanged" | "error";
  value?: number;
  previous?: number;
  reason?: string;
  /** ISO date of the data itself, for sources that declare `asOfField`. */
  asOf?: string;
}

export interface IngestReport {
  attempted: number;
  accepted: number;
  rejected: number;
  errors: number;
  skippedUnverified: number;
  outcomes: IngestOutcome[];
  ranAt: string;
}

/** Fetch and validate one source. Pure of persistence; returns what happened. */
export async function ingestSource(
  source: MetricSource,
  previous: number | undefined,
  fetchImpl: FetchLike
): Promise<IngestOutcome> {
  const base = { metricId: source.metricId, publisher: source.publisher };

  let payload: string;
  try {
    const response = await fetchImpl(source.url, {
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      headers: {
        "User-Agent": USER_AGENT,
        Accept: ACCEPT[source.format],
      },
    });

    if (!response.ok) {
      return {
        ...base,
        status: "error",
        reason: `HTTP ${response.status}`,
        previous,
      };
    }

    payload = await readPayload(source, response);
  } catch (error) {
    return {
      ...base,
      status: "error",
      reason: error instanceof Error ? error.message : String(error),
      previous,
    };
  }

  const extracted = extract(source.extractor, payload);
  if (!extracted.ok) {
    return { ...base, status: "rejected", reason: extracted.reason, previous };
  }

  const validated = validateValue(source, extracted.value, { previous });
  if (!validated.ok) {
    return { ...base, status: "rejected", reason: validated.reason, previous };
  }

  const reading = { ...base, value: validated.value, previous };
  const unchanged = previous !== undefined && validated.value === previous;
  const status = unchanged ? "unchanged" : "accepted";
  if (!source.asOfField) return { ...reading, status };

  const asOf = latestCsvDate(source.asOfField, payload);
  if (!asOf) {
    return {
      ...base,
      status: "rejected",
      reason: `no dates in "${source.asOfField}"`,
      previous,
    };
  }
  return { ...reading, status, asOf };
}

/**
 * Download each file once per run, however many metrics read from it. Several
 * sources are entries in the same Epoch AI archive.
 */
export function shareDownloads(fetchImpl: FetchLike): FetchLike {
  const inFlight = new Map<string, ReturnType<FetchLike>>();
  return (url, init) => {
    const key = `${init?.headers?.Accept ?? ""} ${url}`;
    const existing = inFlight.get(key);
    if (existing) return existing;

    const response = fetchImpl(url, init).then(original => {
      // A response body can only be read once, so the read is shared too.
      let text: Promise<string> | undefined;
      let bytes: Promise<ArrayBuffer> | undefined;
      return {
        ok: original.ok,
        status: original.status,
        text: () => (text ??= original.text()),
        arrayBuffer: original.arrayBuffer
          ? () => (bytes ??= original.arrayBuffer!())
          : undefined,
      };
    });
    inFlight.set(key, response);
    return response;
  };
}

/** The hand-verified value for each metric, the baseline for a first reading. */
const COMPILED_VALUES = new Map(
  SINGULARITY_THRESHOLDS.flatMap(d => d.metrics.map(m => [m.id, m.current]))
);

/**
 * Run every verified source and persist what passes.
 *
 * @param fetchImpl Injected for testing; defaults to global fetch.
 */
export async function ingestAllMetrics(
  fetchImpl: FetchLike = globalThis.fetch as unknown as FetchLike
): Promise<IngestReport> {
  const sources = getVerifiedSources();
  const skippedUnverified =
    (await import("@shared/metricSources")).METRIC_SOURCES.length -
    sources.length;

  const overlay = await loadMetricOverlay();
  const ranAt = new Date().toISOString();

  if (sources.length === 0) {
    console.info(
      "[Metrics] No verified sources configured; nothing to ingest. " +
        "Run `pnpm metrics:probe` and set verified: true on sources that pass."
    );
    return {
      attempted: 0,
      accepted: 0,
      rejected: 0,
      errors: 0,
      skippedUnverified,
      outcomes: [],
      ranAt,
    };
  }

  const sharedFetch = shareDownloads(fetchImpl);
  const outcomes = await Promise.all(
    sources.map(source =>
      ingestSource(
        source,
        // A source's first reading has nothing stored to compare with. Without
        // this fallback the direction and change-rate checks would be skipped
        // on exactly the run most likely to expose a bad extractor.
        overlay.get(source.metricId)?.value ??
          COMPILED_VALUES.get(source.metricId),
        sharedFetch
      )
    )
  );

  let accepted = 0;
  let rejected = 0;
  let errors = 0;

  for (const outcome of outcomes) {
    const source = sources.find(s => s.metricId === outcome.metricId)!;

    if (outcome.status === "accepted" || outcome.status === "unchanged") {
      if (outcome.status === "accepted") accepted++;
      // Saved even when unchanged: confidence decays from the last successful
      // fetch, so a source confirming the same number every hour must keep
      // moving `fetchedAt` or it would age as though nobody had checked it. A
      // source with dated entries is the exception: the data's own date counts.
      await saveMetricValue({
        metricId: source.metricId,
        value: outcome.value!,
        source: source.publisher,
        sourceUrl: source.url,
        fetchedAt: outcome.asOf
          ? new Date(`${outcome.asOf}T00:00:00Z`)
          : new Date(),
      });
    } else if (outcome.status === "rejected") {
      rejected++;
    } else {
      errors++;
    }

    await recordReading({
      metricId: outcome.metricId,
      rawValue: outcome.value ?? null,
      value: outcome.status === "accepted" ? (outcome.value ?? null) : null,
      accepted: outcome.status === "accepted",
      reason: outcome.reason ?? null,
      source: source.publisher,
      attemptedAt: new Date(),
    });

    if (outcome.status === "rejected" || outcome.status === "error") {
      console.warn(
        `[Metrics] ${outcome.metricId} from ${outcome.publisher}: ${outcome.status} — ${outcome.reason}`
      );
    }
  }

  return {
    attempted: sources.length,
    accepted,
    rejected,
    errors,
    skippedUnverified,
    outcomes,
    ranAt,
  };
}
