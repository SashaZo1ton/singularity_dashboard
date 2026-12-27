import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { BILLING_INTERVALS, TRIAL_DAYS } from "@shared/billing";
import type { Subscription, User } from "../../drizzle/schema";
import { ENV } from "../_core/env";
import type { TrpcContext } from "../_core/context";
import { grantsAccess } from "../billing/access";
import {
  createCheckout,
  createPortalUrl,
  isBillingConfigured,
  isTestMode,
  updateCancellation,
} from "../billing/polar";
import { getUserSubscriptions, setCancelAtPeriodEnd } from "../billing/store";
import {
  billingProcedure,
  publicReadProcedure,
  router,
  signedInReadProcedure,
} from "../procedures";

/**
 * On the live site, test mode is for the owner only. Test cards are public
 * knowledge, so otherwise anyone could "buy" a subscription for free.
 */
function canBuy(user: User | null): boolean {
  if (!isBillingConfigured) return false;
  return !(isTestMode && ENV.isProduction) || user?.role === "admin";
}

function pricingUrl(req: TrpcContext["req"]): string {
  const origin =
    ENV.publicSiteUrl || `${req.protocol}://${req.headers.host ?? "localhost"}`;
  return `${origin.replace(/\/+$/, "")}/pricing`;
}

/** The subscription the customer means: one that works, else the latest. */
function pickCurrent(subs: Subscription[], now: Date): Subscription | null {
  return subs.find(s => grantsAccess(s, now)) ?? subs[0] ?? null;
}

/**
 * Free days this customer still gets. A checkout that never went through does
 * not use the trial up. The provider also checks by email and card, which
 * catches a second account.
 */
function trialDaysFor(subs: Subscription[]): number {
  return subs.every(s => s.status === "pending") ? TRIAL_DAYS : 0;
}

/**
 * The subscription to cancel or resume. A failed renewal counts: the provider
 * keeps retrying the card, and the customer must be able to stop that.
 */
async function requireManageable(userId: number): Promise<Subscription> {
  const now = new Date();
  const current = pickCurrent(await getUserSubscriptions(userId), now);
  if (
    !current ||
    !(grantsAccess(current, now) || current.status === "past_due")
  ) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "There is no active subscription.",
    });
  }
  return current;
}

/** Report provider failures as such, without leaking its response. */
async function callProvider<T>(call: () => Promise<T>): Promise<T> {
  try {
    return await call();
  } catch (error) {
    console.error("[Billing] Provider request failed:", error);
    throw new TRPCError({
      code: "BAD_GATEWAY",
      message: "The payment service did not respond. Please try again.",
    });
  }
}

export const billingRouter = router({
  /** What this visitor can buy, and whether purchases are only a test. */
  availability: publicReadProcedure.query(async ({ ctx }) => ({
    canBuy: canBuy(ctx.user),
    isTestMode,
    trialDays: trialDaysFor(
      ctx.user ? await getUserSubscriptions(ctx.user.id) : []
    ),
  })),

  /** The caller's own subscription, or null. */
  subscription: signedInReadProcedure.query(async ({ ctx }) => {
    const now = new Date();
    const current = pickCurrent(await getUserSubscriptions(ctx.user.id), now);
    if (!current) return null;
    return {
      interval: current.interval,
      status: current.status,
      currentPeriodEnd: current.currentPeriodEnd,
      cancelAtPeriodEnd: current.cancelAtPeriodEnd,
      hasAccess: grantsAccess(current, now),
    };
  }),

  checkout: billingProcedure
    .input(z.object({ interval: z.enum(BILLING_INTERVALS) }))
    .mutation(async ({ ctx, input }) => {
      if (!canBuy(ctx.user)) {
        throw new TRPCError({
          code: "PRECONDITION_FAILED",
          message: "Subscriptions are not on sale yet.",
        });
      }
      const subs = await getUserSubscriptions(ctx.user.id);
      const now = new Date();
      // A failed renewal is still being retried; buying again would bill twice.
      if (subs.some(s => grantsAccess(s, now) || s.status === "past_due")) {
        throw new TRPCError({
          code: "CONFLICT",
          message: "You already have a subscription.",
        });
      }
      const url = await callProvider(() =>
        createCheckout({
          userId: ctx.user.id,
          email: ctx.user.email,
          interval: input.interval,
          returnUrl: pricingUrl(ctx.req),
          trialDays: trialDaysFor(subs),
        })
      );
      return { url };
    }),

  /** Stop renewal. Access stays until the end of the paid period. */
  cancel: billingProcedure.mutation(async ({ ctx }) => {
    const current = await requireManageable(ctx.user.id);
    if (!current.cancelAtPeriodEnd) {
      await callProvider(() =>
        updateCancellation(current.providerSubscriptionId, true)
      );
      await setCancelAtPeriodEnd(current.id, true);
    }
    return { accessUntil: current.currentPeriodEnd };
  }),

  /** Undo a cancellation while the paid period is still running. */
  resume: billingProcedure.mutation(async ({ ctx }) => {
    const current = await requireManageable(ctx.user.id);
    if (current.cancelAtPeriodEnd) {
      await callProvider(() =>
        updateCancellation(current.providerSubscriptionId, false)
      );
      await setCancelAtPeriodEnd(current.id, false);
    }
    return { renewsAt: current.currentPeriodEnd };
  }),

  /** Provider-hosted page for receipts and changing the card. */
  portal: billingProcedure.mutation(async ({ ctx }) => {
    if ((await getUserSubscriptions(ctx.user.id)).length === 0) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "There is no subscription to manage.",
      });
    }
    const url = await callProvider(() =>
      createPortalUrl(ctx.user.id, pricingUrl(ctx.req))
    );
    return { url };
  }),
});
