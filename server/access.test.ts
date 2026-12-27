import { describe, expect, it, vi, beforeEach } from "vitest";
import { TRPCError } from "@trpc/server";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import type { User } from "../drizzle/schema";
import { resetRateLimits } from "./rateLimit";

/**
 * Access-control contract for the tRPC surface.
 *
 * Every procedure in this app used to be `publicProcedure`, which meant an
 * anonymous visitor could wipe the article table, spend the owner's LLM budget
 * and push notifications to their phone. These tests pin the intended policy so
 * a new procedure cannot quietly ship as public — `router coverage` fails until
 * the author classifies it here.
 */

vi.mock("./_core/llm", () => ({ invokeLLM: vi.fn() }));
vi.mock("./_core/gemini", () => ({ invokeGemini: vi.fn() }));
vi.mock("./_core/claude", () => ({ invokeClaude: vi.fn() }));
vi.mock("./_core/notification", () => ({
  notifyOwner: vi.fn().mockResolvedValue(true),
}));
vi.mock("./db", () => ({ getDb: vi.fn().mockResolvedValue(null) }));
vi.mock("./metrics/ingest", () => ({
  ingestAllMetrics: vi.fn().mockResolvedValue({ results: [] }),
}));

type ProcedurePath = string;

interface Route {
  path: ProcedurePath;
  input?: unknown;
}

/** Mutating or owner-scoped. Must reject anyone who is not the owner. */
const OWNER_ONLY: Route[] = [
  { path: "news.refresh" },
  { path: "news.enrich", input: { limit: 1 } },
  { path: "news.backfillTiers" },
  { path: "news.cleanup", input: { daysOld: 1 } },
  { path: "alerts.scan" },
  { path: "alerts.sendNotifications" },
  { path: "alerts.acknowledge", input: { alertId: 1 } },
  { path: "alerts.getSettings" },
  { path: "alerts.updateSettings", input: { notificationsEnabled: false } },
  { path: "dailyUpdate.runFull", input: { sendReport: true } },
  { path: "dailyUpdate.startAutoRefresh", input: { intervalMinutes: 60 } },
  { path: "dailyUpdate.stopAutoRefresh" },
  { path: "system.notifyOwner", input: { title: "t", content: "c" } },
  // Makes outbound requests to third-party publishers and writes the values
  // that drive the index.
  { path: "metrics.refresh" },
  // Writes the numbers the whole index is computed from. Anonymous access
  // here would let anyone move the countdown.
  {
    path: "metrics.setValue",
    input: {
      metricId: "swe_bench_verified",
      value: 90,
      source: "SWE-bench",
      sourceUrl: "https://example.com/leaderboard",
    },
  },
  { path: "metrics.clearValue", input: { metricId: "swe_bench_verified" } },
];

/** Personal actions. A session is required, but an admin role is not. */
const USER_ONLY: Route[] = [
  { path: "bookmarks.list", input: { limit: 10 } },
  { path: "bookmarks.ids" },
  { path: "bookmarks.add", input: { articleId: 1 } },
  { path: "bookmarks.remove", input: { articleId: 1 } },
];

/** Must stay reachable without a session — this is a public dashboard. */
const PUBLIC_READS: Route[] = [
  { path: "news.list", input: {} },
  { path: "news.stats" },
  { path: "news.sources" },
  { path: "alerts.list", input: {} },
  { path: "alerts.stats" },
  { path: "alerts.keywords" },
  { path: "alerts.testDetection", input: { title: "A breakthrough" } },
  { path: "dailyUpdate.status" },
  { path: "auth.me" },
  { path: "metrics.current" },
  {
    path: "metrics.readings",
    input: { metricId: "swe_bench_verified", limit: 5 },
  },
  { path: "metrics.history", input: {} },
  { path: "metrics.latest" },
  { path: "billing.availability" },
];

/**
 * Anonymous but rate limited, because each call bills the project owner.
 * Behaviour is covered in jarvis.test.ts; listed here for coverage accounting.
 */
const METERED_PUBLIC: ProcedurePath[] = [
  "jarvis.askText",
  "jarvis.processVoice",
];

