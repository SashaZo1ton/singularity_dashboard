import { beforeEach, describe, expect, it, vi } from "vitest";
import type { User } from "../drizzle/schema";
import { JARVIS_LIMITS } from "../shared/plans";
import type { TrpcContext } from "./_core/context";
import { resetRateLimits } from "./rateLimit";
import { appRouter } from "./routers";

/**
 * The paid feature is the larger JARVIS budget. These tests pin that the server
 * itself refuses a free account past the free limit, whatever the UI shows.
 */

const invokeGemini = vi.fn();
vi.mock("./_core/gemini", () => ({
  invokeGemini: (...a: unknown[]) => invokeGemini(...a),
}));

const freeUser: User = {
  id: 7,
  openId: "free-user",
  name: null,
  email: null,
  loginMethod: "email",
  role: "user",
  manualPaidAccess: false,
  createdAt: new Date(),
  updatedAt: new Date(),
  lastSignedIn: new Date(),
};
const paidUser: User = { ...freeUser, id: 8, manualPaidAccess: true };
const ownerUser: User = { ...freeUser, id: 1, role: "admin" };

function callerFor(user: User | null, ip = "10.2.0.1") {
  return appRouter.createCaller({
    user,
    req: { protocol: "https", headers: {}, ip },
    res: { clearCookie: vi.fn() },
  } as unknown as TrpcContext);
}

async function ask(user: User | null, times: number, ip?: string) {
  const api = callerFor(user, ip);
  for (let i = 0; i < times; i++) {
    await api.jarvis.askText({ question: `question ${i}` });
  }
}

beforeEach(() => {
  resetRateLimits();
  invokeGemini.mockReset();
  invokeGemini.mockResolvedValue({
    choices: [{ message: { content: "answer" } }],
  });
});

describe("paid JARVIS budget", () => {
  it("refuses a free account past the free limit, before calling the model", async () => {
    await ask(freeUser, JARVIS_LIMITS.free.text.limit);

    await expect(ask(freeUser, 1)).rejects.toMatchObject({
      code: "TOO_MANY_REQUESTS",
    });
    expect(invokeGemini).toHaveBeenCalledTimes(JARVIS_LIMITS.free.text.limit);
  });

  it("lets a paid account past the free limit, up to the paid one", async () => {
    await ask(paidUser, JARVIS_LIMITS.paid.text.limit);

    await expect(ask(paidUser, 1)).rejects.toMatchObject({
      code: "TOO_MANY_REQUESTS",
    });
  });

  it("applies the plan to voice questions too", async () => {
    // Whitespace decodes to an empty clip: it spends budget, then is rejected
    // as BAD_REQUEST before anything is uploaded.
    const send = (user: User) =>
      callerFor(user).jarvis.transcribeVoice({ audioBase64: " " });

    for (let i = 0; i < JARVIS_LIMITS.free.voice.limit; i++) {
      await expect(send(freeUser)).rejects.toMatchObject({
        code: "BAD_REQUEST",
      });
    }
    await expect(send(freeUser)).rejects.toMatchObject({
      code: "TOO_MANY_REQUESTS",
    });
    await expect(send(paidUser)).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });

  it("limits free voice to five a day, not five per ten minutes", async () => {
    vi.useFakeTimers();
    try {
      const send = () =>
        callerFor(freeUser).jarvis.transcribeVoice({ audioBase64: " " });
      for (let i = 0; i < 5; i++) {
        await expect(send()).rejects.toMatchObject({ code: "BAD_REQUEST" });
      }

      vi.advanceTimersByTime(23 * 60 * 60 * 1000);
      await expect(send()).rejects.toMatchObject({ code: "TOO_MANY_REQUESTS" });

      vi.advanceTimersByTime(60 * 60 * 1000);
      await expect(send()).rejects.toMatchObject({ code: "BAD_REQUEST" });
    } finally {
      vi.useRealTimers();
    }
  });

  it("counts text and voice separately", async () => {
    await ask(freeUser, JARVIS_LIMITS.free.text.limit);

    await expect(
      callerFor(freeUser).jarvis.transcribeVoice({ audioBase64: " " })
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });

  it("starts a paid budget at once when a free account is upgraded", async () => {
    await ask(freeUser, JARVIS_LIMITS.free.text.limit);

    await ask(
      { ...freeUser, manualPaidAccess: true },
      JARVIS_LIMITS.paid.text.limit
    );
  });

  it("does not let accounts on one network use up each other's budget", async () => {
    await ask(freeUser, JARVIS_LIMITS.free.text.limit);

    await expect(ask({ ...freeUser, id: 9 }, 1)).resolves.toBeUndefined();
  });

  it("counts a paid account across networks", async () => {
    await ask(paidUser, JARVIS_LIMITS.paid.text.limit, "10.2.0.1");

    await expect(ask(paidUser, 1, "10.2.0.2")).rejects.toMatchObject({
      code: "TOO_MANY_REQUESTS",
    });
  });
});

describe("auth.me plan", () => {
  it.each([
    ["free account", freeUser, "free"],
    ["manually granted account", paidUser, "paid"],
    ["owner", ownerUser, "paid"],
  ] as const)("reports %s", async (_label, user, plan) => {
    await expect(callerFor(user).auth.me()).resolves.toMatchObject({ plan });
  });
});
