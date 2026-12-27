import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { adminProcedure, publicReadProcedure, router } from "../procedures";
import { ingestAllMetrics } from "../metrics/ingest";
import {
  clearMetricValue,
  getRecentReadings,
  loadMetricOverlay,
  saveMetricValue,
} from "../metrics/store";
import { getObservedHistory, getLatestSnapshot } from "../metrics/snapshots";
import { METRIC_SOURCES, MANUAL_ONLY } from "@shared/metricSources";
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

  /**
   * Run ingestion now. Owner-only: it makes outbound requests to third-party
   * publishers and writes to the values that drive the index.
   */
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
   * Until this existed there was no way for anyone to update a metric at all.
   * Automated ingestion refuses every source until it has been probed against
   * a live endpoint, and no endpoint is currently reachable — so the index was
   * frozen on values last checked in March with no mechanism to change that.
   *
   * The value is bounded by the metric's own `plausibleMin`/`plausibleMax`,
   * the same guard `pnpm metrics:update` applies: a mistyped 940 for a
   * percentage is otherwise indistinguishable from a real edit until somebody
   * notices the countdown moved. It is stored as `manual`, which re-dates the
   * metric without upgrading its provenance to measured.
   */
  setValue: adminProcedure
    .input(
      z.object({
        metricId: z.enum(metricIds),
        value: z.number().finite(),
        /** Where the owner got the figure — required, and shown publicly. */
        sourceUrl: z.string().url().max(1024),
        note: z.string().max(512).optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const metric = SINGULARITY_THRESHOLDS.flatMap(d => d.metrics).find(
        m => m.id === input.metricId
      );

      if (!metric) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: `Unknown metric: ${input.metricId}`,
        });
      }

      if (
        input.value < metric.plausibleMin ||
        input.value > metric.plausibleMax
      ) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message:
            `${input.value} is outside the plausible range for ${metric.name} ` +
            `[${metric.plausibleMin}, ${metric.plausibleMax}] ${metric.unit}`.trim(),
        });
      }

      const saved = await saveMetricValue({
        metricId: input.metricId,
        value: input.value,
        source: "Entered by owner",
        sourceUrl: input.sourceUrl,
        fetchedAt: new Date(),
        entryKind: "manual",
        enteredBy: ctx.user.email ?? ctx.user.name ?? String(ctx.user.id),
        note: input.note ?? null,
      });

      if (!saved) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Could not store the value — the database is unavailable.",
        });
      }

      return { success: true } as const;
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

      return { success: true } as const;
    }),
});