/** Any signed-in user, acting on their own data. */
const SIGNED_IN: Route[] = [
  { path: "billing.subscription" },
  { path: "billing.checkout", input: { interval: "month" } },
  { path: "billing.cancel" },
  { path: "billing.resume" },
  { path: "billing.portal" },
];

/** Session lifecycle and liveness — no side effects worth protecting. */
const UNGUARDED: ProcedurePath[] = ["auth.logout", "system.health"];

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

const visitor: User = { ...owner, id: 2, openId: "visitor", role: "user" };

function makeContext(user: User | null): TrpcContext {
  const ip = "10.0.0.1";
  return {
    user,
    req: {
      protocol: "https",
      headers: {},
      ip,
      socket: { remoteAddress: ip },
    } as unknown as TrpcContext["req"],
    res: { clearCookie: vi.fn() } as unknown as TrpcContext["res"],
  };
}

/** Invoke a procedure by dotted path against a caller with the given session. */
function invoke(user: User | null, route: Route): Promise<unknown> {
  const api = appRouter.createCaller(makeContext(user)) as unknown as Record<
    string,
    Record<string, (input?: unknown) => Promise<unknown>>
  >;
  const [group, procedure] = route.path.split(".");
  return api[group][procedure](route.input);
}

function codeOf(error: unknown): string | undefined {
  return error instanceof TRPCError ? error.code : undefined;
}

beforeEach(() => {
  resetRateLimits();
  vi.clearAllMocks();
});

describe("owner-only procedures", () => {
  it.each(OWNER_ONLY)("$path rejects an anonymous caller", async route => {
    await expect(invoke(null, route)).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
  });

  it.each(OWNER_ONLY)("$path rejects a signed-in non-owner", async route => {
    await expect(invoke(visitor, route)).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
  });

  it.each(OWNER_ONLY)("$path admits the owner", async route => {
    // The owner passes the auth gate. Downstream failures are fine here — the
    // test environment has no database — but must not be an auth rejection.
    try {
      await invoke(owner, route);
    } catch (error) {
      expect(codeOf(error)).not.toBe("FORBIDDEN");
      expect(codeOf(error)).not.toBe("UNAUTHORIZED");
    }
  });
});

describe("signed-in user procedures", () => {
  it.each(USER_ONLY)("$path rejects an anonymous caller", async route => {
    await expect(invoke(null, route)).rejects.toMatchObject({
      code: "UNAUTHORIZED",
    });
  });

  it.each(USER_ONLY)("$path admits a signed-in visitor", async route => {
    try {
      await invoke(visitor, route);
    } catch (error) {
      expect(codeOf(error)).not.toBe("FORBIDDEN");
      expect(codeOf(error)).not.toBe("UNAUTHORIZED");
    }
  });
});

describe("public reads", () => {
  it.each(PUBLIC_READS)("$path is reachable anonymously", async route => {
    try {
      await invoke(null, route);
    } catch (error) {
      expect(codeOf(error)).not.toBe("FORBIDDEN");
      expect(codeOf(error)).not.toBe("UNAUTHORIZED");
    }
  });
});

describe("signed-in procedures", () => {
  it.each(SIGNED_IN)("$path rejects an anonymous caller", async route => {
    await expect(invoke(null, route)).rejects.toMatchObject({
      code: "UNAUTHORIZED",
    });
  });

  it.each(SIGNED_IN)("$path admits an ordinary user", async route => {
    try {
      await invoke(visitor, route);
    } catch (error) {
      expect(codeOf(error)).not.toBe("FORBIDDEN");
      expect(codeOf(error)).not.toBe("UNAUTHORIZED");
    }
  });
});

describe("router coverage", () => {
  it("classifies every procedure in the router", () => {
    const classified = new Set<ProcedurePath>([
      ...OWNER_ONLY.map(r => r.path),
      ...USER_ONLY.map(r => r.path),
      ...PUBLIC_READS.map(r => r.path),
      ...SIGNED_IN.map(r => r.path),
      ...METERED_PUBLIC,
      ...UNGUARDED,
    ]);

    const unclassified = Object.keys(appRouter._def.procedures).filter(
      path => !classified.has(path)
    );

    expect(unclassified).toEqual([]);
  });
});
