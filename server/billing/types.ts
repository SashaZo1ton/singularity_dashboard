import type { Subscription } from "../../drizzle/schema";

/** A subscription change reported by the payment provider, in our own terms. */
export interface SubscriptionEvent {
  provider: string;
  /** Delivery id. Identical when the provider retries the same event. */
  eventId: string;
  type: string;
  occurredAt: Date;
  providerSubscriptionId: string;
  /** Our user id, attached to the customer when checkout was created. */
  userId: number | null;
  /** Null when the product is not one this app sells. */
  interval: Subscription["interval"] | null;
  status: Subscription["status"];
  currentPeriodEnd: Date;
  cancelAtPeriodEnd: boolean;
}

export type EventOutcome =
  | "applied"
  | "stale"
  | "unknown_user"
  | "unknown_product"
  | "duplicate";
