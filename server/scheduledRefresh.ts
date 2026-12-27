import { parse as parseCookie } from "cookie";
import type { Express, Request, Response } from "express";
import { COOKIE_NAME } from "@shared/const";
import { ENV } from "./_core/env";
import { sdk } from "./_core/sdk";
import { runQuickRefresh } from "./dailyUpdate";

export const SCHEDULED_REFRESH_PATH = "/api/scheduled/refresh";

/**
 * Only a run that may still be going holds a scheduled one back. A visitor's
 * run is no substitute: Autoscale gives the process no CPU between requests, so
 * it often stops halfway, while the open scheduled request keeps this one alive.
 */
const SCHEDULED_WINDOW_MS = 5 * 60 * 1000;

/**
 * Whether the call comes from this project's own Manus schedule.
 *
 * The scheduler sends a session cookie signed with the project secret for an
 * identity starting with `cron_`. Which schedule it belongs to is asked of the
 * platform: a task id in the request body could be written by anyone.
 */
async function isOurSchedule(req: Request, taskUid: string): Promise<boolean> {
  const token = parseCookie(req.headers.cookie ?? "")[COOKIE_NAME];
  const session = await sdk.verifySession(token);
  if (session?.appId !== ENV.appId || !session.openId.startsWith("cron_")) {
    return false;
  }

  const identity = await sdk.getUserInfoWithJwt(token ?? "");
  return (
    identity.projectId === ENV.appId &&
    identity.openId === session.openId &&
    identity.taskUid === taskUid
  );
}

/**
 * Lets a Manus website schedule run the refresh.
 *
 * The in-process timer stops whenever Autoscale puts an idle site to sleep, so
 * with no visitors nothing was collected for days. The response is sent only
 * after the run ends: an open request is what keeps the instance alive.
 */
export function registerScheduledRefresh(
  app: Express,
  taskUid: string = ENV.heartbeatTaskUid
) {
  app.post(SCHEDULED_REFRESH_PATH, async (req: Request, res: Response) => {
    if (!taskUid) {
      res.status(503).json({ error: "Scheduled refresh is not configured" });
      return;
    }

    try {
      if (!(await isOurSchedule(req, taskUid))) {
        res.status(403).json({ error: "Forbidden" });
        return;
      }
    } catch (error) {
      // The platform could not be asked. Refuse, but let the schedule retry.
      console.error("[ScheduledRefresh] Identity check failed:", error);
      res.status(502).json({ error: "Identity check failed" });
      return;
    }

    try {
      const result = await runQuickRefresh(SCHEDULED_WINDOW_MS);
      // A failed run must look failed to the scheduler, so that it retries.
      res.status(result.error ? 500 : 200).json(result);
    } catch (error) {
      console.error("[ScheduledRefresh] Failed:", error);
      res.status(500).json({ error: "Refresh failed" });
    }
  });
}
