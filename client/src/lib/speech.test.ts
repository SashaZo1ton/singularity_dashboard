import { describe, expect, it } from "vitest";
import { speechCode, splitSentences } from "./speech";

describe("speech helpers", () => {
  it("splits into sentences without breaking decimals or losing the tail", () => {
    expect(
      splitSentences("The index is 52.6%. Base case: 2036! Индекс растёт")
    ).toEqual(["The index is 52.6%.", "Base case: 2036!", "Индекс растёт"]);
    expect(splitSentences("  ")).toEqual([]);
  });

  it("maps the languages Whisper reports", () => {
    expect(speechCode("russian")).toBe("ru-RU");
    expect(speechCode("English")).toBe("en-US");
    expect(speechCode("klingon")).toBeUndefined();
    expect(speechCode(undefined)).toBeUndefined();
  });
});
