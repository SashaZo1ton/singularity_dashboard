import { describe, expect, it } from "vitest";
import { validateManualMetric } from "./manual";

describe("validateManualMetric", () => {
  const valid = {
    metricId: "arc_agi_2" as const,
    value: 92.5,
    source: "ARC Prize",
    sourceUrl: "https://arcprize.org/results",
  };
  it("accepts a bounded HTTPS value with provenance", () => {
    expect(validateManualMetric(valid)).toMatchObject({
      ok: true,
      source: "ARC Prize",
    });
  });
  it("rejects values outside the metric's documented range", () => {
    expect(validateManualMetric({ ...valid, value: 101 })).toMatchObject({
      ok: false,
    });
  });
  it("rejects an untraceable source URL", () => {
    expect(
      validateManualMetric({ ...valid, sourceUrl: "http://example.com" })
    ).toMatchObject({ ok: false });
  });
});
