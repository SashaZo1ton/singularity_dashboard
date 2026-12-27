import { describe, it, expect } from "vitest";
import {
  EVIDENCE_REVIEWED_ON,
  getMetricsWithoutFreshData,
  INDEX_REVISION_NOTE,
  METRIC_EVIDENCE,
} from "./metricEvidence";
import {
  calculateSRI,
  METRICS_STALE_AFTER_DAYS,
  SINGULARITY_THRESHOLDS,
} from "./sri";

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
    expect(listed).toContain("mmlu");
    expect(listed).not.toContain("arc_agi_2");
  });

  it("says in public what is estimated, chosen here, or simulated", () => {
    // Promised to the owner when these metrics were adopted.
    expect(METRIC_EVIDENCE.ai_chip_price.caveat).toMatch(/estimate/);
    expect(METRIC_EVIDENCE.ai_chip_price.caveat).toMatch(
      /target was chosen by this project/
    );
    expect(METRIC_EVIDENCE.behavior_1k.caveat).toMatch(/simulator/);
  });

  it("quotes the current index in the revision note", () => {
    expect(INDEX_REVISION_NOTE).toContain(`to ${calculateSRI()}%)`);
  });
});
