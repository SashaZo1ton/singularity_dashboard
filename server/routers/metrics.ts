import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { adminProcedure, publicReadProcedure, router } from "../procedures";
import { ingestAllMetrics } from "../metrics/ingest";
import {
  getRecentReadings,
  loadMetricOverlay,
  recordReading,
  saveMetricValue,
} from "../metrics/store";
import {
  getObservedHistory,
  getLatestSnapshot,
  recordSRISnapshot,
} from "../metrics/snapshots";
import { METRIC_SOURCES, MANUAL_ONLY } from "@shared/metricSources";
import { validateManualMetric } from "../metrics/manual";
import { SINGULARITY_THRESHOLDS, type MetricId } from "@shared/sri";

const metricIds = SINGULARITY_THRESHOLDS.flatMap(d =>
  d.metrics.map(m => m.id)
) as [MetricId, ...MetricId[]];

export const metricsRouter = router({
  /**
   * Current automated values plus provenance, so the UI can show where each
   * number came from and how old it is. Public: this is the transparency the
   * dashboard's credibility rests on.
   */
  current: publicReadProcedure.query(async () => {
    const overlay = await loadMetricOverlay();

    return {
      values: Array.from(overlay.values()).map(v => ({
        metricId: v.metricId,
        value: v.value,
        source: v.source,
        sourceUrl: v.sourceUrl,
        fetchedAt: v.fetchedAt,
      })),
      /** Sources configured but not yet confirmed against the live endpoint. */
      unverifiedSources: METRIC_SOURCES.filter(s => !s.verified).map(
        s => s.metricId
      ),
      /** Metrics with no machine-readable publisher, with the reason. */
      manualOnly: Object.entries(MANUAL_ONLY).map(([metricId, reason]) => ({
        metricId,
        reason,
      })),
    };
  }),

  /**
   * Index values actually observed by this deployment, oldest first.
   *
   * The client concatenates these after the compiled-in reconstruction, so the
   * chart and the fit shift from invented to observed data as they accumulate.
   */
  history: publicReadProcedure
    .input(z.object({ limit: z.number().int().min(1).max(3650).default(3650) }))
    .query(({ input }) => getObservedHistory(input.limit)),

  /** Most recent recorded snapshot, or null before the first run. */
  latest: publicReadProcedure.query(() => getLatestSnapshot()),

  /** Ingestion history for one metric — rejections included, deliberately. */
  readings: publicReadProcedure
    .input(
      z.object({
        metricId: z.enum(metricIds),
        limit: z.number().int().min(1).max(100).default(20),
      })
    )
    .query(({ input }) => getRecentReadings(input.metricId, input.limit)),

  /** Run ingestion now. Owner-only: writes values from verified sources. */
  refresh: adminProcedure.mutation(async () => {
    try {
      const report = await ingestAllMetrics();
      return { success: true, ...report };
    } catch (error) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message:
          error instanceof Error ? error.message : "Metric ingestion failed",
        cause: error,
      });
    }
  }),

  /** Store a human-reviewed metric with a traceable HTTPS primary source. */
  manualUpdate: adminProcedure
    .input(
      z.object({
        metricId: z.enum(metricIds),
        value: z.number().finite(),
        source: z.string().trim().min(2).max(128),
        sourceUrl: z.string().url().max(1024),
      })
    )
    .mutation(async ({ input }) => {
      const validation = validateManualMetric(input);
      if (!validation.ok) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: validation.reason,
        });
      }
      const fetchedAt = new Date();
      const source = `Manual review · ${validation.source}`;
      const saved = await saveMetricValue({
        metricId: input.metricId,
        value: input.value,
        source,
        sourceUrl: validation.sourceUrl,
        fetchedAt,
      });
      if (!saved) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Metric value could not be saved",
        });
      }
      await recordReading({
        metricId: input.metricId,
        rawValue: input.value,
        value: input.value,
        accepted: true,
        reason: "Owner manual verification",
        source,
        attemptedAt: fetchedAt,
      });
      const snapshot = await recordSRISnapshot(fetchedAt);
      return { success: true, value: input.value, snapshot };
    }),
});
