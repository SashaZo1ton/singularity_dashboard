import { describe, expect, it, vi, beforeEach } from "vitest";
import { TRPCError } from "@trpc/server";
import { appRouter } from "../routers";
import type { TrpcContext } from "../_core/context";
import type { User } from "../../drizzle/schema";
import { resetRateLimits } from "../rateLimit";
import { SINGULARITY_THRESHOLDS } from "@shared/sri";

/**
 * Manual metric entry.
 *
 * Until a source is probed and enabled, the owner typing a figure in is the
 * only way to move the index without a redeploy — which makes the guard on what
 * they may type the thing worth testing.
 */

vi.mock("../_core/llm", () => ({ invokeLLM: vi.fn() }));
vi.mock("../_core/notification", () => ({
  notifyOwner: vi.fn().mockResolvedValue(true),
}));
// No database: every store write returns false. Plausibility is checked
// before the write, so a rejected value must still fail as BAD_REQUEST — if
// the order were wrong these tests would see INTERNAL_SERVER_ERROR instead.
vi.mock("../db", () => ({ getDb: vi.fn().mockResolvedValue(null) }));

const owner: User = {
  id: 1,
  openId: "test-owner",
  name: "Owner",
  email: "owner@example.com",
  loginMethod: "manus",
  role: "admin",
  manualPaidAccess: false,
  createdAt: new Date(),
  updatedAt: new Date(),
  lastSignedIn: new Date(),
};

function callerFor(user: User | null) {
  const ip = "10.0.0.2";
  return appRouter.createCaller({
    user,
    req: {
      protocol: "https",
      headers: {},
      ip,
      socket: { remoteAddress: ip },
    } as unknown as TrpcContext["req"],
    res: { clearCookie: vi.fn() } as unknown as TrpcContext["res"],
  } as TrpcContext);
}

const codeOf = (e: unknown) => (e instanceof TRPCError ? e.code : undefined);

const SWE = SINGULARITY_THRESHOLDS.flatMap(d => d.metrics).find(
  m => m.id === "swe_bench_verified"
)!;

const valid = {
  metricId: "swe_bench_verified" as const,
  value: 90,
  source: "SWE-bench",
  sourceUrl: "https://www.swebench.com/",
};

beforeEach(() => {
  resetRateLimits();
  vi.clearAllMocks();
});

describe("metrics.setValue — the plausibility guard", () => {
  it("rejects a value above the metric's plausible maximum", async () => {
    // The failure this guards against is a decimal slip: 940 for 94.0 is
    // indistinguishable from a real edit until someone notices the countdown
    // jumped.
    await expect(
      callerFor(owner).metrics.setValue({
        ...valid,
        value: SWE.plausibleMax + 1,
      })
    ).rejects.toSatisfy(e => codeOf(e) === "BAD_REQUEST");
  });

  it("rejects a value below the plausible minimum", async () => {
    await expect(
      callerFor(owner).metrics.setValue({
        ...valid,
        value: SWE.plausibleMin - 1,
      })
    ).rejects.toSatisfy(e => codeOf(e) === "BAD_REQUEST");
  });

  it("names the metric and its range, so the owner can tell what went wrong", async () => {
    await expect(
      callerFor(owner).metrics.setValue({ ...valid, value: 9999 })
    ).rejects.toThrow(
      new RegExp(`${SWE.plausibleMin}.*${SWE.plausibleMax}`, "s")
    );
  });

  it("accepts a value inside the range, reaching the store", async () => {
    // With no database the write fails — but as a storage error, which is
    // proof the value passed the guard rather than being rejected by it.
    await expect(callerFor(owner).metrics.setValue(valid)).rejects.toSatisfy(
      e => codeOf(e) === "INTERNAL_SERVER_ERROR"
    );
  });

  it("accepts the exact bounds", async () => {
    for (const value of [SWE.plausibleMin, SWE.plausibleMax]) {
      await expect(
        callerFor(owner).metrics.setValue({ ...valid, value })
      ).rejects.toSatisfy(e => codeOf(e) === "INTERNAL_SERVER_ERROR");
    }
  });

  it("rejects a non-finite value before any range check", async () => {
    await expect(
      callerFor(owner).metrics.setValue({ ...valid, value: Number.NaN })
    ).rejects.toSatisfy(e => codeOf(e) === "BAD_REQUEST");
  });

  it("requires a source URL, so a hand-entered figure stays traceable", async () => {
    await expect(
      callerFor(owner).metrics.setValue({ ...valid, sourceUrl: "not a url" })
    ).rejects.toSatisfy(e => codeOf(e) === "BAD_REQUEST");
  });

  it("requires HTTPS and a named publisher", async () => {
    for (const bad of [{ sourceUrl: "http://example.com" }, { source: " " }]) {
      await expect(
        callerFor(owner).metrics.setValue({ ...valid, ...bad })
      ).rejects.toSatisfy(e => codeOf(e) === "BAD_REQUEST");
    }
  });

  it("rejects an unknown metric id", async () => {
    await expect(
      callerFor(owner).metrics.setValue({
        ...valid,
        metricId: "no_such_metric" as never,
      })
    ).rejects.toSatisfy(e => codeOf(e) === "BAD_REQUEST");
  });
});

describe("metrics.setValue — who may call it", () => {
  it("refuses an anonymous caller", async () => {
    await expect(callerFor(null).metrics.setValue(valid)).rejects.toSatisfy(
      e => codeOf(e) === "FORBIDDEN"
    );
  });

  it("refuses a signed-in non-owner", async () => {
    const visitor: User = { ...owner, id: 2, role: "user" };
    await expect(callerFor(visitor).metrics.setValue(valid)).rejects.toSatisfy(
      e => codeOf(e) === "FORBIDDEN"
    );
  });

  it("refuses a non-owner before validating the input", async () => {
    // An out-of-range value from a stranger must read as FORBIDDEN, not as a
    // range error: otherwise the endpoint reports on the index's internals to
    // anyone who pokes it.
    await expect(
      callerFor(null).metrics.setValue({ ...valid, value: 1e9 })
    ).rejects.toSatisfy(e => codeOf(e) === "FORBIDDEN");
  });
});

describe("metrics.clearValue", () => {
  it("refuses an anonymous caller", async () => {
    await expect(
      callerFor(null).metrics.clearValue({ metricId: "swe_bench_verified" })
    ).rejects.toSatisfy(e => codeOf(e) === "FORBIDDEN");
  });

  it("rejects an unknown metric id", async () => {
    await expect(
      callerFor(owner).metrics.clearValue({ metricId: "nope" as never })
    ).rejects.toSatisfy(e => codeOf(e) === "BAD_REQUEST");
  });
});
