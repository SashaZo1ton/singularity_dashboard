import { desc, eq } from "drizzle-orm";
import { getDb } from "../db";
import {
  metricReadings,
  metricValues,
  type InsertMetricReading,
} from "../../drizzle/schema";
import { getMetricSource } from "@shared/metricSources";
import { SINGULARITY_THRESHOLDS, type MetricId } from "@shared/sri";

/**
 * Persistence for automatically ingested metric values.
 *
 * Every function degrades to a no-op or an empty result when the database is
 * unavailable, matching the rest of the data layer: the dashboard must still
 * render from its compiled-in values.
 */

export interface StoredMetric {
  metricId: MetricId;
  value: number;
  source: string;
  sourceUrl: string;
  fetchedAt: Date;
}

const VERIFIED_AT = new Map(
  SINGULARITY_THRESHOLDS.flatMap(d => d.metrics.map(m => [m.id, m.verifiedAt]))
);

/**
 * Whether a stored value may still override the compiled-in one.
 *
 * Rows outlive the source that wrote them, so two cases must not count: the
 * source has since been switched off, or a person has verified a newer value
 * while the source was failing.
 */
export function isUsableReading(
  metricId: MetricId,
  fetchedAt: Date,
  sourceVerified: boolean = getMetricSource(metricId)?.verified ?? false
): boolean {
  if (!sourceVerified) return false;
  const verifiedAt = VERIFIED_AT.get(metricId);
  return (
    verifiedAt !== undefined &&
    fetchedAt.toISOString().slice(0, 10) >= verifiedAt
  );
}

/** Current automated values, keyed by metric id. */
export async function loadMetricOverlay(): Promise<
  Map<MetricId, StoredMetric>
> {
  const overlay = new Map<MetricId, StoredMetric>();

  const db = await getDb();
  if (!db) return overlay;

  try {
    const rows = await db.select().from(metricValues);
    for (const row of rows) {
      if (!isUsableReading(row.metricId as MetricId, row.fetchedAt)) continue;
      overlay.set(row.metricId as MetricId, {
        metricId: row.metricId as MetricId,
        value: row.value,
        source: row.source,
        sourceUrl: row.sourceUrl,
        fetchedAt: row.fetchedAt,
      });
    }
  } catch (error) {
    console.error("[Metrics] Failed to load overlay:", error);
  }

  return overlay;
}

/** Insert or update the current value for a metric. */
export async function saveMetricValue(entry: StoredMetric): Promise<boolean> {
  const db = await getDb();
  if (!db) return false;

  try {
    await db
      .insert(metricValues)
      .values({
        metricId: entry.metricId,
        value: entry.value,
        source: entry.source,
        sourceUrl: entry.sourceUrl,
        fetchedAt: entry.fetchedAt,
      })
      .onDuplicateKeyUpdate({
        set: {
          value: entry.value,
          source: entry.source,
          sourceUrl: entry.sourceUrl,
          fetchedAt: entry.fetchedAt,
        },
      });
    return true;
  } catch (error) {
    console.error(`[Metrics] Failed to save ${entry.metricId}:`, error);
    return false;
  }
}

/**
 * Record an ingestion attempt. Rejections matter most — a source that starts
 * failing validation is how a quietly redesigned page announces itself.
 */
export async function recordReading(
  reading: InsertMetricReading
): Promise<void> {
  const db = await getDb();
  if (!db) return;

  try {
    await db.insert(metricReadings).values(reading);
  } catch (error) {
    console.error("[Metrics] Failed to record reading:", error);
  }
}

/** Recent attempts for one metric, newest first. */
export async function getRecentReadings(metricId: MetricId, limit = 20) {
  const db = await getDb();
  if (!db) return [];

  try {
    return await db
      .select()
      .from(metricReadings)
      .where(eq(metricReadings.metricId, metricId))
      .orderBy(desc(metricReadings.attemptedAt))
      .limit(limit);
  } catch (error) {
    console.error("[Metrics] Failed to read history:", error);
    return [];
  }
}
