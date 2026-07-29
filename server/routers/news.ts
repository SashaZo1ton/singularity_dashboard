import { publicProcedure, router } from "../_core/trpc";
import { z } from "zod";
import { TRPCError } from "@trpc/server";
import {
  fetchAllNews,
  getNews,
  getNewsStats,
  getNewsSources,
  cleanupOldNews,
} from "../newsParser";
import { enrichNewArticles, backfillSourceTiers } from "../newsEnricher";

export const newsRouter = router({
  refresh: publicProcedure.mutation(async () => {
    try {
      const result = await fetchAllNews();
      return { success: true, ...result };
    } catch (error) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message:
          error instanceof Error ? error.message : "Failed to fetch news",
      });
    }
  }),

  list: publicProcedure
    .input(
      z.object({
        category: z
          .enum([
            "ai",
            "quantum",
            "robotics",
            "fusion",
            "compute",
            "cybersecurity",
            "general",
            "all",
          ])
          .default("all"),
        source: z.string().optional(),
        limit: z.number().min(1).max(100).default(50),
        offset: z.number().min(0).default(0),
        hoursAgo: z.number().min(1).max(720).default(720),
        sortBy: z.enum(["date", "relevance"]).default("date"),
        minRelevance: z.number().min(0).max(100).default(0),
      })
    )
    .query(async ({ input }) => {
      try {
        return await getNews(input);
      } catch (error) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message:
            error instanceof Error ? error.message : "Failed to get news",
        });
      }
    }),

  stats: publicProcedure.query(async () => {
    try {
      return await getNewsStats();
    } catch (error) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: error instanceof Error ? error.message : "Failed to get stats",
      });
    }
  }),

  sources: publicProcedure.query(() => {
    return getNewsSources();
  }),

  enrich: publicProcedure
    .input(z.object({ limit: z.number().min(1).max(100).default(20) }))
    .mutation(async ({ input }) => {
      try {
        const result = await enrichNewArticles(input.limit);
        return { success: true, ...result };
      } catch (error) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message:
            error instanceof Error
              ? error.message
              : "Failed to enrich articles",
        });
      }
    }),

  backfillTiers: publicProcedure.mutation(async () => {
    try {
      const updated = await backfillSourceTiers();
      return { success: true, updated };
    } catch (error) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message:
          error instanceof Error ? error.message : "Failed to backfill tiers",
      });
    }
  }),

  cleanup: publicProcedure
    .input(z.object({ daysOld: z.number().min(1).max(365).default(30) }))
    .mutation(async ({ input }) => {
      try {
        await cleanupOldNews(input.daysOld);
        return { success: true };
      } catch (error) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: error instanceof Error ? error.message : "Failed to cleanup",
        });
      }
    }),
});
