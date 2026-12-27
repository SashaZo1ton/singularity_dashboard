import { TRPCError } from "@trpc/server";
import type { Request } from "express";
import { ASSISTANT_NAME } from "@shared/assistant";
import { JARVIS_LIMITS, type JarvisRequestKind } from "@shared/plans";
import { t } from "./_core/trpc";
import { resolvePlan } from "./plan";

/**
 * Fixed-window rate limiting for tRPC procedures.
 *
 * Scope and limitations, stated plainly:
 * - Counters live in this process's memory. With a single server instance
 *   (how this app is deployed) that is exact; behind N replicas each replica
 *   enforces the limit independently, so the effective ceiling is N x limit.
 *   Moving to Redis is the upgrade path if the app is ever scaled out.
 * - The client key is the caller's IP. `app.set("trust proxy", ...)` must be
 *   configured for `req.ip` to reflect the real client behind a proxy,
 *   otherwise every request collapses onto the proxy's address.
 *
 * This exists because the expensive procedures (LLM calls, RSS crawls, audio
 * uploads) are reachable without authentication or cost the owner real money
 * per invocation.
 */

type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();

/** Drop expired buckets so the map cannot grow without bound. */
let lastSweep = Date.now();
const SWEEP_INTERVAL_MS = 5 * 60 * 1000;

function sweep(now: number) {
  if (now - lastSweep < SWEEP_INTERVAL_MS) return;
  lastSweep = now;
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
}

function clientKey(req: Request | undefined): string {
  if (!req) return "unknown";
  // `req.ip` honours the trust-proxy setting; fall back to the socket address.
  return req.ip || req.socket?.remoteAddress || "unknown";
}

export interface RateLimitOptions {
  /** Identifier for the limited operation; keeps buckets separate per route. */
  name: string;
  /** Maximum number of calls allowed inside the window. */
  limit: number;
  /** Window length in milliseconds. */
  windowMs: number;
}

/**
 * Consume one token for `key`. Returns the remaining allowance, or `null` when
 * the caller is over budget.
 */
export function consume(
  options: RateLimitOptions,
  key: string
): { remaining: number; resetAt: number } | null {
  const now = Date.now();
  sweep(now);

  const bucketKey = `${options.name}:${key}`;
  const existing = buckets.get(bucketKey);

  if (!existing || existing.resetAt <= now) {
    // The budget is checked before the bucket is opened, not only on
    // subsequent calls. The first call in a window used to be admitted
    // unconditionally, so a limit of 0 — "this route is closed" — returned a
    // remaining allowance of -1 and let the call through. No configured budget
    // is 0 today, which is the only reason that was never reachable; a control
    // that depends on its configuration never being set to "deny" is not one.
    if (options.limit < 1) return null;

    const bucket = { count: 1, resetAt: now + options.windowMs };
    buckets.set(bucketKey, bucket);
    return { remaining: options.limit - 1, resetAt: bucket.resetAt };
  }

  if (existing.count >= options.limit) return null;

  existing.count += 1;
  return {
    remaining: options.limit - existing.count,
    resetAt: existing.resetAt,
  };
}

/** Test seam: clears all counters. */
export function resetRateLimits() {
  buckets.clear();
  lastSweep = Date.now();
}

/**
 * Test seam: how many buckets are currently held.
 *
 * Exposed so the sweep can be asserted. The sweep is the only thing stopping
 * one bucket per distinct IP from accumulating for the life of the process, so
 * "it still works" needs to be checkable rather than assumed.
 */
export function rateLimitBucketCount(): number {
  return buckets.size;
}

/**
 * tRPC middleware factory. Attach with `.use(rateLimit({ ... }))`.
 */
export function rateLimit(options: RateLimitOptions) {
  return t.middleware(async ({ ctx, next }) => {
    const result = consume(options, clientKey(ctx.req));

    if (!result) {
      throw new TRPCError({
        code: "TOO_MANY_REQUESTS",
        message: `Rate limit exceeded for "${options.name}". Try again later.`,
      });
    }

    return next();
  });
}

/**
 * JARVIS budget, chosen by the caller's plan. Attach with `.use(...)`.
 *
 * Accounts are counted by user id, so people sharing a network do not use up
 * each other's allowance. Anonymous callers can only be told apart by IP.
 *
 * The plan is part of the bucket name: upgrading must start a paid window
 * rather than continue the day-long free one.
 */
export function jarvisRateLimit(kind: JarvisRequestKind) {
  return t.middleware(async ({ ctx, next }) => {
    const plan = await resolvePlan(ctx.user);
    const { limit, windowMs, per } = JARVIS_LIMITS[plan][kind];
    const key = ctx.user ? `user:${ctx.user.id}` : `ip:${clientKey(ctx.req)}`;

    const result = consume(
      { name: `jarvis.${kind}.${plan}`, limit, windowMs },
      key
    );

    if (!result) {
      throw new TRPCError({
        code: "TOO_MANY_REQUESTS",
        message: `${ASSISTANT_NAME} limit for the ${plan} plan reached: ${limit} ${kind} questions per ${per}. Try again later.`,
      });
    }

    return next();
  });
}

/** Shared budgets. JARVIS budgets depend on the plan; see `shared/plans.ts`. */
export const RATE_LIMITS = {
  /** Checkout, cancel, portal: a person clicks these a few times at most. */
  billing: { name: "billing", limit: 20, windowMs: 10 * 60 * 1000 },
  /** Live voice: an answer is read in a few requests, each billed. */
  speech: { name: "speech", limit: 120, windowMs: 10 * 60 * 1000 },
  /** Read endpoints: generous, but enough to blunt scraping. */
  read: { name: "read", limit: 300, windowMs: 60 * 1000 },
} as const satisfies Record<string, RateLimitOptions>;
