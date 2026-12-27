/**
 * Singularity Readiness Index (SRI) — model and metric definitions.
 *
 * This module is the single source of truth for every number the dashboard
 * quotes. It lives in `shared/` because both the browser (HUD panels, countdown)
 * and the server (JARVIS system prompt) must agree on the same values; they
 * previously carried three independent copies that had drifted apart by as much
 * as 30 percentage points.
 *
 * It is deliberately dependency-free and side-effect-free so it can be unit
 * tested and imported from either runtime.
 *
 * ── Methodology ──────────────────────────────────────────────────────────────
 * - Each domain holds metrics with a current value and a "singularity"
 *   threshold. Per-metric progress is clamped to [0, 1]; metrics where lower is
 *   better are scored on a log scale between 100x the threshold (0%) and the
 *   threshold itself (100%).
 * - A domain score is the mean of its metric progresses.
 * - SRI is the weight-normalised sum of domain scores, expressed as a percent.
 * - The projected date comes from a logistic curve fitted by least squares to
 *   the full historical series (see `fitLogisticTrend`).
 *
 * ── Honest limitations ───────────────────────────────────────────────────────
 * - `SINGULARITY_THRESHOLDS` values are hand-maintained; see `METRICS_AS_OF`
 *   for when they were last verified.
 * - `HISTORICAL_SRI` is a *reconstruction*: the index did not exist before this
 *   dashboard, so earlier points are estimates of what the same formula would
 *   have produced. Treat the projected date as a trend illustration, not a
 *   forecast.
 */

import {
  choiceUncertainty,
  combineAsMean,
  combineWeighted,
  combineWeightedIndependent,
  metricConfidence,
  metricUncertainty,
  type MetricProvenance,
  type ProvenanceMix,
} from "./confidence";

// ─────────────────────────────────────────────────────────────────────────────
// Metric definitions
// ─────────────────────────────────────────────────────────────────────────────

export interface MetricThreshold {
  /**
   * Stable identifier. Automated sources and stored values key off this, so it
   * must never change once data has been recorded against it — unlike `name`,
   * which is display text and may be reworded freely.
   */
  id: MetricId;
  name: string;
  current: number;
  threshold: number;
  unit: string;
  description: string;
  /**
   * Range this value could plausibly take, in its own unit. `pnpm metrics:update`
   * rejects anything outside it — a mistyped "855" for SWE-bench is otherwise
   * indistinguishable from a real edit until someone notices the countdown moved.
   */
  plausibleMin: number;
  plausibleMax: number;
  /**
   * ISO date of the evidence behind this specific value — when its source was
   * published or updated, not when someone last looked. `./metricEvidence`
   * records which source that is.
   *
   * Per metric rather than one global date, because updates happen piecemeal:
   * refreshing four AI benchmarks should not silently re-date the fusion
   * numbers nobody looked at.
   */
  verifiedAt: string;
  /**
   * What kind of fact this is — see `@shared/confidence`. Drives how much the
   * index trusts the value and how wide its uncertainty band becomes.
   *
   * Assigned honestly rather than optimistically: "estimated" here means this
   * project made the number up from judgement, and the index says so.
   */
  provenance: MetricProvenance;
  /** True when a lower value means more progress (cost, latency, error rate). */
  inverse?: boolean;
  /**
   * True when the source itself publishes an estimate. Fetching an estimate
   * automatically keeps it current but does not turn it into a measurement, so
   * such a metric keeps its declared provenance even when it is live.
   */
  publisherEstimate?: boolean;
}

export interface DomainThresholds {
  key: DomainKey;
  name: string;
  weight: number;
  metrics: MetricThreshold[];
}

export type DomainKey = "ai" | "compute" | "robotics" | "quantum" | "fusion";

/**
 * Stable metric identifiers.
 *
 * Stored values and automated source descriptors key off these, so a rename is
 * a data migration — unlike `MetricThreshold.name`, which is display text.
 */
export type MetricId =
  | "swe_bench_verified"
  | "arc_agi_2"
  | "mmlu"
  | "gpqa_diamond"
  | "osworld_2"
  | "remote_labor_index"
  | "ai_chip_price"
  | "global_ai_compute"
  | "humanoid_units_deployed"
  | "humanoid_unit_cost"
  | "behavior_1k"
  | "logical_qubits"
  | "quantum_error_rate"
  | "quantum_volume"
  | "fusion_q_factor"
  | "plasma_confinement"
  | "fusion_investment";

/**
 * How old the metric set may get before the UI flags it.
 *
 * The values are maintained by hand, so they inevitably drift behind reality.
 * Two months is roughly the cadence at which the fast-moving domains (AI
 * benchmarks, accelerator pricing) move enough to matter.
 */
export const METRICS_STALE_AFTER_DAYS = 60;

export interface MetricsFreshness {
  /** ISO date of the *oldest* verified metric. */
  asOf: string;
  /** Whole days since then; negative values are clamped to 0. */
  ageDays: number;
  /** True once the oldest metric is past METRICS_STALE_AFTER_DAYS. */
  isStale: boolean;
  /** Metrics past the threshold, oldest first. */
  staleMetrics: { id: MetricId; name: string; verifiedAt: string }[];
  /** Size of the whole set, for "3 of 18 need attention" summaries. */
  totalMetrics: number;
}

/**
 * Describe how current the metric set is.
 *
 * The dashboard presents itself as a real-time instrument while its inputs are
 * entered by hand; without this the two are indistinguishable to a visitor.
 */
