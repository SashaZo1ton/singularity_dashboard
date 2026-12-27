import { describe, expect, it, vi } from "vitest";

// ENV is read once at import, so the app id must exist before sdk loads.
vi.hoisted(() => {
  process.env.VITE_APP_ID = "test-app";
});

import { sdk } from "./_core/sdk";

describe("session token", () => {
  it("is accepted when Manus shared no name", async () => {
    const token = await sdk.createSessionToken("user-1", { name: "" });

    await expect(sdk.verifySession(token)).resolves.toEqual({
      openId: "user-1",
      appId: "test-app",
      name: "",
    });
  });

  it("is still rejected without an openId", async () => {
    const token = await sdk.createSessionToken("", { name: "Someone" });

    await expect(sdk.verifySession(token)).resolves.toBeNull();
  });

  it("is still rejected when tampered with", async () => {
    const token = await sdk.createSessionToken("user-1");
    const [header, , signature] = token.split(".");
    const forged = Buffer.from(
      JSON.stringify({ openId: "test-owner", appId: "test-app" })
    ).toString("base64url");

    await expect(
      sdk.verifySession(`${header}.${forged}.${signature}`)
    ).resolves.toBeNull();
  });
});
