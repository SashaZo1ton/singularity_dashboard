import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { adminProcedure, publicReadProcedure, router } from "../procedures";
import {
  runDailyUpdate,
  startAutoRefresh,
  stopAutoRefresh,
  getAutoRefreshStatus,
} from "../dailyUpdate";

/**
 * Pipeline control. Every mutation here crawls external feeds, spends LLM
 * budget or pushes a notification to the project owner, so all of them are
 * owner-only. Only the read-only status is public — the HUD shows a "live"
 * indicator to everyone.
 */
export const dailyUpdateRouter = router({
  status: publicReadProcedure.query(() => getAutoRefreshStatus()),

  runFull: adminProcedure
    .input(z.object({ sendReport: z.boolean().default(true) }))
    .mutation(async ({ input }) => {
      try {
        const result = await runDailyUpdate(input.sendReport);
        return { success: true, ...result };
      } catch (error) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message:
            error instanceof Error ? error.message : "Daily update failed",
          cause: error,
        });
      }
    }),

  startAutoRefresh: adminProcedure
    .input(
      z.object({
        intervalMinutes: z.number().int().min(5).max(1440).default(60),
      })
    )
    .mutation(({ input }) => {
      startAutoRefresh(input.intervalMinutes);
      return {
        success: true,
        intervalMinutes: input.intervalMinutes,
        message: `Auto-refresh started: every ${input.intervalMinutes} minutes`,
      };
    }),

  stopAutoRefresh: adminProcedure.mutation(() => {
    stopAutoRefresh();
    return { success: true, message: "Auto-refresh stopped" };
  }),
});
