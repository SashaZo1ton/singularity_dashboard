import { eq } from "drizzle-orm";
import { alertSettings } from "../drizzle/schema";
import { getDb } from "./db";

/**
 * Pipeline limits that must survive a restart.
 *
 * Autoscale hosting starts a fresh process for the first visitor after a quiet
 * spell and may run several at once, so counters in memory would reset many
 * times a day. They live in `alert_settings`, the project's key-value table.
 */
const COLLECTION_KEY = "pipeline.collectionStartedAt";
const AI_CALLS_KEY = "pipeline.newsAiCalls";

/**
 * LLM calls per UTC day for scoring news; one call covers five articles.
 * Sized to stay inside the host's free monthly AI allowance of $1, which the
 * assistant's answers draw on too.
 */
export const NEWS_AI_CALLS_PER_DAY = 3;

/** Read and replace one value while holding its row, so claims cannot race. */
async function updateLocked<T>(
  key: string,
  initial: T,
  next: (current: T) => T | null
): Promise<boolean> {
  const db = await getDb();
  if (!db) return false;

  await db
    .insert(alertSettings)
    .values({ key, value: initial, description: "Maintained by the server" })
    .onDuplicateKeyUpdate({ set: { key } });

  return db.transaction(async tx => {
    const [row] = await tx
      .select({ value: alertSettings.value })
      .from(alertSettings)
      .where(eq(alertSettings.key, key))
      .for("update");
    const value = next((row?.value ?? initial) as T);
    if (value === null) return false;
    await tx
      .update(alertSettings)
      .set({ value })
      .where(eq(alertSettings.key, key));
    return true;
  });
}

/** True when no collection has started within `windowMs`; records this one. */
export function claimCollection(
  windowMs: number,
  now: Date = new Date()
): Promise<boolean> {
  return updateLocked(COLLECTION_KEY, { at: 0 }, current =>
    now.getTime() - current.at < windowMs ? null : { at: now.getTime() }
  );
}

/** Lets a retry through after a failed collection. */
export async function releaseCollection(): Promise<void> {
  await updateLocked(COLLECTION_KEY, { at: 0 }, () => ({ at: 0 }));
}

/** Takes one LLM call from today's allowance; false when it is used up. */
export function claimNewsAiCall(now: Date = new Date()): Promise<boolean> {
  const day = now.toISOString().slice(0, 10);
  return updateLocked(AI_CALLS_KEY, { day, calls: 0 }, current => {
    const calls = current.day === day ? current.calls : 0;
    return calls >= NEWS_AI_CALLS_PER_DAY ? null : { day, calls: calls + 1 };
  });
}
