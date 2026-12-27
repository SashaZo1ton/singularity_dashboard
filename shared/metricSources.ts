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
 * rests on its figures. The URLs below are *candidates* recorded from public
 * knowledge of where this data is published — they are a starting point for the
 * probe, not a claim that they work.
 *
 * ── Not every metric can be automated ────────────────────────────────────────
 * Most of these metrics have no authoritative machine-readable publisher at
 * all: humanoid deployment counts, autonomy levels and fusion investment totals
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
  format: "json" | "text";
  extractor: ExtractorSpec;
  /**
   * Multiplier applied to the extracted number to reach the metric's unit.
   * E.g. a source publishing a 0-1 fraction for a percentage metric uses 100.
   */
  scale?: number;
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
  autonomy_level:
    "A subjective 1-5 rating assigned by this project; there is no external publisher.",
  fusion_investment:
    "Cumulative private investment is reported annually by the Fusion Industry Association as a PDF.",
  gpu_market_maturity:
    "A composite judgement specific to this index rather than a published statistic.",
  multimodal_understanding:
    "No single canonical multimodal benchmark; the value blends several.",
  training_speed:
    "Frontier training durations are rarely disclosed; the value is an informed estimate.",
  global_ai_compute:
    "Aggregate global capacity is estimated by analysts, with wide disagreement between them.",
  plasma_confinement:
    "Records are announced by individual facilities; no central register publishes them.",
};

export const MANUAL_REFERENCES: Partial<
  Record<MetricId, { label: string; homepage: string }>
> = {
  fusion_q_factor: {
    label: "LLNL · National Ignition Facility",
    homepage: "https://annual.llnl.gov/fy-2025/national-ignition-facility-2025",
  },
  plasma_confinement: {
    label: "Chinese Academy of Sciences · EAST",
    homepage:
      "https://english.cas.cn/newsroom/cas_media/202501/t20250121_899052.shtml",
  },
  humanoid_unit_cost: {
    label: "Unitree G1",
    homepage: "https://shop.unitree.com/products/unitree-g1",
  },
  quantum_volume: {
    label: "Quantinuum",
    homepage: "https://www.quantinuum.com/blog/quantum-volume-milestone",
  },
  logical_qubits: {
    label: "QuEra",
    homepage:
      "https://www.quera.com/blog-posts/from-natures-perfect-qubits-to-the-worlds-first-hybrid-quantum-supercomputer",
  },
  fusion_investment: {
    label: "Fusion Industry Association",
    homepage:
      "https://www.fusionindustryassociation.org/fusion-industry-attracts-record-annual-funding-of-4-48bn-raising-total-to-14-24bn/",
  },
};

/**
 * Candidate automated sources. All unverified — see the module comment.
 *
 * Deliberately conservative: only metrics that genuinely have a public,
 * structured publisher appear here.
 */
export const METRIC_SOURCES: readonly MetricSource[] = [
  {
    metricId: "swe_bench_verified",
    publisher: "SWE-bench",
    homepage: "https://www.swebench.com/",
    url: "https://www.swebench.com/verified.json",
    format: "json",
    extractor: { kind: "json-max", path: "results", field: "resolved" },
    min: 0,
    max: 100,
    maxRelativeChange: 0.35,
    direction: "increasing",
    verified: false,
  },
  {
    metricId: "arc_agi_2",
    publisher: "ARC Prize",
    homepage: "https://arcprize.org/results",
    url: "https://arcprize.org/results",
    format: "text",
    extractor: {
      kind: "regex-max",
      pattern:
        'text-neutral-300">[0-9]{1,3}(?:\\.[0-9]+)?%<\\/span><span[^>]*>[\\s\\S]{0,80}?([0-9]{1,3}(?:\\.[0-9]+)?)%',
      flags: "i",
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
    homepage: "https://epoch.ai/data/ai-benchmarking-dashboard",
    url: "https://epoch.ai/data/ai-benchmarking-dashboard",
    format: "text",
    extractor: {
      kind: "regex",
      pattern: "GPQA[^0-9]{0,80}([0-9]{1,3}(?:\\.[0-9]+)?)\\s*%",
      flags: "i",
    },
    min: 0,
    max: 100,
    maxRelativeChange: 0.3,
    direction: "increasing",
    verified: false,
  },
  {
    metricId: "flop_cost",
    publisher: "Epoch AI",
    homepage: "https://epoch.ai/data/machine-learning-hardware",
    url: "https://epoch.ai/data/machine-learning-hardware",
    format: "text",
    extractor: {
      kind: "regex",
      pattern: "\\$([0-9]+(?:\\.[0-9]+)?)\\s*(?:per|/)\\s*petaflop",
      flags: "i",
    },
    min: 1,
    max: 100000,
    maxRelativeChange: 0.5,
    direction: "decreasing",
    verified: false,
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
