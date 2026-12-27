import { afterEach, describe, expect, it, vi } from "vitest";
import { ENV } from "./env";
import { synthesizeSpeech } from "./textToSpeech";

const request = {
  text: "Привет",
  language: "ru-RU",
  voice: "Sulafat",
} as const;

afterEach(() => {
  vi.unstubAllGlobals();
  ENV.googleTtsApiKey = "";
});

describe("synthesizeSpeech", () => {
  it("asks for the voice in the answer's language", async () => {
    ENV.googleTtsApiKey = "test-key";
    const fetchMock = vi.fn(async (_url: string, _init: RequestInit) =>
      Response.json({ audioContent: "bXAz" })
    );
    vi.stubGlobal("fetch", fetchMock);

    expect(await synthesizeSpeech(request)).toBe("bXAz");
    const [url, init] = fetchMock.mock.calls[0];
    // The key belongs in a header: URLs end up in logs.
    expect(url).not.toContain("test-key");
    expect(JSON.parse(init.body as string)).toEqual({
      input: { text: "Привет" },
      voice: { languageCode: "ru-RU", name: "ru-RU-Chirp3-HD-Sulafat" },
      audioConfig: { audioEncoding: "MP3" },
    });

    await synthesizeSpeech({ ...request, language: "zh-CN" });
    expect(fetchMock.mock.calls[1][1].body).toContain("cmn-CN-Chirp3-HD");
  });

  it("fails without a key, without calling Google", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    await expect(synthesizeSpeech(request)).rejects.toThrow("not set");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("fails when Google refuses", async () => {
    ENV.googleTtsApiKey = "test-key";
    vi.stubGlobal("fetch", async () => new Response("no", { status: 403 }));
    await expect(synthesizeSpeech(request)).rejects.toThrow("403");
  });
});