export function getMetricsFreshness(now: Date = new Date()): MetricsFreshness {
  const all = SINGULARITY_THRESHOLDS.flatMap(d => d.metrics);

  const ageOf = (verifiedAt: string) =>
    Math.max(
      0,
      Math.floor(
        (now.getTime() - new Date(`${verifiedAt}T00:00:00Z`).getTime()) /
          MS_PER_DAY
      )
    );

  const staleMetrics = all
    .filter(m => ageOf(m.verifiedAt) > METRICS_STALE_AFTER_DAYS)
    .sort((a, b) => a.verifiedAt.localeCompare(b.verifiedAt))
    .map(m => ({ id: m.id, name: m.name, verifiedAt: m.verifiedAt }));

  return {
    asOf: METRICS_AS_OF,
    ageDays: ageOf(METRICS_AS_OF),
    isStale: staleMetrics.length > 0,
    staleMetrics,
    totalMetrics: all.length,
  };
}

/**
 * Domain weights reflect causal importance to a technological singularity.
 *
 * Note: the news feed additionally tracks a `cybersecurity` category, but that
 * domain has no agreed quantitative threshold, so it is intentionally *not*
 * part of the index. Do not add it here without defining real metrics.
 */
export const SINGULARITY_THRESHOLDS: DomainThresholds[] = [
  {
    key: "ai",
    name: "Artificial Intelligence",
    weight: 0.3,
    metrics: [
      {
        id: "swe_bench_verified",
        name: "SWE-bench Verified",
        current: 96.0,
        threshold: 100.0,
        unit: "%",
        description: "Autonomous software engineering capability",
        plausibleMin: 0,
        plausibleMax: 100,
        verifiedAt: "2026-12-19",
        provenance: "reported",
      },
      {
        id: "arc_agi_2",
        name: "ARC-AGI-2",
        current: 95.8,
        threshold: 100.0,
        unit: "%",
        description: "Abstract reasoning and generalization",
        plausibleMin: 0,
        plausibleMax: 100,
        verifiedAt: "2026-12-27",
        provenance: "measured",
      },
      {
        id: "mmlu",
        name: "MMLU",
        current: 93.3,
        threshold: 99.0,
        unit: "%",
        description: "Broad knowledge and understanding",
        plausibleMin: 0,
        plausibleMax: 100,
        verifiedAt: "2025-04-16",
        provenance: "reported",
      },
      {
        id: "gpqa_diamond",
        name: "GPQA Diamond",
        current: 96.8,
        threshold: 98.0,
        unit: "%",
        description: "PhD-level scientific reasoning",
        plausibleMin: 0,
        plausibleMax: 100,
        verifiedAt: "2026-12-27",
        provenance: "measured",
      },
      {
        id: "osworld_2",
        name: "OSWorld 2.0",
        current: 31.4,
        threshold: 100.0,
        unit: "%",
        description: "Long computer-use tasks an AI agent completes in full",
        plausibleMin: 0,
        plausibleMax: 100,
        verifiedAt: "2026-07-24",
        provenance: "measured",
      },
      {
        id: "remote_labor_index",
        name: "Remote Labor Index",
        current: 41.3,
        threshold: 100.0,
        unit: "%",
        description:
          "Freelance projects an AI agent delivers at professional quality",
        plausibleMin: 0,
        plausibleMax: 100,
        verifiedAt: "2026-11-18",
        provenance: "measured",
      },
    ],
  },
  {
    key: "compute",
    name: "Compute Infrastructure",
    weight: 0.3,
    metrics: [
      {
        id: "ai_chip_price",
        name: "AI Chip Price",
        current: 4286,
        threshold: 1000,
        unit: "$ per PFLOP/s",
        description:
          "Epoch AI's price estimate for Nvidia's newest AI chip per PFLOP/s of 8-bit compute (lower = better). The target was chosen by this project",
        plausibleMin: 100,
        plausibleMax: 100000,
        verifiedAt: "2026-12-23",
        provenance: "reported",
        inverse: true,
        publisherEstimate: true,
      },
      {
        id: "global_ai_compute",
        name: "Global AI Compute",
        current: 62600,
        threshold: 1000000,
        unit: "ExaFLOPs",
        description: "Total global AI compute capacity",
        plausibleMin: 100,
        plausibleMax: 100000000,
        verifiedAt: "2026-12-23",
        provenance: "reported",
      },
    ],
  },
  {
    key: "robotics",
    name: "Robotics & Automation",
    weight: 0.2,
    metrics: [
      {
        id: "humanoid_units_deployed",
        name: "Humanoid Units Deployed",
        current: 54000,
        threshold: 1000000,
        unit: "units",
        description: "Active humanoid robots worldwide",
        plausibleMin: 0,
        plausibleMax: 100000000,
        verifiedAt: "2026-12-03",
        provenance: "reported",
      },
      {
        id: "humanoid_unit_cost",
        name: "Unit Cost",
        current: 13500,
        threshold: 5000,
        unit: "$",
        description:
          "Unitree G1 base list-price proxy (lower = better; not a blended fleet cost)",
        plausibleMin: 100,
        plausibleMax: 10000000,
        verifiedAt: "2026-12-03",
        provenance: "reported",
        inverse: true,
      },
      {
        id: "behavior_1k",
        name: "Household Robot Tasks",
        current: 48.2,
        threshold: 100.0,
        unit: "%",
        description:
          "BEHAVIOR-1K household tasks a robot completes in full, in simulation",
        plausibleMin: 0,
        plausibleMax: 100,
        verifiedAt: "2026-11-14",
        provenance: "measured",
      },
    ],
  },
  {
    key: "quantum",
    name: "Quantum Computing",
    weight: 0.1,
    metrics: [
      {
        id: "logical_qubits",
        name: "Logical Qubits",
        current: 48,
        threshold: 1000,
        unit: "qubits",
        description: "Error-corrected logical qubits",
        plausibleMin: 0,
        plausibleMax: 10000000,
        verifiedAt: "2026-02-25",
        provenance: "reported",
      },
      {
        id: "quantum_error_rate",
        name: "Error Rate",
        current: 0.000084,
        threshold: 0.00001,
        unit: "rate",
        description: "Quantum error rate (lower = better)",
        plausibleMin: 1e-12,
        plausibleMax: 1,
        verifiedAt: "2025-10-20",
        provenance: "reported",
        inverse: true,
      },
      {
        id: "quantum_volume",
        name: "Quantum Volume",
        current: 33554432,
        threshold: 1000000000,
        unit: "QV",
        description:
          "Vendor-reported Quantum Volume record (not a cross-vendor register)",
        plausibleMin: 1,
        plausibleMax: 1000000000000,
        verifiedAt: "2025-09-18",
        provenance: "reported",
      },
    ],
  },
  {
    key: "fusion",
    name: "Nuclear Fusion",
    weight: 0.1,
    metrics: [
      {
        id: "fusion_q_factor",
        name: "Fusion Q-Factor",
        current: 4.13,
        threshold: 30.0,
        unit: "Q",
        description:
          "Target-chamber experimental gain; not whole-facility net energy. The SRI threshold is a readiness proxy, not a commercial Q claim.",
        plausibleMin: 0,
        plausibleMax: 1000,
        verifiedAt: "2026-11-19",
        provenance: "reported",
      },
      {
        id: "plasma_confinement",
        name: "Plasma Confinement",
        current: 2322,
        threshold: 86400,
        unit: "seconds",
        description: "Sustained plasma duration (24h = commercial)",
        plausibleMin: 0,
        plausibleMax: 31536000,
        verifiedAt: "2026-12-11",
        provenance: "reported",
      },
      {
        id: "fusion_investment",
        name: "Commercial Readiness",
        current: 14.24,
        threshold: 50.0,
        unit: "$B invested",
        description: "Cumulative fusion investment as proxy for readiness",
        plausibleMin: 0,
        plausibleMax: 10000,
        verifiedAt: "2026-07-14",
        provenance: "reported",
      },
    ],
  },
];

