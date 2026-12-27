import { beforeEach, describe, expect, it, vi } from "vitest";
import { getMetric } from "@shared/sri";

/** The write path of a scheduled run, with the database replaced. */
const { getDb } = vi.hoisted(() => ({ getDb: vi.fn() }));
vi.mock("../db", () => ({ getDb }));

import { ingestAllMetrics } from "./ingest";
import { recordSRISnapshot } from "./snapshots";
import { isUsableReading } from "./store";

const NOW = new Date("2026-12-27T09:00:00Z");

function fakeDb(rows: unknown[] = [], failWith?: Error) {
  const writes: Record<string, unknown>[] = [];
  getDb.mockResolvedValue({
    select: () => ({ from: async () => rows }),
    insert: () => ({
      values: (values: Record<string, unknown>) => {
        if (!failWith) writes.push(values);
        const done = failWith ? Promise.reject(failWith) : Promise.resolve();
        done.catch(() => {});
        return Object.assign(done, { onDuplicateKeyUpdate: () => done });
      },
    }),
  });
  return writes;
}

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

describe("recordSRISnapshot", () => {
  it("writes one row dated by the UTC day", async () => {
    const writes = fakeDb();
    const result = await recordSRISnapshot(NOW);
    expect(result).toMatchObject({ recorded: true, error: null });
    expect(writes).toHaveLength(1);
    expect(writes[0]).toMatchObject({
      observedOn: "2026-12-27",
      sri: result.sri,
    });
  });

  it("reports why a write failed, instead of looking like no database", async () => {
    fakeDb([], new Error("Table 'sri_snapshots' doesn't exist"));
    expect(await recordSRISnapshot(NOW)).toMatchObject({
      recorded: false,
      error: expect.stringContaining("sri_snapshots"),
    });

    getDb.mockResolvedValue(null);
    expect(await recordSRISnapshot(NOW)).toMatchObject({
      recorded: false,
      error: null,
    });
  });
});

describe("ingestAllMetrics", () => {
  const arcPage = (score: number) => async () => ({
    ok: true,
    status: 200,
    text: async () =>
      `aria-label="${score}%. Cost per task: $1. 1st place on ARC-AGI-2."`,
  });

  it("re-dates a value the source confirms unchanged", async () => {
    const current = getMetric("ai", "ARC-AGI-2").current;
    const writes = fakeDb();
    const report = await ingestAllMetrics(arcPage(current));

    expect(report.outcomes[0].status).toBe("unchanged");
    expect(
      writes.filter(w => w.metricId === "arc_agi_2" && w.fetchedAt)
    ).toHaveLength(1);
  });

  it("checks a first reading against the compiled-in value", async () => {
    const writes = fakeDb();
    const report = await ingestAllMetrics(arcPage(60));

    expect(report.outcomes[0]).toMatchObject({ status: "rejected" });
    expect(writes.filter(w => w.fetchedAt)).toEqual([]);
  });
});

describe("isUsableReading", () => {
  it("ignores readings from a source that is switched off", () => {
    expect(isUsableReading("swe_bench_verified", new Date())).toBe(false);
  });

  it("keeps the owner's manual entry for a metric with no live source", () => {
    const now = new Date("2026-12-28");
    expect(isUsableReading("behavior_1k", now, "manual")).toBe(true);
    expect(isUsableReading("swe_bench_verified", now, "manual")).toBe(true);
  });

  it("ignores a reading older than the hand-verified value", () => {
    expect(isUsableReading("arc_agi_2", new Date("2026-12-28"))).toBe(true);
    expect(isUsableReading("arc_agi_2", new Date("2026-06-01"))).toBe(false);
  });

  it("ignores rows of metrics that left the index", () => {
    // Production still holds rows under retired ids.
    const retired = "gpu_market_maturity" as Parameters<
      typeof isUsableReading
    >[0];
    expect(isUsableReading(retired, new Date(), "manual")).toBe(false);
  });
});
