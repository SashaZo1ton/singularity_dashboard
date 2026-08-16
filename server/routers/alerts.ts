import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { adminProcedure, publicReadProcedure, router } from "../procedures";
import { ALERT_SEVERITIES, NEWS_CATEGORIES } from "@shared/categories";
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

const severity = z.enum(ALERT_SEVERITIES);
const category = z.enum(NEWS_CATEGORIES);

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

export const alertsRouter = router({
  // ── Public reads ───────────────────────────────────────────────────────────

  list: publicReadProcedure
    .input(
      z.object({
        limit: z.number().int().min(1).max(100).default(20),
        category: z.enum([...NEWS_CATEGORIES, "all"]).optional(),
        severity: severity.optional(),
        unacknowledgedOnly: z.boolean().default(false),
      })
    )
    .query(({ input }) => guard("get alerts", () => getRecentAlerts(input))),

  stats: publicReadProcedure.query(() =>
    guard("get alert stats", () => getAlertStats())
  ),

  keywords: publicReadProcedure.query(() => getBreakthroughKeywords()),

  /** Pure scoring function — no side effects, safe to expose for inspection. */
  testDetection: publicReadProcedure
    .input(
      z.object({
        title: z.string().min(1).max(512),
        summary: z.string().max(2000).optional(),
        category: category.default("general"),
      })
    )
    .query(({ input }) =>
      calculateBreakthroughScore(
        input.title,
        input.summary ?? null,
        input.category
      )
    ),

  // ── Owner-only ─────────────────────────────────────────────────────────────

  scan: adminProcedure.mutation(async () => {
    const result = await guard("scan for breakthroughs", () =>
      scanForBreakthroughs()
    );
    return { success: true, ...result };
  }),

  sendNotifications: adminProcedure.mutation(async () => {
    const result = await guard("send notifications", () =>
      sendBreakthroughNotifications()
    );
    return { success: true, ...result };
  }),

  acknowledge: adminProcedure
    .input(z.object({ alertId: z.number().int().positive() }))
    .mutation(async ({ input }) => {
      const success = await guard("acknowledge alert", () =>
        acknowledgeAlert(input.alertId)
      );
      return { success };
    }),

  getSettings: adminProcedure.query(() =>
    guard("get settings", () => getAlertSettings())
  ),

  updateSettings: adminProcedure
    .input(
      z.object({
        notificationsEnabled: z.boolean().optional(),
        minSeverityForNotification: severity.optional(),
        categories: z.array(category).optional(),
        customKeywords: z.array(z.string().min(1).max(64)).max(200).optional(),
      })
    )
    .mutation(async ({ input }) => {
      const success = await guard("update settings", () =>
        updateAlertSettings(input)
      );
      return { success };
    }),
});
