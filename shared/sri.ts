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
 * - The history is the same formula applied to dated, published values of each
 *   metric (`./metricHistory`).
 * - The projected date comes from one logistic curve per domain, fitted by least
 *   squares to that domain's history since 2024 and summed with the domain
 *   weights (see `buildForecast`).
 *
 * ── Honest limitations ───────────────────────────────────────────────────────
 * - `SINGULARITY_THRESHOLDS` values are hand-maintained; see `METRICS_AS_OF`
 *   for when they were last verified.
 * - The history is computed after the fact, and before 2024 many metrics did not
 *   exist, so that part is a wide range and is not used for the projection.
 * - Three years of history carry a projection of ten years and more. Treat the
 *   date as a trend illustration, not a forecast.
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
import { HISTORY_CHECKED_ON, METRIC_HISTORY } from "./metricHistory";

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

/** A computed point of the past, with the range its missing metrics leave. */
export interface SRIHistoryPoint extends SRIDataPoint {
  /** Index if every metric not measured yet stood at zero. */
  low: number;
  /** Index if every metric not measured yet already had its first value. */
  high: number;
  /** Domain scores, 0-100, each the middle of its own range. */
  domains: Partial<Record<DomainKey, number>>;
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** Epoch for the time axis. */
const T0_MS = Date.UTC(2020, 0, 1);

/** First month on the chart. */
const HISTORY_FROM_YEAR = 2020;

/**
 * First month solid enough to draw as a line and to fit a trend to.
 *
 * Before 2024 many metrics did not exist yet, and the gaps alone leave a range
 * of up to six points on an index of ten to seventeen. From January 2024 the
 * range is under a point and a half.
 */
export const RELIABLE_HISTORY_FROM = "2024-01-01";

/**
 * First day whose recorded reading uses the present set of metrics.
 *
 * The set and three targets changed on 2026-12-27. Rows stored up to then
 * measure something else (56.3% where today's formula gives about 46%), so they
 * are left in the database and ignored here. Move this date whenever a metric
 * or a target changes, together with the history that change rewrites.
 */
export const RECORDED_BASIS_FROM = "2026-12-28";

/**
 * Today's formula applied to what was known on `date`.
 *
 * The basket stays fixed at today's metrics. Averaging only the ones that
 * existed at the time would make the index fall whenever a new, harder
 * benchmark appeared. Instead a metric without a value yet counts as anything
 * from zero to its first published value: these are "best so far" records, so
 * the true figure cannot have been higher than the first one measured.
 */
export function reconstructIndex(
  date: string,
  thresholds: DomainThresholds[] = SINGULARITY_THRESHOLDS
): SRIHistoryPoint {
  const totalWeight = thresholds.reduce((acc, d) => acc + d.weight, 0);
  const domains: SRIHistoryPoint["domains"] = {};
  let low = 0;
  let high = 0;

  for (const domain of thresholds) {
    let domainLow = 0;
    let domainHigh = 0;
    for (const metric of domain.metrics) {
      const { records } = METRIC_HISTORY[metric.id];
      const known = records.filter(([from]) => from <= date).at(-1);
      const [, value] = known ?? records[0];
      const progress = calcMetricProgress({ ...metric, current: value });
      domainHigh += progress;
      if (known) domainLow += progress;
    }
    const share = domain.weight / totalWeight;
    const count = Math.max(1, domain.metrics.length);
    low += (domainLow / count) * share * 100;
    high += (domainHigh / count) * share * 100;
    domains[domain.key] = ((domainLow + domainHigh) / 2 / count) * 100;
  }

  return { date, sri: (low + high) / 2, low, high, domains };
}

/**
 * Computed history: the first of every month since 2020, up to the day the
 * published values were last checked.
 */
export const RECONSTRUCTED_HISTORY: readonly SRIHistoryPoint[] = (() => {
  const points: SRIHistoryPoint[] = [];
  for (let month = 0; ; month++) {
    const date = toISODate(new Date(Date.UTC(HISTORY_FROM_YEAR, month, 1)));
    if (date > HISTORY_CHECKED_ON) break;
    points.push(reconstructIndex(date));
  }
  points.push(reconstructIndex(HISTORY_CHECKED_ON));
  return points;
})();

/**
 * Readings this deployment recorded that can be compared with today's index,
 * oldest first. They continue the line on the chart after the computed history.
 *
 * They do not feed the projection: a stored row holds only the index, and the
 * projection needs each domain.
 */
export function comparableReadings(
  observed: readonly SRIDataPoint[] = []
): SRIDataPoint[] {
  return observed
    .filter(p => p.date >= RECORDED_BASIS_FROM)
    .sort((a, b) => a.date.localeCompare(b.date));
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

/** Undo `logit`: back to a percentage. */
function fromLogit(y: number): number {
  return 100 / (1 + Math.exp(-y));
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
export function fitLogisticTrend(series: readonly SRIDataPoint[]): LogisticFit {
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

export interface Forecast {
  /**
   * The index `days` from now, with every domain's own growth rate scaled by
   * `growthMultiplier`. Negative days give the fitted past.
   */
  indexAt: (days: number, growthMultiplier?: number) => number;
  /** Fitted growth rate of each domain, per day. */
  growth: Partial<Record<DomainKey, number>>;
  /** How well the summed curves explain the index since 2024, 0-1. */
  r2: number;
  /** Months of history plus today. */
  points: number;
}

/**
 * Project the index domain by domain.
 *
 * A single curve through the index assumes that fusion and compute will speed
 * up to AI's pace, because AI's growth dominates the total. Here every domain
 * keeps its own rate and slows as it nears its own ceiling, and the index is
 * their weighted sum. Each curve passes through the domain's score today.
 *
 * `sri` asks "what if the index were this instead": every domain moves by the
 * same step on the logit scale until the weighted sum matches. The uncertainty
 * band is projected this way.
 */
export function buildForecast(
  thresholds: DomainThresholds[] = SINGULARITY_THRESHOLDS,
  now: Date = new Date(),
  sri?: number
): Forecast {
  const today = toISODate(now);
  const totalWeight = thresholds.reduce((acc, d) => acc + d.weight, 0);
  const past = RECONSTRUCTED_HISTORY.filter(
    p => p.date >= RELIABLE_HISTORY_FROM && p.date < today
  );

  const curves = thresholds.map(domain => {
    const score = calcDomainScore(domain) * 100;
    const { k, tMid } = fitLogisticTrend([
      ...past.map(p => ({ date: p.date, sri: p.domains[domain.key] ?? score })),
      { date: today, sri: score },
    ]);
    // Records do not get worse. A negative rate could only come from a
    // corrected value, and would project a decline nobody observed.
    return {
      key: domain.key,
      share: domain.weight / totalWeight,
      start: logit(score),
      k: Math.max(0, k),
      fittedAt: (t: number) => fromLogit(k * (t - tMid)),
    };
  });

  const sumAt = (days: number, multiplier: number, shift: number) =>
    curves.reduce(
      (acc, c) =>
        acc + c.share * fromLogit(c.start + shift + c.k * multiplier * days),
      0
    );

  const shift =
    sri === undefined ? 0 : solveIncreasing(x => sumAt(0, 1, x), sri, -20, 20);

  // Quality of the fit itself, before the curves are moved to today's scores.
  const index = [...past, { date: today, sri: sumAt(0, 1, 0) }];
  const mean = index.reduce((a, p) => a + p.sri, 0) / index.length;
  const total = index.reduce((a, p) => a + (p.sri - mean) ** 2, 0);
  const residual = index.reduce((a, p) => {
    const t = (new Date(p.date).getTime() - T0_MS) / MS_PER_DAY;
    const fitted = curves.reduce((sum, c) => sum + c.share * c.fittedAt(t), 0);
    return a + (p.sri - fitted) ** 2;
  }, 0);

  return {
    indexAt: (days, growthMultiplier = 1) =>
      sumAt(days, growthMultiplier, shift),
    growth: Object.fromEntries(curves.map(c => [c.key, c.k])),
    r2: total === 0 ? 1 : Math.max(0, 1 - residual / total),
    points: index.length,
  };
}

/** Bisection: the x in [low, high] where a rising function reaches `target`. */
function solveIncreasing(
  f: (x: number) => number,
  target: number,
  low: number,
  high: number
): number {
  for (let i = 0; i < 60; i++) {
    const middle = (low + high) / 2;
    if (f(middle) < target) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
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
 * Every domain's fitted growth rate is scaled by the scenario multiplier; the
 * curves always start from today's scores, so a scenario changes the future and
 * never the present.
 */
export function extrapolateSingularityDateForScenario(
  scenario: ScenarioType,
  currentSRI?: number,
  now: Date = new Date(),
  /** Metric values to project from; `currentSRI` then shifts them as a group. */
  thresholds: DomainThresholds[] = SINGULARITY_THRESHOLDS
): { date: Date; clamped: boolean } {
  const { targetSRI, growthMultiplier } = SCENARIOS[scenario];
  const forecast = buildForecast(thresholds, now, currentSRI);
  const indexInYears = (years: number) =>
    forecast.indexAt(years * 365.25, growthMultiplier);

  if (indexInYears(MIN_YEARS_AHEAD) >= targetSRI)
    return { date: addYears(now, MIN_YEARS_AHEAD), clamped: true };
  if (indexInYears(MAX_YEARS_AHEAD) < targetSRI)
    return { date: addYears(now, MAX_YEARS_AHEAD), clamped: true };

  const years = solveIncreasing(
    indexInYears,
    targetSRI,
    MIN_YEARS_AHEAD,
    MAX_YEARS_AHEAD
  );
  return { date: addYears(now, years), clamped: false };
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
  /** Metric values to project from. */
  thresholds: DomainThresholds[] = SINGULARITY_THRESHOLDS
): ScenarioEstimate[] {
  const sri = currentSRI ?? calculateSRI(thresholds);

  return SCENARIO_LIST.map(type => {
    const { date, clamped } = extrapolateSingularityDateForScenario(
      type,
      sri,
      now,
      thresholds
    );

    // A higher index means an earlier date, so the upper SRI bound gives the
    // earliest plausible date and vice versa.
    const earliest = extrapolateSingularityDateForScenario(
      type,
      Math.min(99.5, sri + uncertainty),
      now,
      thresholds
    ).date;
    const latest = extrapolateSingularityDateForScenario(
      type,
      Math.max(0.5, sri - uncertainty),
      now,
      thresholds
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
  /** How the summed domain curves match the history they were fitted to. */
  fit: Pick<Forecast, "r2" | "points">;
  /**
   * Overall data quality, 0-1: the weight-share of the index carried by
   * measured inputs. Distinct from `fitQuality`, which is about the curve.
   */
  dataQuality: number;
  /** How well the fitted curves explain the index since 2024. */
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
  /** Recorded index readings. Drawn on the chart, not used by the projection. */
  observed?: readonly SRIDataPoint[];
}

export function getSingularityEstimate(
  scenario: ScenarioType = "base",
  now: Date = new Date(),
  {
    thresholds = SINGULARITY_THRESHOLDS,
    live = NO_LIVE_METRICS,
  }: SRIInputs = {}
): SingularityEstimate {
  const sri = calculateSRI(thresholds);
  const { date, clamped } = extrapolateSingularityDateForScenario(
    scenario,
    sri,
    now,
    thresholds
  );
  const { r2, points } = buildForecast(thresholds, now);

  const uncertainty = calculateSRIUncertainty(thresholds, live, now);
  const provenanceMix = getProvenanceMix(thresholds, live);

  // Two separate qualities, previously conflated into one "confidence" field:
  // how well the curve fits the series, and how much the inputs are worth.
  const fitQuality: "low" | "medium" | "high" =
    r2 >= 0.98 ? "high" : r2 >= 0.9 ? "medium" : "low";

  const weights = thresholds
    .map(d => `${d.name.split(" ")[0]} ${Math.round(d.weight * 100)}%`)
    .join(", ");

  return {
    date,
    sri,
    uncertainty,
    provenanceMix,
    breakdown: getSRIBreakdown(thresholds, live, now),
    fit: { r2, points },
    dataQuality: provenanceMix.measuredWeightShare,
    fitQuality,
    scenario,
    clamped,
    metricsAsOf: METRICS_AS_OF,
    allScenarios: getAllScenarioEstimates(sri, now, uncertainty, thresholds),
    methodology:
      `SRI is the weighted mean of ${thresholds.length} domains (${weights}). ` +
      `The history applies the same formula to published values of each metric with their dates. ` +
      `Before 2024 many of these metrics did not exist, so that part is shown as a range. ` +
      `The date comes from one logistic curve per domain, fitted by least squares to ${points} ` +
      `monthly points since January 2024 (R²=${r2.toFixed(3)} for the index), added up with the ` +
      `domain weights, sped up or slowed down by the ${SCENARIOS[scenario].label} multiplier of ` +
      `${SCENARIOS[scenario].growthMultiplier}x and solved for SRI ≥ ` +
      `${SCENARIOS[scenario].targetSRI}%. Three years of history are a thin basis for a date this ` +
      `far away, so this is a trend illustration rather than a forecast. ` +
      `Inputs: ${provenanceMix.measured} measured, ${provenanceMix.reported} reported, ` +
      `${provenanceMix.estimated} estimated by this project — ` +
      `${Math.round(provenanceMix.measuredWeightShare * 100)}% of index weight rests on ` +
      `objective measurements. The ±${uncertainty} points combine doubt about the values ` +
      `with how much the result depends on which metrics were chosen. They do not cover ` +
      `the targets, the domain weights or the speed of future growth.`,
  };
}
