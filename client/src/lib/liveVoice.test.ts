import { describe, expect, it, vi } from "vitest";
import { readAloud, speechChunks } from "./liveVoice";

const soundOf = async (text: string) => new Blob([text]);

describe("speechChunks", () => {
  it("starts with one sentence, then groups them", () => {
    expect(speechChunks("One. Two. Three.")).toEqual(["One.", "Two. Three."]);
    expect(speechChunks(" ")).toEqual([]);
  });

  it("breaks up an endless sentence without losing words", () => {
    const text = "слово ".repeat(200).trim();
    const chunks = speechChunks(text);
    expect(Math.max(...chunks.map(chunk => chunk.length))).toBeLessThan(701);
    expect(chunks.join(" ")).toBe(text);
  });
});

describe("readAloud", () => {
  it("plays every piece in order", async () => {
    const played: string[] = [];
    const unread = await readAloud(
      "One. Two.",
      soundOf,
      async sound => void played.push(await sound.text()),
      new AbortController().signal
    );
    expect(played).toEqual(["One.", "Two."]);
    expect(unread).toBe("");
  });

  it("returns what is left when a piece fails", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const synthesize = async (text: string) => {
      if (text === "Two.") throw new Error("down");
      return soundOf(text);
    };
    const play = async () => undefined;
    const { signal } = new AbortController();
    expect(await readAloud("One. Two.", synthesize, play, signal)).toBe("Two.");
  });

  it("stops without handing anything over once aborted", async () => {
    const controller = new AbortController();
    const play = vi.fn(async () => controller.abort());
    expect(await readAloud("One. Two.", soundOf, play, controller.signal)).toBe(
      ""
    );
    expect(play).toHaveBeenCalledTimes(1);
  });
});
