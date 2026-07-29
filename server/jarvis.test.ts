import { describe, expect, it, vi } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

// Mock the LLM module
vi.mock("./_core/llm", () => ({
  invokeLLM: vi.fn().mockResolvedValue({
    id: "test-id",
    created: Date.now(),
    model: "gemini-2.5-flash",
    choices: [
      {
        index: 0,
        message: {
          role: "assistant",
          content:
            "The Singularity Readiness Index is currently at 72.4%, indicating significant progress toward technological singularity. Key metrics show AI capabilities at 92.5% MMLU, compute infrastructure growing exponentially, and fusion research achieving Q-factor of 1.8.",
        },
        finish_reason: "stop",
      },
    ],
  }),
}));

function createTestContext(): TrpcContext {
  return {
    user: null,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {
      clearCookie: vi.fn(),
    } as unknown as TrpcContext["res"],
  };
}

describe("jarvis.askText", () => {
  it("returns a response for a valid question", async () => {
    const ctx = createTestContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.jarvis.askText({
      question: "What is the current Singularity Readiness Index?",
    });

    expect(result).toBeDefined();
    expect(result.success).toBe(true);
    expect(result.response).toBeDefined();
    expect(typeof result.response).toBe("string");
    expect(result.response.length).toBeGreaterThan(0);
  });

  it("rejects empty questions", async () => {
    const ctx = createTestContext();
    const caller = appRouter.createCaller(ctx);

    await expect(caller.jarvis.askText({ question: "" })).rejects.toThrow();
  });

  it("rejects questions exceeding max length", async () => {
    const ctx = createTestContext();
    const caller = appRouter.createCaller(ctx);

    const longQuestion = "a".repeat(1001);

    await expect(
      caller.jarvis.askText({ question: longQuestion })
    ).rejects.toThrow();
  });
});

describe("jarvis router structure", () => {
  it("has jarvis procedures defined", () => {
    // Check that jarvis procedures exist in the router (nested format)
    const procedures = Object.keys(appRouter._def.procedures);
    const hasJarvisAskText = procedures.some(p => p.includes("jarvis.askText"));
    const hasJarvisProcessVoice = procedures.some(p =>
      p.includes("jarvis.processVoice")
    );
    expect(hasJarvisAskText).toBe(true);
    expect(hasJarvisProcessVoice).toBe(true);
  });
});
