import { createPolar, webhooks, type models } from "@polar-sh/sdk/2026-10";
import type { BillingInterval } from "@shared/billing";
import { ENV } from "../_core/env";
import type { SubscriptionEvent } from "./types";

/**
 * Polar adapter: the only module that knows which payment provider is used.
 *
 * Polar is the merchant of record. It sells the subscription in its own name,
 * collects sales tax and pays the owner out, which is what makes selling
 * without a registered company possible.
 */

/** Stored with every row, so test and live purchases never mix. */
export const PROVIDER =
  ENV.polarServer === "production" ? "polar" : "polar_sandbox";

export const isTestMode = ENV.polarServer !== "production";

const PRODUCTS: Record<BillingInterval, string> = {
  month: ENV.polarProductMonthly,
  year: ENV.polarProductYearly,
};

export const isBillingConfigured = Boolean(
  ENV.polarAccessToken &&
    ENV.polarWebhookSecret &&
    PRODUCTS.month &&
    PRODUCTS.year
);

const api = () =>
  createPolar({
    accessToken: ENV.polarAccessToken,
    environment: ENV.polarServer,
    timeout: 15,
  });

/** Create a hosted checkout page and return its URL. */
export async function createCheckout(options: {
  userId: number;
  email: string | null;
  interval: BillingInterval;
  returnUrl: string;
  /** 0 charges immediately. */
  trialDays: number;
}): Promise<string> {
  const checkout = await api().checkouts.create({
    products: [PRODUCTS[options.interval]],
    // Comes back on every subscription event; this is how a payment finds its
    // user. Set here, on the server, so a buyer cannot name someone else.
    external_customer_id: String(options.userId),
    customer_email: options.email,
    success_url: `${options.returnUrl}?checkout=success`,
    return_url: options.returnUrl,
    ...(options.trialDays > 0
      ? { trial_interval: "day", trial_interval_count: options.trialDays }
      : { allow_trial: false }),
  });
  return checkout.url;
}

/** Schedule cancellation at the end of the paid period, or undo it. */
export async function updateCancellation(
  providerSubscriptionId: string,
  cancelAtPeriodEnd: boolean
): Promise<void> {
  await api().subscriptions.update(providerSubscriptionId, {
    cancel_at_period_end: cancelAtPeriodEnd,
  });
}

/** Polar-hosted page for invoices and changing the card. */
export async function createPortalUrl(
  userId: number,
  returnUrl: string
): Promise<string> {
  const session = await api().customerSessions.create({
    external_customer_id: String(userId),
    return_url: returnUrl,
  });
  return session.customer_portal_url;
}

export const WebhookSignatureError = webhooks.PolarWebhookVerificationError;

/**
 * Verify a webhook and translate it. Returns null for authentic events that
 * say nothing about a subscription. Throws WebhookSignatureError on forgery.
 */
export async function parseWebhook(
  rawBody: Buffer,
  headers: Record<string, string>
): Promise<SubscriptionEvent | null> {
  let event: webhooks.WebhookPayload;
  try {
    event = await webhooks.validateEvent(
      rawBody,
      headers,
      ENV.polarWebhookSecret
    );
  } catch (error) {
    // Signed by Polar, but newer than this SDK. Nothing to do with it.
    if (error instanceof webhooks.PolarWebhookUnknownTypeError) return null;
    throw error;
  }

  switch (event.type) {
    case "subscription.created":
    case "subscription.updated":
    case "subscription.active":
    case "subscription.cycled":
    case "subscription.canceled":
    case "subscription.uncanceled":
    case "subscription.past_due":
    case "subscription.paused":
    case "subscription.resumed":
    case "subscription.revoked":
      return toSubscriptionEvent(
        headers["webhook-id"],
        event.type,
        event.timestamp,
        event.data
      );
    default:
      return null;
  }
}

function toSubscriptionEvent(
  eventId: string,
  type: string,
  timestamp: string,
  data: models.Subscription
): SubscriptionEvent {
  const externalId = data.customer.external_id ?? "";
  const interval =
    data.product_id === PRODUCTS.month
      ? "month"
      : data.product_id === PRODUCTS.year
        ? "year"
        : null;

  return {
    provider: PROVIDER,
    eventId,
    type,
    occurredAt: new Date(timestamp),
    providerSubscriptionId: data.id,
    userId: /^\d+$/.test(externalId) ? Number(externalId) : null,
    interval,
    status: data.ended_at ? "ended" : (STATUS[data.status] ?? "ended"),
    currentPeriodEnd: new Date(data.current_period_end),
    cancelAtPeriodEnd: data.cancel_at_period_end,
  };
}

// Polar adds statuses without a new API version, hence the fallback at the call
// site: an unknown one must not grant access, nor fail and block the queue.
const STATUS: Record<models.SubscriptionStatus, SubscriptionEvent["status"]> = {
  incomplete: "pending",
  trialing: "active",
  active: "active",
  past_due: "past_due",
  unpaid: "past_due",
  paused: "ended",
  canceled: "ended",
  incomplete_expired: "ended",
  trial_ended: "ended",
};
