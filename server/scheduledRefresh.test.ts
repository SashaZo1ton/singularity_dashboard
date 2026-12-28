import express from "express";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// ENV is read once at import, so the app id must exist before sdk loads.
vi.hoisted(() => {
  process.env.VITE_APP_ID = "test-app";
});
vi.mock("./dailyUpdate", () => ({ runQuickRefresh: vi.fn() }));

import { COOKIE_NAME } from "@shared/const";
import { sdk } from "./_core/sdk";
import { runQuickRefresh } from "./dailyUpdate";
import {
  registerScheduledRefresh,
  SCHEDULED_REFRESH_PATH,
} from "./scheduledRefresh";

const OK = {
  articlesAdded: 3,
  metricsUpdated: 0,
  breakthroughsFound: 0,
  durationMs: 5,
  error: null,
};
const IDENTITY = {
  openId: "cron_1",
  projectId: "test-app",
  name: "",
  taskUid: "task-1",
};

let server: Server | undefined;

async function call(taskUid: string, token?: string) {
  const app = express();
  registerScheduledRefresh(app, taskUid);
  await new Promise<void>(resolve => {
    server = app.listen(0, "127.0.0.1", resolve);
  });
  const { port } = server!.address() as AddressInfo;
  return fetch(`http://127.0.0.1:${port}${SCHEDULED_REFRESH_PATH}`, {
    method: "POST",
    headers: token ? { cookie: `${COOKIE_NAME}=${token}` } : {},
  });
}

describe("scheduled refresh endpoint", () => {
  const lookup = vi.spyOn(sdk, "getUserInfoWithJwt");

  beforeEach(() => {
    vi.mocked(runQuickRefresh).mockReset().mockResolvedValue(OK);
    lookup.mockReset().mockResolvedValue(IDENTITY);
  });
  afterEach(() => {
    server?.close();
  });

  it("runs the refresh for our schedule", async () => {
    const response = await call(
      "task-1",
      await sdk.createSessionToken("cron_1")
    );
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(OK);
    // Well under the 48 minutes for which a visit holds back the timer.
    expect(vi.mocked(runQuickRefresh).mock.calls[0][0]).toBe(5 * 60 * 1000);
  });

  it("stays closed until a schedule id is set", async () => {
    const token = await sdk.createSessionToken("cron_1");
    expect((await call("", token)).status).toBe(503);
    expect(runQuickRefresh).not.toHaveBeenCalled();
  });

  it("refuses a call without a cookie, a forged one and a person's", async () => {
    const forged = (await sdk.createSessionToken("cron_1")).slice(0, -4);
    const person = await sdk.createSessionToken("user-1");
    for (const token of [undefined, `${forged}AAAA`, person]) {
      expect((await call("task-1", token)).status).toBe(403);
      server?.close();
    }
    expect(lookup).not.toHaveBeenCalled();
    expect(runQuickRefresh).not.toHaveBeenCalled();
  });

  it.each([
    { taskUid: "another-task" },
    { taskUid: undefined },
    { projectId: "another-app" },
    { openId: "cron_2" },
  ])("refuses an identity with %o", async change => {
    lookup.mockResolvedValue({ ...IDENTITY, ...change });
    const token = await sdk.createSessionToken("cron_1");
    expect((await call("task-1", token)).status).toBe(403);
    expect(runQuickRefresh).not.toHaveBeenCalled();
  });

  it("refuses, but asks for a retry, when the platform is unreachable", async () => {
    lookup.mockRejectedValue(new Error("timeout"));
    const token = await sdk.createSessionToken("cron_1");
    expect((await call("task-1", token)).status).toBe(502);
    expect(runQuickRefresh).not.toHaveBeenCalled();
  });

  it("reports a failed run as a failure", async () => {
    vi.mocked(runQuickRefresh).mockResolvedValue({ ...OK, error: "db down" });
    const token = await sdk.createSessionToken("cron_1");
    expect((await call("task-1", token)).status).toBe(500);
  });
});
