import {
  SINGULARITY_THRESHOLDS,
  type MetricId,
  type MetricThreshold,
} from "@shared/sri";

const metricById = new Map<MetricId, MetricThreshold>(
  SINGULARITY_THRESHOLDS.flatMap(domain => domain.metrics).map(metric => [
    metric.id,
    metric,
  ])
);

export type ManualMetricInput = {
  metricId: MetricId;
  value: number;
  source: string;
  sourceUrl: string;
};

export type ManualMetricValidation =
  | { ok: true; metric: MetricThreshold; source: string; sourceUrl: string }
  | { ok: false; reason: string };

/** Validate a human-reviewed metric before it can affect the live SRI. */
export function validateManualMetric(
  input: ManualMetricInput
): ManualMetricValidation {
  const metric = metricById.get(input.metricId);
  if (!metric)
    return { ok: false, reason: `unknown metric: ${input.metricId}` };
  if (!Number.isFinite(input.value))
    return { ok: false, reason: "value must be finite" };
  if (input.value < metric.plausibleMin || input.value > metric.plausibleMax) {
    return {
      ok: false,
      reason:
        `${input.value} is outside the plausible range for ${metric.name} ` +
        `[${metric.plausibleMin}, ${metric.plausibleMax}] ${metric.unit}`.trim(),
    };
  }
  const source = input.source.trim();
  if (source.length < 2 || source.length > 128)
    return { ok: false, reason: "source must be 2–128 characters" };
  let sourceUrl: URL;
  try {
    sourceUrl = new URL(input.sourceUrl);
  } catch {
    return { ok: false, reason: "sourceUrl must be a valid URL" };
  }
  if (sourceUrl.protocol !== "https:")
    return { ok: false, reason: "sourceUrl must use HTTPS" };
  return { ok: true, metric, source, sourceUrl: sourceUrl.toString() };
}
