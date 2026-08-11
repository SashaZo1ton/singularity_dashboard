import { describe, it, expect } from "vitest";
import type { MetricSource } from "@shared/metricSources";
import { validateSourceShape, validateValue } from "./validate";

/**
 * The guard that decides whether an unattended number reaches the index.
 * The cases that matter are the ones where a fetch *succeeds* and returns
 * something wrong.
 */

const source = (over: Partial<MetricSource> = {}): MetricSource => ({
  metricId: "swe_bench_verified",
  publisher: "Test Publisher",
  homepage: "https://example.com/",
  url: "https://example.com/data.json",
  format: "json",
  extractor: { kind: "json", path: "value" },
  min: 0,
  max: 100,
  verified: true,
  ...over,
});

describe("validateValue — bounds", () => {
  it("accepts a value inside the plausible range", () => {
    expect(validateValue(source(), 85.2)).toEqual({ ok: true, value: 85.2 });
  });

  it("accepts the exact boundaries", () => {
    expect(validateValue(source(), 0).ok).toBe(true);
    expect(validateValue(source(), 100).ok).toBe(true);
  });

  it("rejects a value above the range", () => {
    // The classic failure: a redesigned page yields a year.
    const result = validateValue(source(), 2026);
    expect(result).toMatchObject({ ok: false });
    expect(result.ok === false && result.reason).toMatch(
      /outside plausible range/
    );
  });

  it("rejects a value below the range", () => {
    expect(validateValue(source({ min: 1 }), -5).ok).toBe(false);
  });

  it("rejects a non-finite value", () => {
    expect(validateValue(source(), NaN).ok).toBe(false);
    expect(validateValue(source(), Infinity).ok).toBe(false);
  });

  it("rejects an HTTP status code parsed as a score", () => {
    expect(validateValue(source(), 404).ok).toBe(false);
  });
});

describe("validateValue — scaling", () => {
  it("applies scale before checking bounds", () => {
    // A publisher emitting 0-1 fractions for a percentage metric.
    expect(validateValue(source({ scale: 100 }), 0.852)).toEqual({
      ok: true,
      value: 85.2,
    });
  });

  it("rejects when scaling pushes the value out of range", () => {
    expect(validateValue(source({ scale: 100 }), 85.2).ok).toBe(false);
  });
});

describe("validateValue — rate of change", () => {
  const guarded = source({ maxRelativeChange: 0.35 });

  it("accepts a plausible move", () => {
    expect(validateValue(guarded, 90, { previous: 85 }).ok).toBe(true);
  });

  it("rejects an implausible jump", () => {
    const result = validateValue(guarded, 12, { previous: 85 });
    expect(result).toMatchObject({ ok: false });
    expect(result.ok === false && result.reason).toMatch(/over the 35% limit/);
  });

  it("applies the limit symmetrically", () => {
    expect(validateValue(guarded, 99, { previous: 50 }).ok).toBe(false);
  });

  it("skips the check with no previous value", () => {
    expect(validateValue(guarded, 12).ok).toBe(true);
  });

  it("skips the check when the previous value is zero", () => {
    // Relative change is undefined against zero; bounds still apply.
    expect(validateValue(guarded, 12, { previous: 0 }).ok).toBe(true);
  });

  it("accepts any move when no limit is configured", () => {
    expect(validateValue(source(), 5, { previous: 95 }).ok).toBe(true);
  });
});

describe("validateValue — direction", () => {
  it("rejects a decrease on a monotonically increasing metric", () => {
    const result = validateValue(source({ direction: "increasing" }), 80, {
      previous: 85,
    });
    expect(result).toMatchObject({ ok: false });
    expect(result.ok === false && result.reason).toMatch(/only increases/);
  });

  it("accepts an increase on an increasing metric", () => {
    expect(
      validateValue(source({ direction: "increasing" }), 90, { previous: 85 })
        .ok
    ).toBe(true);
  });

  it("rejects an increase on a decreasing metric", () => {
    const result = validateValue(
      source({ min: 1, max: 100000, direction: "decreasing" }),
      250,
      { previous: 195 }
    );
    expect(result).toMatchObject({ ok: false });
    expect(result.ok === false && result.reason).toMatch(/only decreases/);
  });

  it("accepts a decrease on a decreasing metric", () => {
    expect(
      validateValue(
        source({ min: 1, max: 100000, direction: "decreasing" }),
        150,
        { previous: 195 }
      ).ok
    ).toBe(true);
  });

  it("accepts an unchanged value under either direction", () => {
    expect(
      validateValue(source({ direction: "increasing" }), 85, { previous: 85 })
        .ok
    ).toBe(true);
  });
});

describe("validateSourceShape", () => {
  it("passes a well-formed descriptor", () => {
    expect(validateSourceShape(source())).toEqual([]);
  });

  it("catches inverted bounds", () => {
    expect(validateSourceShape(source({ min: 100, max: 0 }))).toContainEqual(
      expect.stringMatching(/min .* must be below max/)
    );
  });

  it("requires https", () => {
    expect(
      validateSourceShape(source({ url: "http://example.com/data.json" }))
    ).toContainEqual(expect.stringMatching(/must be https/));
  });

  it("catches a regex with no capturing group", () => {
    expect(
      validateSourceShape(
        source({ extractor: { kind: "regex", pattern: "no group here" } })
      )
    ).toContainEqual(expect.stringMatching(/capturing group/));
  });

  it("catches an invalid regex", () => {
    expect(
      validateSourceShape(
        source({ extractor: { kind: "regex", pattern: "([unclosed" } })
      )
    ).toContainEqual(expect.stringMatching(/invalid regex/));
  });

  it("catches a zero scale that would blank every reading", () => {
    expect(validateSourceShape(source({ scale: 0 }))).toContainEqual(
      expect.stringMatching(/scale of 0/)
    );
  });

  it("catches an absurd change limit", () => {
    expect(
      validateSourceShape(source({ maxRelativeChange: 50 }))
    ).toContainEqual(expect.stringMatching(/sensible/));
  });
});
