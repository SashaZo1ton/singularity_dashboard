import { describe, expect, it } from "vitest";
import { createSilenceDetector } from "./silenceDetector";

/** Feeds one level per 100 ms and returns when and why recording ended. */
function run(levelAt: (ms: number) => number) {
  const detect = createSilenceDetector(0);
  for (let ms = 0; ms <= 40_000; ms += 100) {
    const reason = detect(levelAt(ms), ms);
    if (reason) return { ms, reason };
  }
  return null;
}

describe("createSilenceDetector", () => {
  it("ends shortly after the speaker stops, not during a breath", () => {
    const speaking = (ms: number) => ms < 2000 || (ms > 3000 && ms < 5000);
    const end = run(ms => (speaking(ms) ? 0.1 : 0.002));
    expect(end?.reason).toBe("finished");
    expect(end!.ms).toBeGreaterThan(6500);
    expect(end!.ms).toBeLessThan(7000);
  });

  it("gives up when nobody speaks", () => {
    expect(run(() => 0.002)).toEqual({ ms: 8000, reason: "nothing-heard" });
  });

  it("does not take steady background noise for speech", () => {
    expect(run(() => 0.015)?.reason).toBe("nothing-heard");
  });

  it("stops at the limit when the room never goes quiet", () => {
    expect(run(() => 0.2)).toEqual({ ms: 30_000, reason: "too-long" });
  });
});
