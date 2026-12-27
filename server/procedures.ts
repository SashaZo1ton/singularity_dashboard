/**
 * Procedure kinds for this application.
 *
 * `_core/trpc.ts` supplies the raw building blocks (public / protected /
 * admin). This module layers the project's actual access policy on top so that
 * every route in `server/routers/` declares its intent at the call site:
 *
 *   publicReadProcedure  — anonymous, read-only, rate limited
 *   metered*Procedure    — anonymous but costs the owner money per call;
 *                          the budget is larger on the paid plan
 *   signedInReadProcedure — the caller's own data
 *   billingProcedure     — signed in, calls the payment provider
 *   adminProcedure       — mutates the pipeline, sends notifications,
 *                          deletes data or changes settings
 *
 * The dashboard is a public site, so reads stay open. Everything that spends
 * money, writes to the database or reaches the owner requires the admin role,
 * which is granted on login to OWNER_OPEN_ID (see `db.upsertUser`).
 */
import {
  adminProcedure,
  protectedProcedure,
  publicProcedure,
} from "./_core/trpc";
import { jarvisRateLimit, rateLimit, RATE_LIMITS } from "./rateLimit";

/** Authenticated user writes such as private bookmarks. */
export const userWriteProcedure = protectedProcedure.use(
  rateLimit({ name: "userWrite", limit: 60, windowMs: 60 * 1000 })
);

/** Anonymous read access. Rate limited only to blunt scraping. */
export const publicReadProcedure = publicProcedure.use(
  rateLimit(RATE_LIMITS.read)
);

/**
 * JARVIS text questions. Public on purpose — the assistant is the headline
 * feature — but each call is an LLM invocation billed to the project owner,
 * so the budget is deliberately tight.
 */
export const meteredTextProcedure = publicProcedure.use(
  jarvisRateLimit("text")
);

/**
 * JARVIS voice. Costs an upload, a Whisper transcription and an LLM call, and
 * accepts caller-supplied binary, so it gets the strictest budget.
 */
export const meteredVoiceProcedure = publicProcedure.use(
  jarvisRateLimit("voice")
);

/** Reads of the caller's own data. Requires a session. */
export const signedInReadProcedure = protectedProcedure.use(
  rateLimit(RATE_LIMITS.read)
);

/** Purchase and cancellation. Each call reaches the payment provider. */
export const billingProcedure = protectedProcedure.use(
  rateLimit(RATE_LIMITS.billing)
);

/**
 * Live voice. Owner only until the paid allowance is decided: it bills per
 * character, and the counters above reset whenever the server restarts.
 */
export const speechProcedure = adminProcedure.use(
  rateLimit(RATE_LIMITS.speech)
);

export { adminProcedure };
export { router } from "./_core/trpc";
