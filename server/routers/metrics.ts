import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { adminProcedure, publicReadProcedure, router } from "../procedures";
import { ingestAllMetrics } from "../metrics/ingest";
import {
  clearMetricValue,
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
        /**
         * Whether a machine or the owner put this number here. Public,
         * because a hand-entered figure claiming to be measured is exactly
         * the thing this dashboard's credibility rests on not doing.
         */
        entryKind: v.entryKind ?? ("automated" as const),
        note: v.note ?? null,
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

  /**
   * Set a metric by hand.
   *
   * The way to move a metric that has no automated source without editing
   * `shared/sri.ts` and redeploying.
   *
   * `validateManualMetric` bounds the value by the metric's own
   * `plausibleMin`/`plausibleMax`, the same guard `pnpm metrics:update`
   * applies: a mistyped 940 for a percentage is otherwise indistinguishable
   * from a real edit until somebody notices the countdown moved. The value is
   * stored as `manual`, which re-dates the metric without upgrading its
   * provenance to measured, and is logged next to the automated readings.
   */
  setValue: adminProcedure
    .input(
      z.object({
        metricId: z.enum(metricIds),
        value: z.number().finite(),
        /** Who published the figure. */
        source: z.string().trim().min(2).max(128),
        /** Where they published it: required, HTTPS only, shown publicly. */
        sourceUrl: z.string().url().max(1024),
        note: z.string().max(512).optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const validation = validateManualMetric(input);
      if (!validation.ok) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: validation.reason,
        });
      }

      const fetchedAt = new Date();
      const enteredBy = ctx.user.email ?? ctx.user.name ?? String(ctx.user.id);
      const saved = await saveMetricValue({
        metricId: input.metricId,
        value: input.value,
        source: validation.source,
        sourceUrl: validation.sourceUrl,
        fetchedAt,
        entryKind: "manual",
        // The column holds 128 characters; an email can be longer.
        enteredBy: enteredBy.slice(0, 128),
        note: input.note ?? null,
      });

      if (!saved) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Could not store the value — the database is unavailable.",
        });
      }

      await recordReading({
        metricId: input.metricId,
        rawValue: input.value,
        value: input.value,
        accepted: true,
        reason: "Entered by the owner",
        source: validation.source,
        attemptedAt: fetchedAt,
      });
      const snapshot = await recordSRISnapshot(fetchedAt);

      return { success: true, snapshot } as const;
    }),

  /** Drop a stored value so the metric falls back to its compiled-in default. */
  clearValue: adminProcedure
    .input(z.object({ metricId: z.enum(metricIds) }))
    .mutation(async ({ input }) => {
      const cleared = await clearMetricValue(input.metricId);

      if (!cleared) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Could not clear the value — the database is unavailable.",
        });
      }

      const snapshot = await recordSRISnapshot(new Date());

      return { success: true, snapshot } as const;
    }),
});