/**
 * An overlay of automatically ingested values, keyed by metric id.
 *
 * The compiled-in `current` values stay authoritative until a source has
 * produced something that passed validation; applying an overlay is how live
 * data reaches the index without the fallback path ever disappearing.
 */
export type MetricOverlay = ReadonlyMap<MetricId, number>;

/**
 * Return the threshold set with overlay values substituted in.
 *
 * Pure: the input is never mutated, so the compiled-in defaults remain
 * available for comparison and for the case where ingestion is disabled.
 */
export function applyMetricOverlay(
  overlay: MetricOverlay,
  thresholds: DomainThresholds[] = SINGULARITY_THRESHOLDS
): DomainThresholds[] {
  if (overlay.size === 0) return thresholds;

  return thresholds.map(domain => ({
    ...domain,
    metrics: domain.metrics.map(metric => {
      const live = overlay.get(metric.id);
      return live === undefined || !Number.isFinite(live)
        ? metric
        : { ...metric, current: live };
    }),
  }));
}

/**
 * The oldest verification date across the whole metric set.
 *
 * Derived rather than declared: a set is only as current as its stalest member,
 * so quoting anything newer would overstate how fresh the index is.
 *
 * Declared *after* SINGULARITY_THRESHOLDS deliberately. Initialising it above
 * the array put that array in its temporal dead zone — which typechecks cleanly
 * and then throws at import time, taking the whole app down.
 */
export const METRICS_AS_OF: string = SINGULARITY_THRESHOLDS.reduce<string>(
  (oldest, domain) =>
    domain.metrics.reduce(
      (acc, metric) => (metric.verifiedAt < acc ? metric.verifiedAt : acc),
      oldest
    ),
  "9999-12-31"
);

/** Look up a domain by key. Throws on an unknown key — callers use literals. */
export function getDomain(key: DomainKey): DomainThresholds {
  const domain = SINGULARITY_THRESHOLDS.find(d => d.key === key);
  if (!domain) throw new Error(`Unknown SRI domain: ${key}`);
  return domain;
}

/** Look up a single metric's current value. */
export function getMetric(key: DomainKey, metricName: string): MetricThreshold {
  const metric = getDomain(key).metrics.find(m => m.name === metricName);
  if (!metric) throw new Error(`Unknown metric: ${key}/${metricName}`);
  return metric;
}

// ─────────────────────────────────────────────────────────────────────────────
// Index calculation
// ─────────────────────────────────────────────────────────────────────────────

/** Baseline multiple of the threshold treated as 0% progress for inverse metrics. */
const INVERSE_BASELINE_MULTIPLE = 100;

