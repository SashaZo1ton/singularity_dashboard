import { describe, expect, it } from "vitest";
import {
  extractSources,
  formatStories,
  type AssistantStory,
} from "./assistantNews";
import { buildJarvisSystemPrompt } from "./jarvisPrompt";

const story = (
  n: number,
  url = `https://example.com/${n}`
): AssistantStory => ({
  title: `Story ${n}`,
  source: "nature",
  url,
  publishedAt: new Date("2026-12-20T00:00:00Z"),
  aiSummary: "A summary\nin two lines.",
  summary: null,
});

describe("assistant news", () => {
  it("numbers stories, one per line", () => {
    expect(formatStories([story(1), story(2)])).toBe(
      "[1] 2026-12-20, nature: Story 1. A summary in two lines.\n" +
        "[2] 2026-12-20, nature: Story 2. A summary in two lines."
    );
  });

  it("removes citation marks and returns each cited story once", () => {
    const stories = [story(1), story(2), story(3, "javascript:alert(1)")];
    expect(
      extractSources(
        "Nature reports it [2]. Also [1, 2], [3] and [9].",
        stories
      )
    ).toEqual({
      text: "Nature reports it. Also, and.",
      sources: [
        { title: "Story 2", url: "https://example.com/2" },
        { title: "Story 1", url: "https://example.com/1" },
      ],
    });
  });

  it("tells the model when there is no news", () => {
    expect(buildJarvisSystemPrompt()).toContain("No recent news is available");
    const prompt = buildJarvisSystemPrompt(
      new Date(),
      undefined,
      undefined,
      [],
      [story(1)]
    );
    expect(prompt).toContain("[1] 2026-12-20, nature: Story 1");
    expect(prompt).not.toContain("No recent news is available");
  });
});
