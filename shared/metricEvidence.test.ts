import { describe, it, expect } from "vitest";
import {
  EVIDENCE_REVIEWED_ON,
  getMetricsWithoutFreshData,
  METRIC_EVIDENCE,
} from "./metricEvidence";
import { METRICS_STALE_AFTER_DAYS, SINGULARITY_THRESHOLDS } from "./sri";

const metrics = SINGULARITY_THRESHOLDS.flatMap(d => d.metrics);

const ageAtReview = (date: string) =>
  (Date.parse(EVIDENCE_REVIEWED_ON) - Date.parse(date)) / 86_400_000;

describe("metric evidence", () => {
  it.each(metrics)("$id is dated by its evidence", metric => {
    expect(METRIC_EVIDENCE[metric.id].sourceDate).toBe(metric.verifiedAt);
  });

  it.each(metrics)("$id has a status its date supports", metric => {
    const { status, sourceDate, source } = METRIC_EVIDENCE[metric.id];
    const age = ageAtReview(sourceDate);

    expect(age).toBeGreaterThanOrEqual(0);
    if (status === "confirmed") {
      expect(age).toBeLessThanOrEqual(METRICS_STALE_AFTER_DAYS);
      expect(source?.url).toMatch(/^https:\/\//);
    } else {
      expect(age).toBeGreaterThan(METRICS_STALE_AFTER_DAYS);
    }
  });

  it("never calls a value without a publisher anything but estimated", () => {
    for (const metric of metrics) {
      if (METRIC_EVIDENCE[metric.id].source === null) {
        expect([metric.id, metric.provenance]).toEqual([
          metric.id,
          "estimated",
        ]);
      }
    }
  });

  it("lists the metrics without fresh data", () => {
    const listed = getMetricsWithoutFreshData();
    expect(listed).toContain("autonomy_level");
    expect(listed).not.toContain("arc_agi_2");
  });
});
