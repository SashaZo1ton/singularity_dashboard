import type { NewsArticle } from "../drizzle/schema";
import { getNews } from "./newsParser";

/** A story the assistant may talk about. */
export type AssistantStory = Pick<
  NewsArticle,
  "title" | "source" | "url" | "publishedAt" | "aiSummary" | "summary"
>;

const DAYS = 14;
const MAX_STORIES = 15;
const MIN_RELEVANCE = 50;

/**
 * The most relevant recent stories from the site's own feed. Without a database
 * the assistant still answers, only without news.
 */
export async function loadAssistantNews(): Promise<AssistantStory[]> {
  try {
    return await getNews({
      hoursAgo: DAYS * 24,
      sortBy: "relevance",
      minRelevance: MIN_RELEVANCE,
      limit: MAX_STORIES,
    });
  } catch (error) {
    console.error("[Assistant] Answering without news:", error);
    return [];
  }
}

/** Stories as numbered prompt lines; the numbers are what answers cite. */
export function formatStories(stories: readonly AssistantStory[]): string {
  return stories
    .map((story, i) => {
      const date = story.publishedAt?.toISOString().slice(0, 10) ?? "undated";
      const summary = (story.aiSummary || story.summary || "").slice(0, 300);
      return `[${i + 1}] ${date}, ${story.source}: ${story.title}. ${summary}`
        .replace(/\s+/g, " ")
        .trim();
    })
    .join("\n");
}

const CITATION = /\s*\[(\d+(?:\s*,\s*\d+)*)\]/g;

/**
 * Takes the [n] marks out of an answer, since it is read aloud, and returns the
 * stories they point to. Numbers that match no story are dropped.
 */
export function extractSources(
  answer: string,
  stories: readonly AssistantStory[]
): { text: string; sources: { title: string; url: string }[] } {
  const cited = new Set<AssistantStory>();
  const text = answer.replace(CITATION, (_mark, numbers: string) => {
    for (const number of numbers.split(",")) {
      const story = stories[Number(number) - 1];
      if (story && /^https?:\/\//i.test(story.url)) cited.add(story);
    }
    return "";
  });
  return {
    text: text.trim(),
    sources: [...cited].map(({ title, url }) => ({ title, url })),
  };
}
