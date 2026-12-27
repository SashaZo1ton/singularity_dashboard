import { describe, it, expect } from "vitest";
import { validateSourceShape } from "../server/metrics/validate";
import {
  getManualReason,
  getMetricSource,
  getVerifiedSources,
  MANUAL_ONLY,
  METRIC_SOURCES,
} from "./metricSources";
import { SINGULARITY_THRESHOLDS, type MetricId } from "./sri";

const ALL_METRIC_IDS = new Set<MetricId>(
  SINGULARITY_THRESHOLDS.flatMap(d => d.metrics.map(m => m.id))
);

describe("metric source registry", () => {
  it("references only metrics that exist in the index", () => {
    for (const source of METRIC_SOURCES) {
      expect(ALL_METRIC_IDS).toContain(source.metricId);
    }
  });

  it("has at most one source per metric", () => {
    const ids = METRIC_SOURCES.map(s => s.metricId);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("passes its own shape validation", () => {
    for (const source of METRIC_SOURCES) {
      expect({
        metric: source.metricId,
        problems: validateSourceShape(source),
      }).toEqual({ metric: source.metricId, problems: [] });
    }
  });

  it("gives every source a publisher and a human-checkable homepage", () => {
    for (const source of METRIC_SOURCES) {
      expect(source.publisher.trim()).toBeTruthy();
      expect(source.homepage).toMatch(/^https:\/\//);
    }
  });

  it("bounds every source, so a garbage reading cannot reach the index", () => {
    for (const source of METRIC_SOURCES) {
      expect(Number.isFinite(source.min)).toBe(true);
      expect(Number.isFinite(source.max)).toBe(true);
      expect(source.min).toBeLessThan(source.max);
    }
  });
});

describe("verification gate", () => {
  it("only exposes sources explicitly marked verified", () => {
    for (const source of getVerifiedSources()) {
      expect(source.verified).toBe(true);
    }
  });

  it("keeps unverified sources out of the ingestion set", () => {
    const unverified = METRIC_SOURCES.filter(s => !s.verified);
    const exposed = getVerifiedSources().map(s => s.metricId);
    for (const source of unverified) {
      expect(exposed).not.toContain(source.metricId);
    }
  });

  it("enables only the sources that were probed live", () => {
    // Verification means someone ran `pnpm metrics:probe` against the live
    // endpoint and compared the number with the publisher's page. Extend this
    // list only after doing the same.
    const preVerified = METRIC_SOURCES.filter(s => s.verified).map(
      s => s.metricId
    );
    expect(preVerified).toEqual([
      "arc_agi_2",
      "gpqa_diamond",
      "osworld_2",
      "remote_labor_index",
      "ai_chip_price",
    ]);
  });
});

describe("manual-only metrics", () => {
  it("documents a reason for every manual metric", () => {
    for (const [metricId, reason] of Object.entries(MANUAL_ONLY)) {
      expect(ALL_METRIC_IDS).toContain(metricId as MetricId);
      expect(reason && reason.length).toBeGreaterThan(20);
    }
  });

  it("never marks a metric both automated and manual-only", () => {
    for (const source of METRIC_SOURCES) {
      expect(getManualReason(source.metricId)).toBeUndefined();
    }
  });

  it("accounts for every metric as either automatable or explicitly manual", () => {
    const automated = new Set(METRIC_SOURCES.map(s => s.metricId));
    const manual = new Set(Object.keys(MANUAL_ONLY));

    const unaccounted = [...ALL_METRIC_IDS].filter(
      id => !automated.has(id) && !manual.has(id)
    );

    // Every metric must be a deliberate decision: either it has a source, or
    // there is a recorded reason it cannot have one.
    expect(unaccounted).toEqual([]);
  });
});

describe("getMetricSource", () => {
  it("finds a configured source", () => {
    expect(getMetricSource("swe_bench_verified")?.publisher).toBe("SWE-bench");
  });

  it("returns undefined for a metric with no source", () => {
    expect(getMetricSource("behavior_1k")).toBeUndefined();
  });
});
