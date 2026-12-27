import type { MetricSource } from "@shared/metricSources";

/**
 * Plausibility checks on a freshly fetched metric value.
 *
 * This is the layer that decides whether an automated number is allowed to
 * reach the index. It exists because the failure mode that matters here is not
 * a fetch that errors — that is obvious and safe — but a fetch that succeeds
 * and returns something wrong: a redesigned page yielding a year, a row count,
 * or a "404" parsed as 404.
 *
 * The rule throughout: when in doubt, reject and keep the previous value. A
 * stale number that someone vouched for beats a fresh number nobody checked.
 */

export type ValidationResult =
  | { ok: true; value: number }
  | { ok: false; reason: string };

export interface ValidationContext {
  /** Value currently in use, if any, for change-rate and direction checks. */
  previous?: number;
}

export function validateValue(
  source: MetricSource,
  rawValue: number,
  context: ValidationContext = {}
): ValidationResult {
  if (!Number.isFinite(rawValue)) {
    return { ok: false, reason: `value is not finite: ${rawValue}` };
  }

  const scaled = rawValue * (source.scale ?? 1);
  const value =
    source.decimals === undefined
      ? scaled
      : Number(scaled.toFixed(source.decimals));

  if (value < source.min || value > source.max) {
    return {
      ok: false,
      reason: `value ${value} outside plausible range [${source.min}, ${source.max}]`,
    };
  }

  const { previous } = context;
  if (previous === undefined) {
    // Nothing to compare against: bounds are the only guard available.
    return { ok: true, value };
  }

  if (source.direction && previous !== 0) {
    const movedDown = value < previous;
    if (source.direction === "increasing" && movedDown) {
      return {
        ok: false,
        reason: `value ${value} decreased from ${previous}, but this metric only increases`,
      };
    }
    if (source.direction === "decreasing" && value > previous) {
      return {
        ok: false,
        reason: `value ${value} increased from ${previous}, but this metric only decreases`,
      };
    }
  }

  if (source.maxRelativeChange !== undefined && previous !== 0) {
    const change = Math.abs(value - previous) / Math.abs(previous);
    if (change > source.maxRelativeChange) {
      return {
        ok: false,
        reason:
          `value ${value} differs from ${previous} by ${(change * 100).toFixed(1)}%, ` +
          `over the ${(source.maxRelativeChange * 100).toFixed(0)}% limit — ` +
          `the extractor is more likely broken than the world changed this fast`,
      };
    }
  }

  return { ok: true, value };
}

/**
 * Static checks on a descriptor itself, run by the probe command and by tests.
 * Catches a source that could never work before it is ever trusted.
 */
export function validateSourceShape(source: MetricSource): string[] {
  const problems: string[] = [];

  if (source.min >= source.max) {
    problems.push(`min (${source.min}) must be below max (${source.max})`);
  }
  if (!source.url.startsWith("https://")) {
    problems.push("url must be https");
  }
  if (
    source.maxRelativeChange !== undefined &&
    (source.maxRelativeChange <= 0 || source.maxRelativeChange > 10)
  ) {
    problems.push(
      `maxRelativeChange ${source.maxRelativeChange} is outside a sensible (0, 10] range`
    );
  }
  if (source.scale !== undefined && source.scale === 0) {
    problems.push("scale of 0 would zero every reading");
  }

  if ((source.format === "zip") !== (source.zipEntry !== undefined)) {
    problems.push("zipEntry must be set for zip sources, and only for them");
  }

  if (source.extractor.kind === "regex") {
    try {
      const regex = new RegExp(
        source.extractor.pattern,
        source.extractor.flags
      );
      if (regex.source.replace(/\\[()]/g, "").indexOf("(") === -1) {
        problems.push("regex extractor needs a capturing group");
      }
    } catch (error) {
      problems.push(
        `invalid regex: ${error instanceof Error ? error.message : error}`
      );
    }
  }

  return problems;
}
