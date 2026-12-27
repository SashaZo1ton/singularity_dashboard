import { asc, desc } from "drizzle-orm";
import { getDb } from "../db";
import { sriSnapshots } from "../../drizzle/schema";
import {
  applyMetricOverlay,
  calculateSRI,
  calculateSRIUncertainty,
  getProvenanceMix,
  SINGULARITY_THRESHOLDS,
  type MetricId,
  type SRIDataPoint,
} from "@shared/sri";
import { loadMetricOverlay } from "./store";

/**
 * Recording the index over time.
 *
 * `HISTORICAL_SRI` in `@shared/sri` is a reconstruction: the index did not
 * exist before this dashboard, so every point before 2026 is an estimate of
 * what today's formula would have produced. That invented prefix is what the
 * projection is fitted to, which has been the weakest part of the model.
 *
 * Every scheduled run now records what the index actually was. Over time the
 * observed series grows and the reconstruction becomes a smaller share of the
 * fit — the model gets more honest on its own, without anybody maintaining it.
 */

/** Compute today's index from live data and store it. Idempotent per day. */
export async function recordSRISnapshot(now: Date = new Date()): Promise<{
  recorded: boolean;
  sri: number;
  uncertainty: number;
  dataQuality: number;
  automatedMetrics: number;
  /** Why the write failed; null when it succeeded or there is no database. */
  error: string | null;
}> {
  const overlay = await loadMetricOverlay();

  // Confidence for an automated metric decays from its last successful fetch,
  // not from the compiled-in `verifiedAt` — otherwise a live source would
  // inherit the fallback's staleness and never look fresher than the number it
  // replaced.
  const automated: ReadonlyMap<MetricId, string> = new Map(
    Array.from(overlay, ([id, entry]) => [
      id,
      entry.fetchedAt.toISOString().slice(0, 10),
    ])
  );

  const thresholds = applyMetricOverlay(
    new Map(Array.from(overlay, ([id, entry]) => [id, entry.value])),
    SINGULARITY_THRESHOLDS
  );

  const sri = calculateSRI(thresholds);
  const uncertainty = calculateSRIUncertainty(thresholds, automated, now);
  const { measuredWeightShare } = getProvenanceMix(thresholds, automated);

  const result = {
    recorded: false,
    sri,
    uncertainty,
    dataQuality: measuredWeightShare,
    automatedMetrics: automated.size,
    error: null,
  };

  const db = await getDb();
  if (!db) return result;

  try {
    // One row per day. Re-running overwrites, so a manual refresh does not
    // create a second point for the same date and skew the fit.
    await db
      .insert(sriSnapshots)
      .values({
        observedOn: now.toISOString().slice(0, 10),
        sri,
        uncertainty,
        dataQuality: measuredWeightShare,
        automatedMetrics: automated.size,
      })
      .onDuplicateKeyUpdate({
        set: {
          sri,
          uncertainty,
          dataQuality: measuredWeightShare,
          automatedMetrics: automated.size,
          recordedAt: now,
        },
      });

    return { ...result, recorded: true };
  } catch (error) {
    console.error("[SRI] Failed to record snapshot:", error);
    return {
      ...result,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

/**
 * Observed index history, oldest first.
 *
 * Returned in the same shape as the compiled-in reconstruction so callers can
 * concatenate the two: reconstruction first, observations after.
 */
export async function getObservedHistory(
  limit = 3650
): Promise<SRIDataPoint[]> {
  const db = await getDb();
  if (!db) return [];

  try {
    const rows = await db
      .select({ date: sriSnapshots.observedOn, sri: sriSnapshots.sri })
      .from(sriSnapshots)
      .orderBy(asc(sriSnapshots.observedOn))
      .limit(limit);

    return rows.map(r => ({ date: r.date, sri: r.sri }));
  } catch (error) {
    console.error("[SRI] Failed to read history:", error);
    return [];
  }
}

/** The most recent snapshot, for showing how the index moved since yesterday. */
export async function getLatestSnapshot() {
  const db = await getDb();
  if (!db) return null;

  try {
    const rows = await db
      .select()
      .from(sriSnapshots)
      .orderBy(desc(sriSnapshots.observedOn))
      .limit(1);
    return rows[0] ?? null;
  } catch (error) {
    console.error("[SRI] Failed to read latest snapshot:", error);
    return null;
  }
}