export function calcMetricProgress(metric: MetricThreshold): number {
  if (!metric.inverse) {
    return clamp01(metric.current / metric.threshold);
  }

  if (metric.current <= metric.threshold) return 1;

  // Log scale: cost and error-rate metrics improve by orders of magnitude, so a
  // linear ratio would compress all early progress into a sliver.
  const logCurrent = Math.log(metric.current);
  const logThreshold = Math.log(metric.threshold);
  const logStart = Math.log(metric.threshold * INVERSE_BASELINE_MULTIPLE);

  if (logCurrent >= logStart) return 0;
  return clamp01((logStart - logCurrent) / (logStart - logThreshold));
}

function clamp01(value: number): number {
  if (Number.isNaN(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

export function calcDomainScore(domain: DomainThresholds): number {
  if (domain.metrics.length === 0) return 0;
  const sum = domain.metrics.reduce((acc, m) => acc + calcMetricProgress(m), 0);
  return sum / domain.metrics.length;
}

/** Overall SRI as a percentage, rounded to one decimal. */
export function calculateSRI(
  thresholds: DomainThresholds[] = SINGULARITY_THRESHOLDS
): number {
  const totalWeight = thresholds.reduce((acc, d) => acc + d.weight, 0);
  if (totalWeight === 0) return 0;

  const weightedSum = thresholds.reduce(
    (acc, d) => acc + calcDomainScore(d) * d.weight,
    0
  );

  return round1((weightedSum / totalWeight) * 100);
}

// ─────────────────────────────────────────────────────────────────────────────
// Confidence and uncertainty
// ─────────────────────────────────────────────────────────────────────────────

/**
 * How a live value reached the index.
 *
 * `verifiedAt` matters as much as membership. A value is only trustworthy
 * while it is being re-confirmed: a source that broke three months ago still
 * appears here, and its confidence must decay from its last successful fetch
 * rather than from whatever `verifiedAt` the compiled-in default carries.
 *
 * `automated` is what separates a machine-verified number from one the owner
 * typed in. Both re-date the metric — someone confirmed the figure today
 * either way — but only machine verification upgrades provenance to
 * "measured". A hand-entered value keeps whatever provenance the metric was
 * declared with, because a human copying a figure out of a report has not
 * turned that report into a measurement.
 */
export interface LiveMetricEntry {
  /** ISO date (YYYY-MM-DD) the value was last confirmed. */
  verifiedAt: string;
  /** True only for a verified automated source. */
  automated: boolean;
}

/**
 * Metrics currently supplied by something other than the compiled-in default.
 *
 * Passed in rather than read from a module-level store so this file stays pure
 * and testable; the server and the client each know their own overlay.
 */
export type LiveMetrics = ReadonlyMap<MetricId, LiveMetricEntry>;

const NO_LIVE_METRICS: LiveMetrics = new Map<MetricId, LiveMetricEntry>();

/** One stored value, as the server reads it or the client receives it. */
export interface LiveMetricRecord {
  metricId: MetricId;
  value: number;
  /** When this value was fetched or entered. */
  fetchedAt: string | Date;
  /** Defaults to "automated" for rows written before manual entry existed. */
  entryKind?: "automated" | "manual" | null;
}

/**
 * Turn stored values into the two maps the model needs.
 *
 * One function because the server, the JARVIS prompt and the client each need
 * both maps from the same rows, and building them separately is how the three
 * drift — in particular how a manual entry would end up counted as measured in
 * one place and not another.
 */
export function buildLiveMetrics(records: Iterable<LiveMetricRecord>): {
  overlay: MetricOverlay;
  live: LiveMetrics;
} {
  const overlay = new Map<MetricId, number>();
  const live = new Map<MetricId, LiveMetricEntry>();

  for (const record of records) {
    overlay.set(record.metricId, record.value);
    live.set(record.metricId, {
      verifiedAt: toISODate(new Date(record.fetchedAt)),
      automated: (record.entryKind ?? "automated") === "automated",
    });
  }

  return { overlay, live };
}

/**
 * The two sources of doubt about the index, in percentage points.
 *
 * `data`: how far the values themselves can be trusted, by provenance and age.
 * `choice`: how much the result depends on which metrics stand for a domain.
 *
 * Neither covers the domain weights or the thresholds, which are decisions of
 * this project rather than quantities with an error.
 */
export function getUncertaintyParts(
  thresholds: DomainThresholds[] = SINGULARITY_THRESHOLDS,
  live: LiveMetrics = NO_LIVE_METRICS,
  now: Date = new Date()
): { data: number; choice: number } {
  const data = thresholds.map(domain => ({
    weight: domain.weight,
    uncertainty: combineAsMean(
      domain.metrics.map(m =>
        metricUncertainty(metricConfidence(confidenceInputFor(m, live), now))
      )
    ),
  }));
  const choice = thresholds.map(domain => ({
    weight: domain.weight,
    uncertainty: choiceUncertainty(domain.metrics.map(calcMetricProgress)),
  }));

  return {
    data: combineWeighted(data) * 100,
    choice: combineWeightedIndependent(choice) * 100,
  };
}

/**
 * Uncertainty of the index, in whole percentage points. A decimal place would
 * claim more than an estimate of an error can support.
 */
export function calculateSRIUncertainty(
  thresholds: DomainThresholds[] = SINGULARITY_THRESHOLDS,
  live: LiveMetrics = NO_LIVE_METRICS,
  now: Date = new Date()
): number {
  const { data, choice } = getUncertaintyParts(thresholds, live, now);
  return Math.round(Math.hypot(data, choice));
}

/**
 * Confidence inputs for one metric.
 *
 * A live metric is dated by when it was last confirmed, not by the compiled-in
 * `verifiedAt` — otherwise a fresh value would inherit the staleness of the
 * fallback it replaced.
 */
function confidenceInputFor(metric: MetricThreshold, live: LiveMetrics) {
  const entry = live.get(metric.id);
  return {
    provenance: metric.provenance,
    verifiedAt: entry?.verifiedAt ?? metric.verifiedAt,
    automated: effectiveProvenance(metric, live) === "measured",
  };
}

/** Provenance after accounting for what is supplying the value right now. */
function effectiveProvenance(
  metric: MetricThreshold,
  live: LiveMetrics
): MetricProvenance {
  return live.get(metric.id)?.automated && !metric.publisherEstimate
    ? "measured"
    : metric.provenance;
}

/** Share of each provenance kind across the metric set. */
export function getProvenanceMix(
  thresholds: DomainThresholds[] = SINGULARITY_THRESHOLDS,
  live: LiveMetrics = NO_LIVE_METRICS
): ProvenanceMix {
  const counts = { measured: 0, reported: 0, estimated: 0 };
  let measuredWeight = 0;
  let totalWeight = 0;

  for (const domain of thresholds) {
    const perMetricWeight =
      domain.metrics.length === 0 ? 0 : domain.weight / domain.metrics.length;

    for (const metric of domain.metrics) {
      const kind = effectiveProvenance(metric, live);
      counts[kind] += 1;
      totalWeight += perMetricWeight;
      if (kind === "measured") measuredWeight += perMetricWeight;
    }
  }

  return {
    ...counts,
    measuredWeightShare: totalWeight === 0 ? 0 : measuredWeight / totalWeight,
  };
}

export interface MetricBreakdown {
  id: MetricId;
  name: string;
  current: number;
  threshold: number;
  unit: string;
  /** 0-100 */
  progress: number;
  inverse: boolean;
  provenance: MetricProvenance;
  /**
   * When this value was last confirmed — the live date when something is
   * supplying it, otherwise the compiled-in one. Reporting `verifiedAt` from
   * the default while `confidence` was computed from the live date would have
   * the UI show a stale date beside a freshly updated number.
   */
  verifiedAt: string;
  /** 0-1; how much the index trusts this value right now. */
  confidence: number;
  /** True when a verified automated source is supplying it. */
  automated: boolean;
  /** True when the owner entered this value by hand. */
  manual: boolean;
}

export interface DomainBreakdown {
  key: DomainKey;
  name: string;
  weight: number;
  /** 0-100 */
  score: number;
  /** ± percentage points on `score`. */
  uncertainty: number;
  metrics: MetricBreakdown[];
}

export function getSRIBreakdown(
  thresholds: DomainThresholds[] = SINGULARITY_THRESHOLDS,
  live: LiveMetrics = NO_LIVE_METRICS,
  now: Date = new Date()
): DomainBreakdown[] {
  return thresholds.map(domain => {
    const metrics = domain.metrics.map(m => {
      const entry = live.get(m.id);
      const isAutomated = entry?.automated ?? false;
      const confidence = metricConfidence(confidenceInputFor(m, live), now);

      return {
        id: m.id,
        name: m.name,
        current: m.current,
        threshold: m.threshold,
        unit: m.unit,
        progress: round1(calcMetricProgress(m) * 100),
        inverse: Boolean(m.inverse),
        provenance: effectiveProvenance(m, live),
        verifiedAt: entry?.verifiedAt ?? m.verifiedAt,
        confidence: Math.round(confidence * 100) / 100,
        automated: isAutomated,
        manual: entry !== undefined && !entry.automated,
      };
    });

    return {
      key: domain.key,
      name: domain.name,
      weight: domain.weight,
      score: round1(calcDomainScore(domain) * 100),
      uncertainty: Math.round(
        Math.hypot(
          combineAsMean(metrics.map(m => metricUncertainty(m.confidence))),
          choiceUncertainty(domain.metrics.map(calcMetricProgress))
        ) * 100
      ),
      metrics,
    };
  });
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

// ─────────────────────────────────────────────────────────────────────────────
// Historical series and trend fitting
// ─────────────────────────────────────────────────────────────────────────────

export interface SRIDataPoint {
  date: string;
  sri: number;
}

/**
 * Reconstructed SRI history. Each point is an estimate of what the current
 * formula would have produced given the metric values known at that date.
 *
 * Milestones are annotated for the history chart and for sanity when the
 * numbers are revised.
 */
export const HISTORICAL_SRI: readonly SRIDataPoint[] = [
  { date: "2020-01-01", sri: 15.0 },
  { date: "2020-06-01", sri: 16.5 }, // GPT-3
  { date: "2021-01-01", sri: 18.0 },
  { date: "2021-06-01", sri: 20.0 },
  { date: "2022-01-01", sri: 22.5 },
  { date: "2022-06-01", sri: 24.0 },
  { date: "2022-12-01", sri: 25.5 }, // ChatGPT
  { date: "2023-03-01", sri: 28.0 }, // GPT-4
  { date: "2023-06-01", sri: 31.0 },
  { date: "2023-12-01", sri: 33.5 }, // Gemini 1.0
  { date: "2024-03-01", sri: 36.0 }, // Claude 3
  { date: "2024-06-01", sri: 39.0 }, // Claude 3.5 Sonnet
  { date: "2024-09-01", sri: 42.0 }, // o1
  { date: "2024-12-01", sri: 45.0 }, // o3, Gemini 2.0
  { date: "2025-03-01", sri: 47.5 }, // Gemini 2.5 Pro
  { date: "2025-06-01", sri: 49.0 },
  { date: "2025-09-01", sri: 50.5 },
  { date: "2025-12-01", sri: 52.0 },
  { date: "2026-01-15", sri: 52.8 },
  { date: "2026-02-19", sri: 53.3 },
] as const;

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** Epoch for the time axis: the first historical observation. */
const T0_MS = new Date(HISTORICAL_SRI[0].date).getTime();

/**
 * Splice recorded observations onto the reconstruction.
 *
 * `HISTORICAL_SRI` is the weakest input to the whole model: it was written by
 * hand to describe what the index *would* have read before the index existed.
 * Every scheduled run now records the real value (`sri_snapshots`), and those
 * rows are passed in here. Reconstructed points from the observed era are
 * dropped — where a real measurement exists, the guess about the same period is
 * not evidence — so the invented prefix shrinks on its own as the deployment
 * keeps running, with nobody maintaining it.
 *
 * Observations are assumed unique per date (the store enforces one row per day)
 * and are sorted defensively; a caller passing an unordered page still gets a
 * correctly ordered series.
 */
export function mergeObservedHistory(
  observed: readonly SRIDataPoint[] = [],
  reconstruction: readonly SRIDataPoint[] = HISTORICAL_SRI
): SRIDataPoint[] {
  if (observed.length === 0) return [...reconstruction];

  const sorted = [...observed].sort((a, b) => a.date.localeCompare(b.date));
  const firstObserved = sorted[0].date;

  return [...reconstruction.filter(p => p.date < firstObserved), ...sorted];
}

/**
 * The series the trend is fitted to: reconstruction, recorded history, today.
 *
 * Recorded history is thinned to the last reading of each calendar month. The
 * fit counts every point equally, while the reconstruction has about four a
 * year and the scheduler writes one a day. Unthinned, a few quiet months
 * outweighed the previous six years, and the projected date moved with the
 * number of rows in the database: another year at the same index pushed the
 * base scenario back by more than seven years.
 *
 * The chart still draws every recorded day; only the fit is thinned.
 */
export function buildTrendSeries(
  observed: readonly SRIDataPoint[],
  currentSRI: number,
  now: Date = new Date()
): { series: SRIDataPoint[]; recorded: number } {
  const today = toISODate(now);
  const past = mergeObservedHistory(observed).filter(p => p.date < today);
  const firstObserved = observed.reduce(
    (first, p) => (p.date < first ? p.date : first),
    "9999-12-31"
  );

  // Dates are ISO and sorted, so the last write for a month wins. Today stands
  // in for the current month.
  const monthly = new Map<string, SRIDataPoint>();
  for (const point of past) {
    if (point.date >= firstObserved) {
      monthly.set(point.date.slice(0, 7), point);
    }
  }
  monthly.delete(today.slice(0, 7));

  return {
    series: [
      ...past.filter(p => p.date < firstObserved),
      ...Array.from(monthly.values()),
      { date: today, sri: currentSRI },
    ],
    recorded: monthly.size,
  };
}

/** Logit transform. The logistic model is linear in this space. */
function logit(sriPercent: number): number {
  // Guard the asymptotes so a 0% or 100% observation cannot produce ±Infinity.
  const s = Math.min(99.9, Math.max(0.1, sriPercent));
  return Math.log(s / (100 - s));
}

export interface LogisticFit {
  /** Growth rate per day. */
  k: number;
  /** Day offset (from T0) of the curve's inflection point. */
  tMid: number;
  /** Coefficient of determination in logit space, 0-1. */
  r2: number;
  /** Number of observations the fit used. */
  points: number;
}

/**
 * Fit `SRI(t) = 100 / (1 + e^(-k(t - tMid)))` by ordinary least squares on the
 * logit-transformed series.
 *
 * The previous implementation solved for k using only the first and last
 * observation while advertising a fit over the whole series; every point in
 * between was decorative. This uses all of them and reports R² so a degraded
 * fit is visible rather than silent.
 */
export function fitLogisticTrend(
  series: readonly SRIDataPoint[] = HISTORICAL_SRI
): LogisticFit {
  const points = series.map(p => ({
    t: (new Date(p.date).getTime() - T0_MS) / MS_PER_DAY,
    y: logit(p.sri),
  }));

  const n = points.length;
  if (n < 2) {
    throw new Error("At least two data points are required to fit a trend");
  }

  const sumT = points.reduce((a, p) => a + p.t, 0);
  const sumY = points.reduce((a, p) => a + p.y, 0);
  const sumTT = points.reduce((a, p) => a + p.t * p.t, 0);
  const sumTY = points.reduce((a, p) => a + p.t * p.y, 0);

  const denominator = n * sumTT - sumT * sumT;
  if (denominator === 0) {
    throw new Error("Degenerate trend: all observations share one timestamp");
  }

  const k = (n * sumTY - sumT * sumY) / denominator;
  const intercept = (sumY - k * sumT) / n;

  const meanY = sumY / n;
  const totalSS = points.reduce((a, p) => a + (p.y - meanY) ** 2, 0);
  const residualSS = points.reduce(
    (a, p) => a + (p.y - (k * p.t + intercept)) ** 2,
    0
  );

  return {
    k,
    tMid: k === 0 ? 0 : -intercept / k,
    r2: totalSS === 0 ? 1 : 1 - residualSS / totalSS,
    points: n,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Scenarios
// ─────────────────────────────────────────────────────────────────────────────

export type ScenarioType = "optimistic" | "base" | "conservative";

export interface ScenarioConfig {
  type: ScenarioType;
  label: string;
  labelRu: string;
  description: string;
  descriptionRu: string;
  /** SRI level treated as "singularity reached" under this scenario. */
  targetSRI: number;
  /** Multiplier applied to the fitted growth rate. */
  growthMultiplier: number;
  color: string;
  icon: string;
}

export const SCENARIOS: Record<ScenarioType, ScenarioConfig> = {
  optimistic: {
    type: "optimistic",
    label: "Optimistic",
    labelRu: "Оптимистичный",
    description:
      "AI breakthroughs accelerate. AGI triggers singularity even if Quantum/Fusion lag.",
    descriptionRu:
      "Прорывы в ИИ ускоряются. AGI запускает сингулярность даже при отставании квантов/термояда.",
    targetSRI: 85,
    growthMultiplier: 1.5,
    color: "#00ff88",
    icon: "⚡",
  },
  base: {
    type: "base",
    label: "Base",
    labelRu: "Базовый",
    description:
      "Current trend continues. Logistic S-curve extrapolation from historical data.",
    descriptionRu:
      "Текущий тренд продолжается. Логистическая экстраполяция по историческим данным.",
    targetSRI: 95,
    growthMultiplier: 1.0,
    color: "#00f0ff",
    icon: "◆",
  },
  conservative: {
    type: "conservative",
    label: "Conservative",
    labelRu: "Консервативный",
    description:
      "Diminishing returns. Regulatory slowdowns. All domains must reach high levels.",
    descriptionRu:
      "Убывающая отдача. Регуляторные замедления. Все домены должны достичь высокого уровня.",
    targetSRI: 99,
    growthMultiplier: 0.65,
    color: "#ff6b35",
    icon: "▲",
  },
};

export const SCENARIO_LIST: ScenarioType[] = [
  "optimistic",
  "base",
  "conservative",
];

/**
 * Sanity window for a projected date.
 *
 * This is a guard against a degenerate fit (a flat or negative trend projecting
 * to the year 30 000), *not* a way to shape the answer. The previous per-
 * scenario windows were narrow enough that two of the three scenarios always
 * displayed the boundary rather than the model's output. When a projection does
 * hit a bound we now say so via `ScenarioEstimate.clamped`.
 */
const MIN_YEARS_AHEAD = 0.5;
const MAX_YEARS_AHEAD = 60;

export interface ScenarioEstimate {
  scenario: ScenarioConfig;
  date: Date;
  yearsRemaining: number;
  daysRemaining: number;
  /** True when the sanity window, not the model, determined the date. */
  clamped: boolean;
  /**
   * Date range implied by the index's uncertainty band.
   *
   * A single date claims a precision the inputs cannot support: a third of the
   * index is this project's own estimates. Projecting SRI±σ through the same
   * curve turns that into an honest interval.
   */
  earliest: Date;
  latest: Date;
}

/**
 * Project the date a scenario reaches its target SRI.
 *
 * The fitted growth rate is scaled by the scenario multiplier, then the curve
 * is re-anchored so it passes through the latest observed SRI — otherwise
 * changing the multiplier would also shift today's value, which is fixed.
 */
export function extrapolateSingularityDateForScenario(
  scenario: ScenarioType,
  currentSRI?: number,
  now: Date = new Date(),
  /** Recorded snapshots, which replace the reconstruction where they overlap. */
  observed: readonly SRIDataPoint[] = []
): { date: Date; clamped: boolean } {
  const sri = currentSRI ?? calculateSRI();
  const config = SCENARIOS[scenario];

  const { k } = fitLogisticTrend(buildTrendSeries(observed, sri, now).series);
  const scenarioK = k * config.growthMultiplier;

  const tNow = (now.getTime() - T0_MS) / MS_PER_DAY;

  if (!Number.isFinite(scenarioK) || scenarioK <= 0) {
    // No positive trend: the target is never reached on this model.
    return { date: addYears(now, MAX_YEARS_AHEAD), clamped: true };
  }

  const tMid = tNow - logit(sri) / scenarioK;
  const tTarget = tMid + logit(config.targetSRI) / scenarioK;

  const projected = new Date(T0_MS + tTarget * MS_PER_DAY);
  const earliest = addYears(now, MIN_YEARS_AHEAD);
  const latest = addYears(now, MAX_YEARS_AHEAD);

  if (projected.getTime() < earliest.getTime())
    return { date: earliest, clamped: true };
  if (projected.getTime() > latest.getTime())
    return { date: latest, clamped: true };

  return { date: projected, clamped: false };
}

function toISODate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function addYears(from: Date, years: number): Date {
  return new Date(from.getTime() + years * 365.25 * MS_PER_DAY);
}

export function getAllScenarioEstimates(
  currentSRI?: number,
  now: Date = new Date(),
  /** ± percentage points on the index; 0 reproduces the old point estimate. */
  uncertainty = 0,
  /** Recorded snapshots, which replace the reconstruction where they overlap. */
  observed: readonly SRIDataPoint[] = []
): ScenarioEstimate[] {
  const sri = currentSRI ?? calculateSRI();

  return SCENARIO_LIST.map(type => {
    const { date, clamped } = extrapolateSingularityDateForScenario(
      type,
      sri,
      now,
      observed
    );

    // A higher index means an earlier date, so the upper SRI bound gives the
    // earliest plausible date and vice versa.
    const earliest = extrapolateSingularityDateForScenario(
      type,
      Math.min(99.5, sri + uncertainty),
      now,
      observed
    ).date;
    const latest = extrapolateSingularityDateForScenario(
      type,
      Math.max(0.5, sri - uncertainty),
      now,
      observed
    ).date;

    const totalDays = Math.max(
      0,
      Math.floor((date.getTime() - now.getTime()) / MS_PER_DAY)
    );
    const years = Math.floor(totalDays / 365);

    return {
      scenario: SCENARIOS[type],
      date,
      yearsRemaining: years,
      daysRemaining: totalDays - years * 365,
      clamped,
      earliest,
      latest,
    };
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// Composite estimate
// ─────────────────────────────────────────────────────────────────────────────

export interface SingularityEstimate {
  date: Date;
  sri: number;
  /** ± percentage points on `sri`, from how much the inputs are trusted. */
  uncertainty: number;
  /** Counts and weight share by provenance, for "how solid is this" display. */
  provenanceMix: ProvenanceMix;
  breakdown: DomainBreakdown[];
  fit: LogisticFit;
  /**
   * Overall data quality, 0-1: the weight-share of the index carried by
   * measured inputs. Distinct from `fitQuality`, which is about the curve.
   */
  dataQuality: number;
  /** How well the logistic curve explains the series. */
  fitQuality: "low" | "medium" | "high";
  methodology: string;
  metricsAsOf: string;
  scenario: ScenarioType;
  clamped: boolean;
  allScenarios: ScenarioEstimate[];
}

/**
 * Everything the estimate needs beyond the scenario and the clock.
 *
 * Grouped rather than appended as three more positional parameters: each of
 * these is optional, callers set different subsets, and a call site reading
 * `getSingularityEstimate(scenario, now, undefined, undefined, rows)` tells the
 * reader nothing.
 */
export interface SRIInputs {
  /**
   * Threshold set to score against. Pass an overlay-applied set (see
   * `applyMetricOverlay`) to compute the index from automatically ingested
   * values; defaults to the compiled-in, hand-verified numbers.
   */
  thresholds?: DomainThresholds[];
  /**
   * Metrics supplied by something other than the compiled-in default —
   * an automated source or an owner's manual entry — with the date each was
   * last confirmed.
   */
  live?: LiveMetrics;
  /** Recorded index snapshots, which supersede the reconstruction. */
  observed?: readonly SRIDataPoint[];
}

export function getSingularityEstimate(
  scenario: ScenarioType = "base",
  now: Date = new Date(),
  {
    thresholds = SINGULARITY_THRESHOLDS,
    live = NO_LIVE_METRICS,
    observed = [],
  }: SRIInputs = {}
): SingularityEstimate {
  const sri = calculateSRI(thresholds);
  const { date, clamped } = extrapolateSingularityDateForScenario(
    scenario,
    sri,
    now,
    observed
  );
  const trend = buildTrendSeries(observed, sri, now);
  const fit = fitLogisticTrend(trend.series);

  const uncertainty = calculateSRIUncertainty(thresholds, live, now);
  const provenanceMix = getProvenanceMix(thresholds, live);

  // Two separate qualities, previously conflated into one "confidence" field:
  // how well the curve fits the series, and how much the inputs are worth.
  const fitQuality: "low" | "medium" | "high" =
    fit.r2 >= 0.98 ? "high" : fit.r2 >= 0.9 ? "medium" : "low";

  const weights = thresholds
    .map(d => `${d.name.split(" ")[0]} ${Math.round(d.weight * 100)}%`)
    .join(", ");

  return {
    date,
    sri,
    uncertainty,
    provenanceMix,
    breakdown: getSRIBreakdown(thresholds, live, now),
    fit,
    dataQuality: provenanceMix.measuredWeightShare,
    fitQuality,
    scenario,
    clamped,
    metricsAsOf: METRICS_AS_OF,
    allScenarios: getAllScenarioEstimates(sri, now, uncertainty, observed),
    methodology:
      `SRI is the weighted mean of ${thresholds.length} domains (${weights}). ` +
      `The date is a logistic curve fitted by least squares to ${fit.points} data points ` +
      `(${trend.recorded} of them monthly readings recorded by this deployment, one today's value, ` +
      `the rest reconstructed) ` +
      `(R²=${fit.r2.toFixed(3)}), scaled by the ${SCENARIOS[scenario].label} growth ` +
      `multiplier of ${SCENARIOS[scenario].growthMultiplier}x and solved for SRI ≥ ` +
      `${SCENARIOS[scenario].targetSRI}%. Reconstructed points estimate what today's ` +
      `formula would have produced, so this is a trend illustration rather than a forecast. ` +
      `Inputs: ${provenanceMix.measured} measured, ${provenanceMix.reported} reported, ` +
      `${provenanceMix.estimated} estimated by this project — ` +
      `${Math.round(provenanceMix.measuredWeightShare * 100)}% of index weight rests on ` +
      `objective measurements. The ±${uncertainty} points combine doubt about the values ` +
      `with how much the result depends on which metrics were chosen. They do not cover ` +
      `the targets, the domain weights or the speed of future growth.`,
  };
}
