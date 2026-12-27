import express from "express";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("./dailyUpdate", () => ({ runQuickRefresh: vi.fn() }));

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

let server: Server | undefined;

async function call(secret: string, authorization?: string) {
  const app = express();
  registerScheduledRefresh(app, secret);
  await new Promise<void>(resolve => {
    server = app.listen(0, "127.0.0.1", resolve);
  });
  const { port } = server!.address() as AddressInfo;
  return fetch(`http://127.0.0.1:${port}${SCHEDULED_REFRESH_PATH}`, {
    method: "POST",
    headers: authorization ? { authorization } : {},
  });
}

describe("scheduled refresh endpoint", () => {
  beforeEach(() => {
    vi.mocked(runQuickRefresh).mockReset().mockResolvedValue(OK);
  });
  afterEach(() => {
    server?.close();
  });

  it("runs the refresh for the right secret", async () => {
    const response = await call("s3cret", "Bearer s3cret");
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(OK);
  });

  it.each([undefined, "Bearer wrong", "s3cret", "Bearer "])(
    "refuses a caller with %s",
    async authorization => {
      expect((await call("s3cret", authorization)).status).toBe(403);
      expect(runQuickRefresh).not.toHaveBeenCalled();
    }
  );

  it("stays closed until a secret is set", async () => {
    expect((await call("", "Bearer ")).status).toBe(503);
    expect(runQuickRefresh).not.toHaveBeenCalled();
  });

  it("reports a failed run as a failure", async () => {
    vi.mocked(runQuickRefresh).mockResolvedValue({ ...OK, error: "db down" });
    expect((await call("s3cret", "Bearer s3cret")).status).toBe(500);
  });
});
