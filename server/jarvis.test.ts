import { describe, expect, it, vi, afterEach, beforeEach } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { JARVIS_LIMITS } from "../shared/plans";
import { resetRateLimits } from "./rateLimit";

/**
 * All three providers are mocked. The previous version of this suite mocked
 * only `_core/llm` while the router defaults to Gemini, so the default path
 * made a real, billed API call and failed outside the platform sandbox.
 */
const reply = (content: string) => ({
  id: "test-id",
  created: Date.now(),
  model: "test-model",
  choices: [
    {
      index: 0,
      message: { role: "assistant", content },
      finish_reason: "stop",
    },
  ],
});

const invokeLLM = vi.fn().mockResolvedValue(reply("gpt answer"));
const invokeGemini = vi.fn().mockResolvedValue(reply("gemini answer"));
const invokeClaude = vi.fn().mockResolvedValue(reply("claude answer"));

vi.mock("./_core/llm", () => ({
  invokeLLM: (...a: unknown[]) => invokeLLM(...a),
}));
vi.mock("./_core/gemini", () => ({
  invokeGemini: (...a: unknown[]) => invokeGemini(...a),
}));
vi.mock("./_core/claude", () => ({
  invokeClaude: (...a: unknown[]) => invokeClaude(...a),
}));

let ipCounter = 0;

/** Each test gets a fresh IP so rate-limit buckets never bleed across cases. */
function caller() {
  const ip = `10.1.0.${++ipCounter % 250}`;
  const ctx: TrpcContext = {
    user: null,
    req: {
      protocol: "https",
      headers: {},
      ip,
      socket: { remoteAddress: ip },
    } as unknown as TrpcContext["req"],
    res: { clearCookie: vi.fn() } as unknown as TrpcContext["res"],
  };
  return appRouter.createCaller(ctx);
}

afterEach(() => vi.unstubAllGlobals());

beforeEach(() => {
  resetRateLimits();
  vi.clearAllMocks();
  invokeLLM.mockResolvedValue(reply("gpt answer"));
  invokeGemini.mockResolvedValue(reply("gemini answer"));
  invokeClaude.mockResolvedValue(reply("claude answer"));
});

describe("jarvis.askText", () => {
  it("answers a valid question", async () => {
    const result = await caller().jarvis.askText({
      question: "What is the SRI?",
    });
    expect(result.success).toBe(true);
    expect(result.response).toBe("gemini answer");
  });

  it("defaults to Gemini and does not call the other providers", async () => {
    await caller().jarvis.askText({ question: "hello" });
    expect(invokeGemini).toHaveBeenCalledTimes(1);
    expect(invokeLLM).not.toHaveBeenCalled();
    expect(invokeClaude).not.toHaveBeenCalled();
  });

  it.each([
    ["gpt", () => invokeLLM, "gpt answer"],
    ["gemini", () => invokeGemini, "gemini answer"],
    ["claude", () => invokeClaude, "claude answer"],
  ] as const)(
    "routes model=%s to its provider",
    async (model, provider, expected) => {
      const result = await caller().jarvis.askText({ question: "hi", model });
      expect(provider()).toHaveBeenCalledTimes(1);
      expect(result.response).toBe(expected);
    }
  );

  it("sends a system prompt carrying the live index value", async () => {
    await caller().jarvis.askText({ question: "hi" });
    const [{ messages }] = invokeGemini.mock.calls[0] as [
      { messages: { role: string; content: string }[] },
    ];

    const system = messages.find(m => m.role === "system");
    expect(system).toBeDefined();
    // Generated from @shared/sri, so the assistant cannot quote a stale index.
    expect(system!.content).toContain("Singularity Readiness Index:");
    expect(system!.content).toContain("Metric values last verified:");
  });

  it("rejects an empty question", async () => {
    await expect(caller().jarvis.askText({ question: "" })).rejects.toThrow();
  });

  it("rejects a whitespace-only question", async () => {
    await expect(
      caller().jarvis.askText({ question: "   " })
    ).rejects.toThrow();
  });

  it("rejects a question over the length limit", async () => {
    await expect(
      caller().jarvis.askText({ question: "a".repeat(1001) })
    ).rejects.toThrow();
  });

  it("falls back to a readable message when the provider returns no content", async () => {
    invokeGemini.mockResolvedValue({ choices: [] });
    const result = await caller().jarvis.askText({ question: "hi" });
    expect(result.response).toContain("couldn't process");
  });

  it("surfaces a provider failure as an internal error", async () => {
    invokeGemini.mockRejectedValue(new Error("upstream exploded"));
    await expect(
      caller().jarvis.askText({ question: "hi" })
    ).rejects.toMatchObject({ code: "INTERNAL_SERVER_ERROR" });
  });
});

describe("jarvis.processVoice", () => {
  it("rejects a payload above the base64 size ceiling", async () => {
    const oversized = "A".repeat(8 * 1024 * 1024);
    await expect(
      caller().jarvis.processVoice({ audioBase64: oversized })
    ).rejects.toThrow();
  });

  it("rejects an unknown mime type", async () => {
    await expect(
      caller().jarvis.processVoice({
        audioBase64: "AAAA",
        mimeType: "application/zip" as never,
      })
    ).rejects.toThrow();
  });

  it("transcribes the recording without storing it", async () => {
    const sent: { url: string; body: FormData }[] = [];
    vi.stubGlobal("fetch", async (url: string, init: { body: FormData }) => {
      sent.push({ url, body: init.body });
      return Response.json({ text: "What is the index?", language: "en" });
    });

    const audio = Buffer.from("fake recording");
    const result = await caller().jarvis.processVoice({
      audioBase64: audio.toString("base64"),
    });

    expect(result.transcription).toBe("What is the index?");
    expect(result.response).toBe("gemini answer");
    // One request, to the transcription service: nothing went to storage.
    expect(sent).toHaveLength(1);
    expect(sent[0].url).toMatch(/\/v1\/audio\/transcriptions$/);
    const file = sent[0].body.get("file") as File;
    expect(file.name).toBe("audio.webm");
    expect(Buffer.from(await file.arrayBuffer())).toEqual(audio);
  });

  it("rejects an empty payload", async () => {
    await expect(
      caller().jarvis.processVoice({ audioBase64: "" })
    ).rejects.toThrow();
  });
});

describe("rate limiting", () => {
  it("cuts off text questions once the budget is spent", async () => {
    const api = caller();
    const budget = JARVIS_LIMITS.free.text.limit;

    for (let i = 0; i < budget; i++) {
      await api.jarvis.askText({ question: `question ${i}` });
    }

    await expect(
      api.jarvis.askText({ question: "one too many" })
    ).rejects.toMatchObject({ code: "TOO_MANY_REQUESTS" });
  });

  it("budgets each caller separately", async () => {
    const first = caller();
    for (let i = 0; i < JARVIS_LIMITS.free.text.limit; i++) {
      await first.jarvis.askText({ question: `q${i}` });
    }
    await expect(
      first.jarvis.askText({ question: "blocked" })
    ).rejects.toThrow();

    // A different IP still has its full allowance.
    await expect(
      caller().jarvis.askText({ question: "allowed" })
    ).resolves.toMatchObject({ success: true });
  });
});
