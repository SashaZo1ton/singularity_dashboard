/**
 * How much the index should trust each of its inputs.
 *
 * ── The problem this solves ──────────────────────────────────────────────────
 * The index treated all its metrics as equally solid. "Autonomy Level", since
 * replaced, was a subjective rating this project assigned; "SWE-bench Verified 85.2%" is a
 * number anyone can look up on a leaderboard. Averaging them as though they
 * were the same kind of fact is what let the dashboard present a single crisp
 * percentage with no indication that a third of it rests on guesswork.
 *
 * ── The model ────────────────────────────────────────────────────────────────
 * Every metric declares its `provenance` — what kind of fact it is — which sets
 * a base confidence. That confidence then decays with the age of the value,
 * because a measured number from eight months ago is not worth what it was when
 * it was taken. A metric being served by a verified automated source is treated
 * as freshly measured regardless of what the compiled-in default says.
 *
 * Confidence does **not** move the index. It produces an uncertainty band
 * around it. This distinction matters: an index that drifted downward simply
 * because nobody updated it would be reporting our ignorance as if it were a
 * change in the world.
 */

/** What kind of fact a metric is. */
export type MetricProvenance =
  /**
   * An objective figure published on a leaderboard or in a dataset, which two
   * people would read the same way. SWE-bench, ARC-AGI, GPQA.
   */
  | "measured"
  /**
   * Published by someone, but ad hoc — a vendor press release, a facility
   * announcement, an annual PDF. Real, but not a series, and not comparable
   * across publishers without judgement.
   */
  | "reported"
  /**
   * This project's own judgement. No external publisher exists, or the figure
   * blends several incompatible ones. None at present.
   */
  | "estimated";

/** Confidence in a perfectly fresh value of each kind. */
export const BASE_CONFIDENCE: Record<MetricProvenance, number> = {
  measured: 1.0,
  reported: 0.75,
  estimated: 0.45,
};

/**
 * Days after which a value's confidence has halved.
 *
 * Faster-moving evidence decays faster: a benchmark leaderboard from six months
 * ago is likely superseded, while a fusion investment total from six months ago
 * is probably still close. Kept per provenance rather than per metric to avoid
 * many more numbers nobody can justify individually.
 */
export const CONFIDENCE_HALF_LIFE_DAYS: Record<MetricProvenance, number> = {
  measured: 120,
  reported: 240,
  estimated: 365,
};

/**
 * Confidence never decays to zero. A stale estimate is weak evidence, not
 * anti-evidence, and a floor keeps the uncertainty band finite.
 */
export const MIN_CONFIDENCE = 0.1;

/**
 * How much uncertainty a completely untrusted metric contributes, in units of
 * progress (0-1). A metric at confidence 0 is treated as ±20 percentage points
 * around its stated progress; at confidence 1 it contributes nothing.
 *
 * This is a judgement call, and deliberately a single tunable constant rather
 * than a per-metric guess with false precision.
 */
export const UNCERTAINTY_AT_ZERO_CONFIDENCE = 0.2;

export interface ConfidenceInput {
  provenance: MetricProvenance;
  /** ISO date the value was last verified or fetched. */
  verifiedAt: string;
  /**
   * True when a verified automated source is currently supplying this value.
   * Such a metric is measured and fresh by construction.
   */
  automated?: boolean;
}

/**
 * Confidence in one metric's current value, in [MIN_CONFIDENCE, 1].
 */
export function metricConfidence(
  input: ConfidenceInput,
  now: Date = new Date()
): number {
  const provenance: MetricProvenance = input.automated
    ? "measured"
    : input.provenance;

  const base = BASE_CONFIDENCE[provenance];
  const ageDays = Math.max(
    0,
    (now.getTime() - new Date(`${input.verifiedAt}T00:00:00Z`).getTime()) /
      (24 * 60 * 60 * 1000)
  );

  const halfLife = CONFIDENCE_HALF_LIFE_DAYS[provenance];
  const decayed = base * Math.pow(0.5, ageDays / halfLife);

  return Math.max(MIN_CONFIDENCE, Math.min(1, decayed));
}

/**
 * Uncertainty contributed by one metric, in progress units (0-1).
 * Inverse of confidence, scaled.
 */
export function metricUncertainty(confidence: number): number {
  return (1 - confidence) * UNCERTAINTY_AT_ZERO_CONFIDENCE;
}

/**
 * Combine per-item uncertainties into the uncertainty of their mean, assuming
 * the errors move together: the plain average.
 *
 * The causes are shared. A review that came too late or a source with a rosy
 * view of itself tends to touch many metrics at once, so treating the errors as
 * independent, as this once did, let them cancel out on paper and gave a band
 * that was too narrow.
 */
export function combineAsMean(uncertainties: readonly number[]): number {
  if (uncertainties.length === 0) return 0;
  return uncertainties.reduce((acc, u) => acc + u, 0) / uncertainties.length;
}

/** Weighted form of `combineAsMean`, for domains: Σ(wᵢσᵢ) / Σwᵢ. */
export function combineWeighted(
  items: readonly { weight: number; uncertainty: number }[]
): number {
  const totalWeight = items.reduce((acc, i) => acc + i.weight, 0);
  if (totalWeight === 0) return 0;
  return (
    items.reduce((acc, i) => acc + i.weight * i.uncertainty, 0) / totalWeight
  );
}

/**
 * How far a mean would move had other, equally reasonable metrics been picked:
 * the standard error of the mean, s/√n.
 *
 * A domain whose metrics disagree (6% and 68%) says little about the domain,
 * however exactly each one is measured. One metric shows no disagreement to
 * learn from, so it contributes nothing here.
 */
export function choiceUncertainty(progresses: readonly number[]): number {
  const n = progresses.length;
  if (n < 2) return 0;
  const mean = progresses.reduce((acc, p) => acc + p, 0) / n;
  const variance =
    progresses.reduce((acc, p) => acc + (p - mean) ** 2, 0) / (n - 1);
  return Math.sqrt(variance / n);
}

/**
 * Combine weighted uncertainties that are unrelated: √(Σ(wᵢσᵢ)²) / Σwᵢ. Used
 * for the choice of metrics, which was made separately in each domain.
 */
export function combineWeightedIndependent(
  items: readonly { weight: number; uncertainty: number }[]
): number {
  const totalWeight = items.reduce((acc, i) => acc + i.weight, 0);
  if (totalWeight === 0) return 0;
  return Math.hypot(...items.map(i => i.weight * i.uncertainty)) / totalWeight;
}

/** Human-readable summary of an input mix, for the UI and the JARVIS prompt. */
export interface ProvenanceMix {
  measured: number;
  reported: number;
  estimated: number;
  /** Share of index weight carried by `measured` inputs, 0-1. */
  measuredWeightShare: number;
}
