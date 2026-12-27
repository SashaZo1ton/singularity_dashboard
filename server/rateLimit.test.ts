import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import {
  consume,
  rateLimitBucketCount,
  RATE_LIMITS,
  resetRateLimits,
  type RateLimitOptions,
} from "./rateLimit";

/**
 * The rate limiter is the only thing standing between an anonymous visitor and
 * the owner's LLM bill: `jarvis.askText` and `jarvis.processVoice` are reachable
 * without a session and each call spends real money.
 *
 * `access.test.ts` asserts which procedures are limited. Nothing asserted that
 * the limiter itself works, which is the half that actually protects anything —
 * a limiter that silently stopped counting would pass every test in the suite.
 */

const OPTS: RateLimitOptions = { name: "test", limit: 3, windowMs: 60_000 };
const START = new Date("2026-08-10T12:00:00.000Z");

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(START);
  resetRateLimits();
});

afterEach(() => {
  vi.useRealTimers();
});

/** Advance the clock; the limiter reads `Date.now()` on every call. */
const advance = (ms: number) => vi.setSystemTime(new Date(Date.now() + ms));

describe("consume — the budget", () => {
  it("allows exactly `limit` calls", () => {
    for (let i = 0; i < OPTS.limit; i++) {
      expect(consume(OPTS, "1.2.3.4")).not.toBeNull();
    }
  });

  it("rejects the call after the budget is spent", () => {
    for (let i = 0; i < OPTS.limit; i++) consume(OPTS, "1.2.3.4");
    expect(consume(OPTS, "1.2.3.4")).toBeNull();
  });

  it("keeps rejecting once over budget, rather than letting one through", () => {
    for (let i = 0; i < OPTS.limit + 5; i++) consume(OPTS, "1.2.3.4");
    expect(consume(OPTS, "1.2.3.4")).toBeNull();
  });

  it("counts the remaining allowance down to zero", () => {
    const remaining = [];
    for (let i = 0; i < OPTS.limit; i++) {
      remaining.push(consume(OPTS, "1.2.3.4")?.remaining);
    }
    expect(remaining).toEqual([2, 1, 0]);
  });

  it("rejects everything when the limit is zero", () => {
    // The first call in a window used to skip the budget check entirely, so a
    // limit of 0 returned `remaining: -1` and admitted the call. A control
    // that only denies because no budget happens to be set to zero is not one.
    expect(consume({ ...OPTS, limit: 0 }, "1.2.3.4")).toBeNull();
  });

  it("keeps rejecting a zero limit on later calls too", () => {
    const closed = { ...OPTS, limit: 0 };
    consume(closed, "1.2.3.4");
    expect(consume(closed, "1.2.3.4")).toBeNull();
  });

  it("never reports a negative remaining allowance", () => {
    for (const limit of [0, 1, 3]) {
      resetRateLimits();
      for (let i = 0; i < limit + 3; i++) {
        const result = consume({ ...OPTS, limit }, "1.2.3.4");
        if (result) expect(result.remaining).toBeGreaterThanOrEqual(0);
      }
    }
  });
});

describe("consume — the window", () => {
  it("refuses while the window is still open", () => {
    for (let i = 0; i < OPTS.limit; i++) consume(OPTS, "1.2.3.4");
    advance(OPTS.windowMs - 1);
    expect(consume(OPTS, "1.2.3.4")).toBeNull();
  });

  it("opens a fresh budget once the window has elapsed", () => {
    for (let i = 0; i < OPTS.limit; i++) consume(OPTS, "1.2.3.4");
    advance(OPTS.windowMs);
    expect(consume(OPTS, "1.2.3.4")?.remaining).toBe(OPTS.limit - 1);
  });

  it("does not slide the deadline forward on each call", () => {
    // A sliding window would let a steady caller never reset. The reset time
    // must be fixed when the window opens.
    const first = consume(OPTS, "1.2.3.4")?.resetAt;
    advance(30_000);
    const second = consume(OPTS, "1.2.3.4")?.resetAt;
    expect(second).toBe(first);
  });

  it("reports a reset time one window ahead of the first call", () => {
    expect(consume(OPTS, "1.2.3.4")?.resetAt).toBe(
      START.getTime() + OPTS.windowMs
    );
  });
});

