import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { adminProcedure, publicReadProcedure, router } from "../procedures";
import {
  fetchAllNews,
  getNews,
  getNewsStats,
  getNewsSources,
  cleanupOldNews,
} from "../newsParser";
import { enrichNewArticles, backfillSourceTiers } from "../newsEnricher";
import { NEWS_CATEGORIES } from "@shared/categories";

const categoryFilter = z.enum([...NEWS_CATEGORIES, "all"]);

/** Wraps a handler so unexpected failures surface as a tRPC error, not a 500. */
async function guard<T>(what: string, run: () => Promise<T>): Promise<T> {
  try {
    return await run();
  } catch (error) {
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: error instanceof Error ? error.message : `Failed to ${what}`,
      cause: error,
    });
  }
}

export const newsRouter = router({
  // ── Public reads ───────────────────────────────────────────────────────────

  list: publicReadProcedure
    .input(
      z.object({
        category: categoryFilter.default("all"),
        source: z.string().max(64).optional(),
        limit: z.number().int().min(1).max(100).default(50),
        offset: z.number().int().min(0).default(0),
        hoursAgo: z.number().int().min(1).max(720).default(720),
        sortBy: z.enum(["date", "relevance"]).default("date"),
        minRelevance: z.number().int().min(0).max(100).default(0),
      })
    )
    .query(({ input }) => guard("get news", () => getNews(input))),

  stats: publicReadProcedure.query(() =>
    guard("get stats", () => getNewsStats())
  ),

  sources: publicReadProcedure.query(() => getNewsSources()),

  // ── Owner-only pipeline control ────────────────────────────────────────────
  // Each of these either crawls every external feed, spends LLM budget, or
  // deletes rows. None of it may be reachable anonymously.

  refresh: adminProcedure.mutation(async () => {
    const result = await guard("fetch news", () => fetchAllNews());
    return { success: true, ...result };
  }),

  enrich: adminProcedure
    .input(z.object({ limit: z.number().int().min(1).max(100).default(20) }))
    .mutation(async ({ input }) => {
      const result = await guard("enrich articles", () =>
        enrichNewArticles(input.limit)
      );
      return { success: true, ...result };
    }),

  backfillTiers: adminProcedure.mutation(async () => {
    const updated = await guard("backfill tiers", () => backfillSourceTiers());
    return { success: true, updated };
  }),

  cleanup: adminProcedure
    .input(z.object({ daysOld: z.number().int().min(1).max(365).default(30) }))
    .mutation(async ({ input }) => {
      const removed = await guard("cleanup", () =>
        cleanupOldNews(input.daysOld)
      );
      return { success: true, ...removed };
    }),
});
