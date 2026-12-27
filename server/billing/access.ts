import type { Subscription } from "../../drizzle/schema";
import { getUserSubscriptions } from "./store";

/**
 * Leeway for a subscription that is set to renew. The provider reports the new
 * period shortly after the old one ends; without this, every paying customer
 * would lose access for the minutes in between. A cancelled subscription gets
 * none, because no renewal is coming.
 */
const RENEWAL_LEEWAY_MS = 24 * 60 * 60 * 1000;

type AccessFields = Pick<
  Subscription,
  "status" | "currentPeriodEnd" | "cancelAtPeriodEnd"
>;

/** Whether this subscription entitles its owner to paid features at `now`. */
export function grantsAccess(sub: AccessFields, now: Date): boolean {
  if (sub.status !== "active") return false;
  const leeway = sub.cancelAtPeriodEnd ? 0 : RENEWAL_LEEWAY_MS;
  return now.getTime() < sub.currentPeriodEnd.getTime() + leeway;
}

/**
 * Whether the user has paid access right now.
 *
 * Never throws: this runs on every session check, and a billing outage should
 * drop someone to the free tier, not break the dashboard for them.
 */
export async function hasPaidAccess(
  userId: number,
  now: Date = new Date()
): Promise<boolean> {
  try {
    const subs = await getUserSubscriptions(userId);
    return subs.some(sub => grantsAccess(sub, now));
  } catch (error) {
    console.error("[Billing] Failed to check access:", error);
    return false;
  }
}
