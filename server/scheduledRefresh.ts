import { createHash, timingSafeEqual } from "node:crypto";
import type { Express, Request, Response } from "express";
import { ENV } from "./_core/env";
import { runQuickRefresh } from "./dailyUpdate";

export const SCHEDULED_REFRESH_PATH = "/api/scheduled/refresh";

function isAuthorized(header: string | undefined, secret: string): boolean {
  // Hashing gives equal lengths, which timingSafeEqual requires.
  const digest = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(header ?? ""), digest(`Bearer ${secret}`));
}

/**
 * Lets an external scheduler run the hourly refresh.
 *
 * The in-process timer stops whenever the host scales an idle site to zero, so
 * with no visitors nothing was collected for days. The response is sent only
 * after the run ends: an open request is what keeps the instance alive.
 */
export function registerScheduledRefresh(
  app: Express,
  secret: string = ENV.cronSecret
) {
  app.post(SCHEDULED_REFRESH_PATH, async (req: Request, res: Response) => {
    if (!secret) {
      res.status(503).json({ error: "Scheduled refresh is not configured" });
      return;
    }
    if (!isAuthorized(req.header("authorization"), secret)) {
      res.status(403).json({ error: "Forbidden" });
      return;
    }

    try {
      const result = await runQuickRefresh();
      // A failed run must look failed to the scheduler, so that it retries.
      res.status(result.error ? 500 : 200).json(result);
    } catch (error) {
      console.error("[ScheduledRefresh] Failed:", error);
      res.status(500).json({ error: "Refresh failed" });
    }
  });
}
