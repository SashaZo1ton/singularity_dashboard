import { describe, it, expect, vi, beforeEach } from "vitest";
import { invokeGemini } from "./_core/gemini";
import type { InvokeParams } from "./_core/llm";

// Mock fetch globally
global.fetch = vi.fn();

describe("Gemini API Integration", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should successfully invoke Gemini 3 Flash model", async () => {
    const mockResponse = {
      id: "test-id",
      created: Date.now(),
      model: "gemini-3.0-flash-latest",
      choices: [
        {
          index: 0,
          message: {
            role: "assistant" as const,
            content: "Test response from Gemini",
          },
          finish_reason: "stop",
        },
      ],
      usage: {
        prompt_tokens: 10,
        completion_tokens: 20,
        total_tokens: 30,
      },
    };

    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      ok: true,
      json: async () => mockResponse,
    } as Response);

    const params: InvokeParams = {
      messages: [
        { role: "system", content: "You are JARVIS" },
        { role: "user", content: "What is the current SRI?" },
      ],
    };

    const result = await invokeGemini(params);

    expect(result).toEqual(mockResponse);
    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining("/v1/chat/completions"),
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({
          "content-type": "application/json",
          authorization: expect.stringContaining("Bearer"),
        }),
        body: expect.stringContaining("gemini-3.0-flash-latest"),
      })
    );
  });

  it("should handle API errors gracefully", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      ok: false,
      status: 500,
      statusText: "Internal Server Error",
      text: async () => "API Error",
    } as Response);

    const params: InvokeParams = {
      messages: [{ role: "user", content: "Test" }],
    };

    await expect(invokeGemini(params)).rejects.toThrow("Gemini invoke failed");
  });

  it("should use correct model name for Gemini 3 Flash", async () => {
    const mockResponse = {
      id: "test-id",
      created: Date.now(),
      model: "gemini-3.0-flash-latest",
      choices: [
        {
          index: 0,
          message: {
            role: "assistant" as const,
            content: "Response",
          },
          finish_reason: "stop",
        },
      ],
    };

    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      ok: true,
      json: async () => mockResponse,
    } as Response);

    const params: InvokeParams = {
      messages: [{ role: "user", content: "Test" }],
    };

    await invokeGemini(params);

    const fetchCall = (global.fetch as ReturnType<typeof vi.fn>).mock.calls[0];
    const body = JSON.parse(fetchCall[1].body);

    expect(body.model).toBe("gemini-3.0-flash-latest");
    expect(body.max_tokens).toBe(8192);
    expect(body.temperature).toBe(0.7);
  });
});
