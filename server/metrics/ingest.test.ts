import { describe, it, expect, vi } from "vitest";
import type { MetricSource } from "@shared/metricSources";
import { ingestSource, shareDownloads, type FetchLike } from "./ingest";

/**
 * End-to-end behaviour of one ingestion attempt, with the network injected.
 * The point of these tests is the guarantee that a broken or hostile response
 * can never replace a good stored value.
 */

const source = (over: Partial<MetricSource> = {}): MetricSource => ({
  metricId: "swe_bench_verified",
  publisher: "SWE-bench",
  homepage: "https://example.com/",
  url: "https://example.com/verified.json",
  format: "json",
  extractor: { kind: "json", path: "score" },
  min: 0,
  max: 100,
  verified: true,
  ...over,
});

/** Fetch stub returning a fixed body. */
const respondWith = (body: string, ok = true, status = 200): FetchLike =>
  vi.fn().mockResolvedValue({ ok, status, text: async () => body });

describe("ingestSource — success", () => {
  it("accepts a valid reading", async () => {
    const outcome = await ingestSource(
      source(),
      undefined,
      respondWith(JSON.stringify({ score: 85.2 }))
    );

    expect(outcome).toMatchObject({
      metricId: "swe_bench_verified",
      status: "accepted",
      value: 85.2,
    });
  });

  it("reports an unchanged value separately from a new one", async () => {
    const outcome = await ingestSource(
      source(),
      85.2,
      respondWith(JSON.stringify({ score: 85.2 }))
    );
    expect(outcome.status).toBe("unchanged");
  });

  it("carries the previous value through for context", async () => {
    const outcome = await ingestSource(
      source(),
      80,
      respondWith(JSON.stringify({ score: 85.2 }))
    );
    expect(outcome).toMatchObject({ status: "accepted", previous: 80 });
  });

  it("sends a descriptive user agent and accept header", async () => {
    const fetchImpl = respondWith(JSON.stringify({ score: 85.2 }));
    await ingestSource(source(), undefined, fetchImpl);

    const [, init] = (fetchImpl as ReturnType<typeof vi.fn>).mock.calls[0];
    expect(init.headers["User-Agent"]).toContain("SingularityDashboard");
    expect(init.headers.Accept).toContain("application/json");
  });
});

describe("ingestSource — transport failures", () => {
  it("reports a non-OK response as an error, not a rejection", async () => {
    const outcome = await ingestSource(
      source(),
      85.2,
      respondWith("Not Found", false, 404)
    );

    expect(outcome).toMatchObject({ status: "error", reason: "HTTP 404" });
    // Crucially the stored value is untouched.
    expect(outcome.value).toBeUndefined();
    expect(outcome.previous).toBe(85.2);
  });

  it("reports a thrown network error without losing the previous value", async () => {
    const failing: FetchLike = vi
      .fn()
      .mockRejectedValue(new Error("ETIMEDOUT"));
    const outcome = await ingestSource(source(), 85.2, failing);

    expect(outcome).toMatchObject({
      status: "error",
      reason: "ETIMEDOUT",
      previous: 85.2,
    });
    expect(outcome.value).toBeUndefined();
  });
});

describe("ingestSource — bad payloads never overwrite good data", () => {
  it("rejects an HTML error page served with a 200", async () => {
    const outcome = await ingestSource(
      source(),
      85.2,
      respondWith("<!doctype html><h1>Service temporarily unavailable</h1>")
    );

    expect(outcome.status).toBe("rejected");
    expect(outcome.value).toBeUndefined();
    expect(outcome.reason).toMatch(/not JSON/);
  });

  it("rejects a value outside the plausible range", async () => {
    const outcome = await ingestSource(
      source(),
      85.2,
      respondWith(JSON.stringify({ score: 2026 }))
    );

    expect(outcome.status).toBe("rejected");
    expect(outcome.reason).toMatch(/outside plausible range/);
  });

  it("rejects an implausible jump even when inside the range", async () => {
    const outcome = await ingestSource(
      source({ maxRelativeChange: 0.35 }),
      85.2,
      respondWith(JSON.stringify({ score: 3 }))
    );

    expect(outcome.status).toBe("rejected");
    expect(outcome.reason).toMatch(/over the 35% limit/);
  });

  it("rejects a regression on a monotonic metric", async () => {
    const outcome = await ingestSource(
      source({ direction: "increasing" }),
      85.2,
      respondWith(JSON.stringify({ score: 70 }))
    );

    expect(outcome.status).toBe("rejected");
    expect(outcome.reason).toMatch(/only increases/);
  });

  it("rejects a payload whose shape changed under us", async () => {
    const outcome = await ingestSource(
      source(),
      85.2,
      respondWith(JSON.stringify({ data: { score: 85.2 } }))
    );

    expect(outcome.status).toBe("rejected");
    expect(outcome.reason).toMatch(/path not found/);
  });

  it("rejects an empty body", async () => {
    const outcome = await ingestSource(source(), 85.2, respondWith(""));
    expect(outcome.status).toBe("rejected");
  });
});

describe("ingestSource — leaderboard shape", () => {
  it("takes the best score from a leaderboard", async () => {
    const outcome = await ingestSource(
      source({
        extractor: { kind: "json-max", path: "results", field: "resolved" },
      }),
      undefined,
      respondWith(
        JSON.stringify({
          results: [{ resolved: 71.4 }, { resolved: 85.2 }, { resolved: 64 }],
        })
      )
    );

    expect(outcome).toMatchObject({ status: "accepted", value: 85.2 });
  });
});

describe("ingestSource — dated entries", () => {
  const dated = source({
    extractor: { kind: "csv-max", field: "Score" },
    asOfField: "Date",
  });

  it("dates the reading by its newest entry, not by the fetch", async () => {
    const csv = "Score,Date\n40,2026-07-24\n30,2026-09-02\n10,2999-01-01\n";
    expect(await ingestSource(dated, 40, respondWith(csv))).toMatchObject({
      status: "unchanged",
      value: 40,
      asOf: "2026-09-02",
    });
  });

  it("rejects a file whose dates are gone", async () => {
    const outcome = await ingestSource(dated, 40, respondWith("Score\n41\n"));
    expect(outcome.status).toBe("rejected");
    expect(outcome.value).toBeUndefined();
  });
});

describe("shareDownloads", () => {
  it("fetches a file once for several sources", async () => {
    const fetchImpl = respondWith(JSON.stringify({ score: 85.2 }));
    const shared = shareDownloads(fetchImpl);
    const outcomes = await Promise.all([
      ingestSource(source(), undefined, shared),
      ingestSource(source({ metricId: "mmlu" }), undefined, shared),
    ]);

    expect(outcomes.map(o => o.value)).toEqual([85.2, 85.2]);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });
});
