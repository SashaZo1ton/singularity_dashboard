import type { MetricId } from "./sri";

/**
 * Automated metric sources.
 *
 * ── What this is ─────────────────────────────────────────────────────────────
 * A declarative description of where each index metric can be fetched from and
 * how to pull a number out of the response. The ingestion pipeline
 * (`server/metrics/`) reads this; nothing here executes on its own.
 *
 * ── Why sources start unverified ─────────────────────────────────────────────
 * Every descriptor carries `verified: false` until someone has actually run
 * `pnpm metrics:probe` against the live endpoint and confirmed that the URL
 * responds and the extractor returns a sane number. The pipeline REFUSES to
 * ingest from an unverified source.
 *
 * This is deliberate. A scraper that silently returns the wrong number is worse
 * than a stale hand-entered value, because the dashboard's entire credibility
 * rests on its figures. The first probe, on 2026-12-27, proved the point: of four
 * candidate sources two were dead ends and the other two parsed cleanly into
 * wrong numbers (25% for GPQA Diamond, 91.3% for ARC-AGI-2).
 *
 * ── Not every metric can be automated ────────────────────────────────────────
 * Most of these metrics have no authoritative machine-readable publisher at
 * all: humanoid deployment counts and fusion investment totals
 * are analyst estimates that appear in prose reports, and per-vendor quantum
 * figures use incompatible measurement conventions. Those are listed in
 * `MANUAL_ONLY` with the reason. Pretending otherwise would mean inventing a
 * source, which is exactly the failure this design is built to prevent.
 */

/** How to pull a value out of a fetched payload. */
export type ExtractorSpec =
  | {
      kind: "json";
      /**
       * Dot/bracket path into the parsed JSON, e.g. `results[0].score` or
       * `data.gpu.price_per_flop`. Array indices and wildcards are supported;
       * see `server/metrics/extract.ts`.
       */
      path: string;
    }
  | {
      kind: "json-max";
      /** Path to an array of records. */
      path: string;
      /** Field within each record to maximise over — e.g. best leaderboard score. */
      field: string;
    }
  | {
      kind: "csv-max";
      /** Column to maximise over, by header name. */
      field: string;
    }
  | {
      kind: "csv-latest-ratio";
      /** Only rows whose columns hold exactly these values; "" means empty. */
      where: Record<string, string>;
      /** ISO date column: the newest row not dated in the future is used. */
      latestBy: string;
      numerator: string;
      denominator: string;
    }
  | {
      kind: "regex";
      /** Must contain exactly one capturing group holding the number. */
      pattern: string;
      flags?: string;
    }
  | {
      kind: "regex-max";
      pattern: string;
      flags?: string;
    };

export interface MetricSource {
  metricId: MetricId;
  /** Human-readable publisher name, shown as provenance in the UI. */
  publisher: string;
  /** Landing page a human can open to check the value by eye. */
  homepage: string;
  /** Endpoint the pipeline fetches. */
  url: string;
  /** Response handling. */
  format: "json" | "text" | "zip";
  /** File to read inside the archive; required when `format` is "zip". */
  zipEntry?: string;
  extractor: ExtractorSpec;
  /**
   * Multiplier applied to the extracted number to reach the metric's unit.
   * E.g. a source publishing a 0-1 fraction for a percentage metric uses 100.
   */
  scale?: number;
  /**
   * CSV column holding each entry's ISO date. When set, a reading is dated by
   * the newest entry instead of by the fetch, so a file that stopped being
   * updated ages like the old data it is.
   */
  asOfField?: string;
  /** Decimal places to keep after scaling, for sources with long fractions. */
  decimals?: number;
  /**
   * Plausibility bounds in the metric's own unit. A fetched value outside this
   * range is rejected outright — this is the main guard against a redesigned
   * page returning a page number, a year, or an HTTP error code.
   */
  min: number;
  max: number;
  /**
   * Largest accepted relative change from the currently stored value, as a
   * fraction. A benchmark score does not jump 60% overnight; if it appears to,
   * the extractor is far likelier to be broken than the world to have changed.
   * Omit for metrics that genuinely can step (a new hardware generation).
   */
  maxRelativeChange?: number;
  /** True when the metric should only ever move one way. */
  direction?: "increasing" | "decreasing";
  /**
   * Set to true ONLY after `pnpm metrics:probe` confirms this source live.
   * The pipeline skips anything still false.
   */
  verified: boolean;
}

/**
 * Metrics with no automated source, each with the reason why.
 *
 * Two kinds appear here: values that no one publishes as a series (analyst
 * estimates, subjective ratings) and values that are published but only as
 * one-off announcements with no stable machine-readable endpoint. Both are
 * recorded decisions rather than oversights — `metricSources.test.ts` fails if
 * a metric is neither sourced nor listed here.
 */
export const MANUAL_ONLY: Partial<Record<MetricId, string>> = {
  mmlu: "Effectively saturated and no longer tracked on a canonical leaderboard; vendors quote it in release notes.",
  logical_qubits:
    "Announced per-vendor in press releases; no cross-vendor register publishes a comparable count.",
  quantum_error_rate:
    "Reported per-device under differing measurement conventions, so no single series is meaningful.",
  quantum_volume:
    "An IBM-defined metric that most vendors no longer report; no shared leaderboard exists.",
  fusion_q_factor:
    "Records are announced by individual facilities (NIF, EAST, JET) with no central register.",
  humanoid_units_deployed:
    "Deployment counts are analyst estimates published in prose reports; no registry exists.",
  humanoid_unit_cost:
    "Unitree G1 base list price is a per-model proxy, not a blended fleet-cost series.",
  behavior_1k:
    "An annual challenge: organisers announce the final standings once a year, with no data file.",
  fusion_investment:
    "Cumulative private investment is reported annually by the Fusion Industry Association as a PDF.",
  global_ai_compute:
    "Derived by hand from Epoch AI's quarterly chip sales; the latest quarters are always incomplete, so the cut-off needs judgement.",
  plasma_confinement:
    "Records are announced by individual facilities; no central register publishes them.",
};