describe("consume — bucket isolation", () => {
  it("gives each caller its own budget", () => {
    for (let i = 0; i < OPTS.limit; i++) consume(OPTS, "1.2.3.4");

    expect(consume(OPTS, "1.2.3.4")).toBeNull();
    expect(consume(OPTS, "5.6.7.8")).not.toBeNull();
  });

  it("gives each route its own budget for the same caller", () => {
    // Exhausting the cheap read budget must not lock a caller out of JARVIS,
    // and vice versa — otherwise one route's traffic silences another.
    for (let i = 0; i < OPTS.limit; i++) consume(OPTS, "1.2.3.4");

    expect(consume(OPTS, "1.2.3.4")).toBeNull();
    expect(consume({ ...OPTS, name: "other" }, "1.2.3.4")).not.toBeNull();
  });

  it("does not let an unidentifiable caller mint a fresh bucket each call", () => {
    // `clientKey` collapses a missing IP onto the single key "unknown". That is
    // the safe direction: callers we cannot tell apart share one budget rather
    // than each getting a full one.
    for (let i = 0; i < OPTS.limit; i++) consume(OPTS, "unknown");
    expect(consume(OPTS, "unknown")).toBeNull();
  });
});

describe("consume — the sweep", () => {
  it("retains live buckets", () => {
    consume(OPTS, "1.1.1.1");
    consume(OPTS, "2.2.2.2");
    expect(rateLimitBucketCount()).toBe(2);
  });

  it("drops expired buckets so the map cannot grow without bound", () => {
    for (let i = 0; i < 50; i++) consume(OPTS, `10.0.0.${i}`);
    expect(rateLimitBucketCount()).toBe(50);

    // Past both the window and the sweep interval, the next call collects.
    advance(6 * 60 * 1000);
    consume(OPTS, "9.9.9.9");

    expect(rateLimitBucketCount()).toBe(1);
  });

  it("does not drop a bucket that is expired but whose caller returns", () => {
    consume(OPTS, "1.2.3.4");
    advance(6 * 60 * 1000);

    // The same caller's own call triggers the sweep; it must still get a
    // working budget rather than be collected mid-call.
    expect(consume(OPTS, "1.2.3.4")?.remaining).toBe(OPTS.limit - 1);
    expect(rateLimitBucketCount()).toBe(1);
  });
});

describe("RATE_LIMITS — the configured budgets", () => {
  it("prices voice below text, since it also costs an upload and a transcription", () => {
    expect(RATE_LIMITS.jarvisVoice.limit).toBeLessThan(
      RATE_LIMITS.jarvisText.limit
    );
  });

  it("keeps the metered budgets far below the read budget", () => {
    // Reads are free to serve; LLM calls are not. If these ever converge, an
    // anonymous visitor can spend the owner's budget at scraping speed.
    const perMinute = (o: RateLimitOptions) => o.limit / (o.windowMs / 60_000);

    expect(perMinute(RATE_LIMITS.jarvisText)).toBeLessThan(
      perMinute(RATE_LIMITS.read) / 10
    );
    expect(perMinute(RATE_LIMITS.jarvisVoice)).toBeLessThan(
      perMinute(RATE_LIMITS.read) / 10
    );
  });

  it("gives every budget a positive limit and window", () => {
    for (const budget of Object.values(RATE_LIMITS)) {
      expect(budget.limit).toBeGreaterThan(0);
      expect(budget.windowMs).toBeGreaterThan(0);
    }
  });

  it("names each budget distinctly, or they would share a bucket", () => {
    const names = Object.values(RATE_LIMITS).map(b => b.name);
    expect(new Set(names).size).toBe(names.length);
  });

  it("actually enforces the JARVIS text budget end to end", () => {
    for (let i = 0; i < RATE_LIMITS.jarvisText.limit; i++) {
      expect(consume(RATE_LIMITS.jarvisText, "1.2.3.4")).not.toBeNull();
    }
    expect(consume(RATE_LIMITS.jarvisText, "1.2.3.4")).toBeNull();
  });
});
