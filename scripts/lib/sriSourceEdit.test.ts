import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { applyMetricEdit, applyMetricEdits } from "./sriSourceEdit";

/**
 * This code edits the file every number in the dashboard comes from, so the
 * tests run against the real `shared/sri.ts` rather than a toy fixture — a
 * regex that works on a hand-written sample but not on the actual formatting
 * would be worse than useless.
 */

const SRI_PATH = path.resolve(
  import.meta.dirname,
  "..",
  "..",
  "shared",
  "sri.ts"
);
const REAL_SOURCE = readFileSync(SRI_PATH, "utf8");

describe("applyMetricEdit against the real shared/sri.ts", () => {
  it("rewrites both the value and the verification date", () => {
    const result = applyMetricEdit(REAL_SOURCE, {
      metricId: "mmlu",
      value: 97.4,
      verifiedAt: "2026-08-11",
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const block = blockFor(result.text, "mmlu");
    expect(block).toContain("current: 97.4,");
    expect(block).toContain('verifiedAt: "2026-08-11",');
  });

  it("touches only the targeted metric", () => {
    const result = applyMetricEdit(REAL_SOURCE, {
      metricId: "mmlu",
      value: 97.4,
      verifiedAt: "2026-08-11",
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    // Its neighbours keep their original values and dates.
    expect(blockFor(result.text, "gpqa_diamond")).toContain("current: 95.8,");
    expect(blockFor(result.text, "swe_bench_verified")).toContain(
      "current: 85.2,"
    );
    expect(blockFor(result.text, "gpqa_diamond")).toContain(
      'verifiedAt: "2026-03-14",'
    );
  });

  it("preserves the rest of the file byte for byte", () => {
    const result = applyMetricEdit(REAL_SOURCE, {
      metricId: "mmlu",
      value: 97.4,
      verifiedAt: "2026-08-11",
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    // Exactly two lines differ.
    const before = REAL_SOURCE.split("\n");
    const after = result.text.split("\n");
    expect(after).toHaveLength(before.length);

    const differing = before
      .map((line, i) => (line === after[i] ? null : i))
      .filter((i): i is number => i !== null);
    expect(differing).toHaveLength(2);
  });

  it("handles an integer value", () => {
    const result = applyMetricEdit(REAL_SOURCE, {
      metricId: "logical_qubits",
      value: 340,
      verifiedAt: "2026-08-11",
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(blockFor(result.text, "logical_qubits")).toContain("current: 340,");
  });

  it("edits plasma confinement on the real source", () => {
    const result = applyMetricEdit(REAL_SOURCE, {
      metricId: "plasma_confinement",
      value: 1066,
      verifiedAt: "2026-08-16",
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(blockFor(result.text, "plasma_confinement")).toContain(
      'verifiedAt: "2026-08-16",'
    );
  });

  it("handles a value in exponential notation", () => {
    const result = applyMetricEdit(REAL_SOURCE, {
      metricId: "quantum_error_rate",
      value: 3e-5,
      verifiedAt: "2026-08-11",
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(blockFor(result.text, "quantum_error_rate")).toContain(
      "current: 0.00003,"
    );
  });

  it("edits a metric that carries a trailing `inverse: true`", () => {
    const result = applyMetricEdit(REAL_SOURCE, {
      metricId: "flop_cost",
      value: 150,
      verifiedAt: "2026-08-11",
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const block = blockFor(result.text, "flop_cost");
    expect(block).toContain("current: 150,");
    // The flag must survive — it decides how the metric is scored.
    expect(block).toContain("inverse: true,");
  });

  it("edits the last metric in the file, which has no following id", () => {
    const result = applyMetricEdit(REAL_SOURCE, {
      metricId: "fusion_investment",
      value: 14.8,
      verifiedAt: "2026-08-11",
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(blockFor(result.text, "fusion_investment")).toContain(
      "current: 14.8,"
    );
  });

  it("refuses an unknown metric rather than editing something else", () => {
    const result = applyMetricEdit(REAL_SOURCE, {
      metricId: "not_a_metric",
      value: 1,
      verifiedAt: "2026-08-11",
    });
    expect(result).toMatchObject({ ok: false });
    if (result.ok) return;
    expect(result.reason).toMatch(/not found/);
  });
});

describe("applyMetricEdits", () => {
  it("applies several edits independently", () => {
    const result = applyMetricEdits(REAL_SOURCE, [
      { metricId: "mmlu", value: 97.4, verifiedAt: "2026-08-11" },
      { metricId: "arc_agi_2", value: 82.0, verifiedAt: "2026-08-11" },
    ]);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(blockFor(result.text, "mmlu")).toContain("current: 97.4,");
    expect(blockFor(result.text, "arc_agi_2")).toContain("current: 82,");
  });

  it("writes nothing when any edit in the batch fails", () => {
    const result = applyMetricEdits(REAL_SOURCE, [
      { metricId: "mmlu", value: 97.4, verifiedAt: "2026-08-11" },
      { metricId: "nonexistent", value: 1, verifiedAt: "2026-08-11" },
    ]);

    // All or nothing: a half-rewritten sri.ts leaves some metrics re-dated and
    // others not, with no record of which.
    expect(result).toMatchObject({ ok: false });
  });

  it("is a no-op for an empty batch", () => {
    const result = applyMetricEdits(REAL_SOURCE, []);
    expect(result).toEqual({ ok: true, text: REAL_SOURCE });
  });
});

describe("applyMetricEdit on malformed input", () => {
  it("refuses a block with no current field", () => {
    const text = '        id: "mmlu",\n        verifiedAt: "2026-01-01",\n';
    const result = applyMetricEdit(text, {
      metricId: "mmlu",
      value: 1,
      verifiedAt: "2026-08-11",
    });
    expect(result).toMatchObject({ ok: false });
    if (result.ok) return;
    expect(result.reason).toMatch(/no 'current' field/);
  });

  it("refuses a block with no verifiedAt field", () => {
    const text = '        id: "mmlu",\n        current: 5,\n';
    const result = applyMetricEdit(text, {
      metricId: "mmlu",
      value: 1,
      verifiedAt: "2026-08-11",
    });
    expect(result).toMatchObject({ ok: false });
    if (result.ok) return;
    expect(result.reason).toMatch(/no 'verifiedAt' field/);
  });

  it("refuses a duplicated metric id instead of guessing which to edit", () => {
    const text =
      '        id: "mmlu",\n        current: 5,\n        verifiedAt: "2026-01-01",\n' +
      '        id: "mmlu",\n        current: 6,\n        verifiedAt: "2026-01-01",\n';
    const result = applyMetricEdit(text, {
      metricId: "mmlu",
      value: 1,
      verifiedAt: "2026-08-11",
    });
    expect(result).toMatchObject({ ok: false });
    if (result.ok) return;
    expect(result.reason).toMatch(/more than once/);
  });
});

/** Slice out one metric's object literal for assertions. */
function blockFor(text: string, metricId: string): string {
  const start = text.indexOf(`        id: "${metricId}",`);
  if (start === -1) throw new Error(`metric ${metricId} not found`);
  const next = text.indexOf('        id: "', start + 20);
  return text.slice(start, next === -1 ? start + 600 : next);
}
