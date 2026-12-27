import { and, desc, eq } from "drizzle-orm";
import {
  paymentEvents,
  subscriptions,
  users,
  type Subscription,
} from "../../drizzle/schema";
import { getDb } from "../db";
import { PROVIDER } from "./polar";
import type { EventOutcome, SubscriptionEvent } from "./types";

/** The user's subscriptions with the active provider, newest period first. */
export async function getUserSubscriptions(
  userId: number
): Promise<Subscription[]> {
  const db = await getDb();
  if (!db) return [];

  return db
    .select()
    .from(subscriptions)
    .where(
      and(
        eq(subscriptions.userId, userId),
        eq(subscriptions.provider, PROVIDER)
      )
    )
    .orderBy(desc(subscriptions.currentPeriodEnd));
}

/**
 * Record a provider event and apply it, exactly once.
 *
 * Both writes share a transaction: if applying fails, the event is not marked
 * as seen, and the provider's retry gets a real second chance.
 */
export async function applySubscriptionEvent(
  event: SubscriptionEvent
): Promise<EventOutcome> {
  const db = await getDb();
  // Throwing makes the provider retry; swallowing would lose a payment.
  if (!db) throw new Error("Database not available");

  return db.transaction(async tx => {
    // Locking the user row serialises concurrent deliveries for one customer,
    // so the staleness check below cannot race.
    const [user] =
      event.userId === null
        ? []
        : await tx
            .select({ id: users.id })
            .from(users)
            .where(eq(users.id, event.userId))
            .for("update");

    const identity = and(
      eq(subscriptions.provider, event.provider),
      eq(subscriptions.providerSubscriptionId, event.providerSubscriptionId)
    );
    const [existing] = await tx.select().from(subscriptions).where(identity);
    // A product retired from sale still has customers renewing it.
    const interval = event.interval ?? existing?.interval;

    let outcome: Exclude<EventOutcome, "duplicate">;
    if (!user) outcome = "unknown_user";
    else if (!interval) outcome = "unknown_product";
    else if (existing && event.occurredAt < existing.lastEventAt)
      outcome = "stale";
    else outcome = "applied";

    const [inserted] = await tx.insert(paymentEvents).ignore().values({
      provider: event.provider,
      eventId: event.eventId,
      type: event.type,
      providerSubscriptionId: event.providerSubscriptionId,
      outcome,
      occurredAt: event.occurredAt,
    });
    if (inserted.affectedRows === 0) return "duplicate";
    if (outcome !== "applied" || !user || !interval) return outcome;

    const state = {
      interval,
      status: event.status,
      currentPeriodEnd: event.currentPeriodEnd,
      cancelAtPeriodEnd: event.cancelAtPeriodEnd,
      lastEventAt: event.occurredAt,
    };
    await tx
      .insert(subscriptions)
      .values({
        ...state,
        userId: user.id,
        provider: event.provider,
        providerSubscriptionId: event.providerSubscriptionId,
      })
      .onDuplicateKeyUpdate({ set: state });

    return outcome;
  });
}

/** Mirror a cancellation the provider has confirmed, ahead of its webhook. */
export async function setCancelAtPeriodEnd(
  id: number,
  cancelAtPeriodEnd: boolean
): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db
    .update(subscriptions)
    .set({ cancelAtPeriodEnd })
    .where(eq(subscriptions.id, id));
}
