import { describe, expect, it } from "vitest";
import { getBrowserNotificationPermission } from "./useBrowserAlerts";

describe("getBrowserNotificationPermission", () => {
  it("returns a supplied browser permission without reading global state", () => {
    expect(getBrowserNotificationPermission({ permission: "granted" })).toBe(
      "granted"
    );
    expect(getBrowserNotificationPermission({ permission: "denied" })).toBe(
      "denied"
    );
    expect(getBrowserNotificationPermission({ permission: "default" })).toBe(
      "default"
    );
  });

  it("reports unsupported when the Notification API is absent", () => {
    const originalWindow = globalThis.window;
    Object.defineProperty(globalThis, "window", {
      configurable: true,
      value: undefined,
    });

    expect(getBrowserNotificationPermission()).toBe("unsupported");

    Object.defineProperty(globalThis, "window", {
      configurable: true,
      value: originalWindow,
    });
  });
});
