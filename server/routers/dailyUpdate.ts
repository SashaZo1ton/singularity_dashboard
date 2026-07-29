import { publicProcedure, router } from "../_core/trpc";
import { z } from "zod";
import { TRPCError } from "@trpc/server";
import {
  runDailyUpdate,
  startAutoRefresh,
  stopAutoRefresh,
  getAutoRefreshStatus,
} from "../dailyUpdate";

export const dailyUpdateRouter = router({
  runFull: publicProcedure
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
        });
      }
    }),

  startAutoRefresh: publicProcedure
    .input(
      z.object({ intervalMinutes: z.number().min(5).max(1440).default(60) })
    )
    .mutation(({ input }) => {
      try {
        startAutoRefresh(input.intervalMinutes);
        return {
          success: true,
          intervalMinutes: input.intervalMinutes,
          message: `Auto-refresh started: every ${input.intervalMinutes} minutes`,
        };
      } catch (error) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message:
            error instanceof Error
              ? error.message
              : "Failed to start auto-refresh",
        });
      }
    }),

  stopAutoRefresh: publicProcedure.mutation(() => {
    try {
      stopAutoRefresh();
      return { success: true, message: "Auto-refresh stopped" };
    } catch (error) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message:
          error instanceof Error
            ? error.message
            : "Failed to stop auto-refresh",
      });
    }
  }),

  status: publicProcedure.query(() => {
    return getAutoRefreshStatus();
  }),
});