/**
 * Automated sources, enabled and not. See the module comment for the gate.
 *
 * Deliberately conservative: only metrics that genuinely have a public,
 * structured publisher appear here. Probed on 2026-12-27.
 */
export const METRIC_SOURCES: readonly MetricSource[] = [
  {
    // Off on purpose. The file is reachable and parses, but its newest entry
    // is from February 2026 and its best score is 79.2%, so fetching it hourly
    // would stamp ten-month-old data as fresh. Enable it if the publisher
    // resumes updates.
    metricId: "swe_bench_verified",
    publisher: "SWE-bench",
    homepage: "https://www.swebench.com/",
    url: "https://raw.githubusercontent.com/SWE-bench/swe-bench.github.io/master/data/leaderboards.json",
    format: "json",
    // Index 2 is the "Verified" board.
    extractor: {
      kind: "json-max",
      path: "leaderboards[2].results",
      field: "resolved",
    },
    min: 0,
    max: 100,
    maxRelativeChange: 0.35,
    direction: "increasing",
    verified: false,
  },
  {
    metricId: "arc_agi_2",
    publisher: "ARC Prize",
    homepage: "https://arcprize.org/leaderboard",
    url: "https://arcprize.org/leaderboard",
    format: "text",
    // Reads the accessible label of the first-ranked ARC-AGI-2 cell. Matching
    // the first percentage after "ARC-AGI-2" instead picks up 91.3%, a Kaggle
    // score the page excludes from its ranking.
    extractor: {
      kind: "regex",
      pattern:
        'aria-label="([0-9]{1,3}(?:\\.[0-9]+)?)%\\. [^"]{0,60}\\b1st place on ARC-AGI-2\\.',
    },
    min: 0,
    max: 100,
    maxRelativeChange: 0.5,
    direction: "increasing",
    verified: true,
  },
  {
    metricId: "gpqa_diamond",
    publisher: "Epoch AI Benchmarking Hub",
    homepage: "https://epoch.ai/benchmarks/gpqa-diamond",
    // The public download (CC BY 4.0). The hub page itself has no scores in its
    // HTML.
    url: "https://epoch.ai/data/benchmark_data.zip",
    format: "zip",
    zipEntry: "gpqa_diamond.csv",
    extractor: { kind: "csv-max", field: "mean_score" },
    scale: 100,
    decimals: 1,
    min: 0,
    max: 100,
    maxRelativeChange: 0.3,
    direction: "increasing",
    verified: true,
  },
  {
    metricId: "osworld_2",
    publisher: "OSWorld 2.0, via Epoch AI",
    homepage: "https://osworld-v2.xlang.ai/",
    url: "https://epoch.ai/data/benchmark_data.zip",
    format: "zip",
    zipEntry: "osworld_2_external.csv",
    // Tasks finished in full. The file also has a partial-credit score.
    extractor: { kind: "csv-max", field: "Binary accuracy" },
    asOfField: "Release date",
    scale: 100,
    decimals: 1,
    min: 0,
    max: 100,
    maxRelativeChange: 1,
    direction: "increasing",
    verified: true,
  },
  {
    metricId: "remote_labor_index",
    publisher: "Remote Labor Index, via Epoch AI",
    homepage: "https://epoch.ai/benchmarks",
    url: "https://epoch.ai/data/benchmark_data.zip",
    format: "zip",
    zipEntry: "rli_external.csv",
    extractor: { kind: "csv-max", field: "Score" },
    asOfField: "Release date",
    scale: 100,
    decimals: 1,
    min: 0,
    max: 100,
    // The record nearly doubled in one step in November 2026.
    maxRelativeChange: 1,
    direction: "increasing",
    verified: true,
  },
  {
    metricId: "ai_chip_price",
    publisher: "Epoch AI chip sales (estimate)",
    homepage: "https://epoch.ai/data/ai-chip-sales",
    url: "https://epoch.ai/data/ai_chip_sales.zip",
    format: "zip",
    zipEntry: "chip_types.csv",
    // Nvidia's newest chip, skipping the cut-down versions made for China.
    extractor: {
      kind: "csv-latest-ratio",
      where: { Designer: "Nvidia", "Primarily for Chinese market": "" },
      latestBy: "Release date",
      numerator: "Cost per chip (approx.)",
      denominator: "8-bit OP/s",
    },
    // Dollars per OP/s to dollars per PFLOP/s.
    scale: 1e15,
    decimals: 0,
    min: 100,
    max: 100000,
    maxRelativeChange: 0.7,
    verified: true,
  },
];

const BY_METRIC = new Map(METRIC_SOURCES.map(s => [s.metricId, s]));

export function getMetricSource(id: MetricId): MetricSource | undefined {
  return BY_METRIC.get(id);
}

/** Sources cleared for use by the ingestion pipeline. */
export function getVerifiedSources(): MetricSource[] {
  return METRIC_SOURCES.filter(s => s.verified);
}

/** Why a metric has no automated source, if it has none. */
export function getManualReason(id: MetricId): string | undefined {
  return MANUAL_ONLY[id];
}
