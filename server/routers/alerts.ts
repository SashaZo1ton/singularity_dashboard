import { publicProcedure, router } from "../_core/trpc";
import { z } from "zod";
import { TRPCError } from "@trpc/server";
import {
  scanForBreakthroughs,
  sendBreakthroughNotifications,
  getAlertSettings,
  updateAlertSettings,
  getRecentAlerts,
  acknowledgeAlert,
  getAlertStats,
  getBreakthroughKeywords,
  calculateBreakthroughScore,
} from "../breakthroughDetector";

export const alertsRouter = router({
  scan: publicProcedure.mutation(async () => {
    try {
      const result = await scanForBreakthroughs();
      return { success: true, ...result };
    } catch (error) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message:
          error instanceof Error
            ? error.message
            : "Failed to scan for breakthroughs",
      });
    }
  }),

  sendNotifications: publicProcedure.mutation(async () => {
    try {
      const result = await sendBreakthroughNotifications();
      return { success: true, ...result };
    } catch (error) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message:
          error instanceof Error
            ? error.message
            : "Failed to send notifications",
      });
    }
  }),

  list: publicProcedure
    .input(
      z.object({
        limit: z.number().min(1).max(100).default(20),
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
          .optional(),
        severity: z.enum(["low", "medium", "high", "critical"]).optional(),
        unacknowledgedOnly: z.boolean().default(false),
      })
    )
    .query(async ({ input }) => {
      try {
        return await getRecentAlerts(input);
      } catch (error) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message:
            error instanceof Error ? error.message : "Failed to get alerts",
        });
      }
    }),

  acknowledge: publicProcedure
    .input(z.object({ alertId: z.number() }))
    .mutation(async ({ input }) => {
      try {
        const success = await acknowledgeAlert(input.alertId);
        return { success };
      } catch (error) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message:
            error instanceof Error
              ? error.message
              : "Failed to acknowledge alert",
        });
      }
    }),

  stats: publicProcedure.query(async () => {
    try {
      return await getAlertStats();
    } catch (error) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: error instanceof Error ? error.message : "Failed to get stats",
      });
    }
  }),

  getSettings: publicProcedure.query(async () => {
    try {
      return await getAlertSettings();
    } catch (error) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message:
          error instanceof Error ? error.message : "Failed to get settings",
      });
    }
  }),

  updateSettings: publicProcedure
    .input(
      z.object({
        notificationsEnabled: z.boolean().optional(),
        minSeverityForNotification: z
          .enum(["low", "medium", "high", "critical"])
          .optional(),
        categories: z.array(z.string()).optional(),
        customKeywords: z.array(z.string()).optional(),
      })
    )
    .mutation(async ({ input }) => {
      try {
        const success = await updateAlertSettings(input);
        return { success };
      } catch (error) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message:
            error instanceof Error
              ? error.message
              : "Failed to update settings",
        });
      }
    }),

  keywords: publicProcedure.query(() => {
    return getBreakthroughKeywords();
  }),

  testDetection: publicProcedure
    .input(
      z.object({
        title: z.string(),
        summary: z.string().optional(),
        category: z
          .enum([
            "ai",
            "quantum",
            "robotics",
            "fusion",
            "compute",
            "cybersecurity",
            "general",
          ])
          .default("general"),
      })
    )
    .query(({ input }) => {
      return calculateBreakthroughScore(
        input.title,
        input.summary || null,
        input.category
      );
    }),
});
