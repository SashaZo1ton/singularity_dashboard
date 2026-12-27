import { describe, expect, it } from "vitest";
import { getMetricLedgerRows } from "./metricLedger";

describe("getMetricLedgerRows", () => {
  const rows = getMetricLedgerRows();

  it("covers each index input exactly once", () => {
    expect(rows).toHaveLength(18);
    expect(new Set(rows.map(row => row.id)).size).toBe(rows.length);
  });

  it("labels candidate and manual sources without presenting candidates as live", () => {
    const sweBench = rows.find(row => row.id === "swe_bench_verified");
    const mmlu = rows.find(row => row.id === "mmlu");

    expect(sweBench?.source).toMatchObject({
      kind: "candidate",
      label: "SWE-bench",
      verified: false,
    });
    expect(mmlu?.source).toMatchObject({ kind: "manual" });
    expect(rows.find(row => row.id === "logical_qubits")?.source).toMatchObject(
      {
        kind: "manual",
        reference: { title: "Quantinuum Helios, arXiv:2602.22211" },
      }
    );
  });
});
