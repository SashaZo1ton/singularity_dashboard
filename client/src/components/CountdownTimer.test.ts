import { describe, expect, it } from "vitest";
import { getCountdownParts } from "./CountdownTimer";

describe("getCountdownParts", () => {
  it("returns the target countdown synchronously instead of an empty first frame", () => {
    const now = Date.UTC(2026, 7, 16, 12, 0, 0, 0);
    const target =
      now + 8 * 365 * 24 * 60 * 60 * 1000 + 135 * 24 * 60 * 60 * 1000;

    expect(getCountdownParts(target, now)).toMatchObject({
      years: 8,
      days: 135,
      hours: 0,
      minutes: 0,
      seconds: 0,
      milliseconds: 0,
    });
  });

  it("returns an empty countdown for an expired target", () => {
    expect(getCountdownParts(10, 11)).toEqual({
      years: 0,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      milliseconds: 0,
    });
  });
});
