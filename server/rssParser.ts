import crypto from "crypto";
import type { NewsCategory } from "@shared/categories";
import {
  isNoiseArticle,
  isRelevantToFeedCategory,
  resolveCategory,
} from "./newsClassifier";

/**
 * RSS/Atom parsing.
 *
 * Deliberately regex-based rather than a full XML parser: the feeds we consume
 * are well-formed enough, and this avoids a dependency for what amounts to
 * pulling six fields out of each item. Extracted from newsParser so it can be
 * tested against fixture XML — it is the most failure-prone code in the
 * pipeline and previously had no coverage.
 */

export interface ParsedArticle {
  sourceId: string;
  source: string;
  category: NewsCategory;
  title: string;
  summary: string | null;
  url: string;
  author: string | null;
  publishedAt: Date;
  imageUrl: string | null;
}

/** Items taken per feed. arXiv posts hundreds a day and would swamp the feed. */
const MAX_ITEMS_DEFAULT = 15;
const MAX_ITEMS_ARXIV = 10;

const SUMMARY_MAX_CHARS = 500;
const AUTHOR_MAX_CHARS = 500;

/** Stable identity for an article, used for de-duplication across refreshes. */
export function generateSourceId(url: string): string {
  return crypto.createHash("md5").update(url).digest("hex");
}

function firstMatch(item: string, patterns: RegExp[]): string | undefined {
  for (const pattern of patterns) {
    const match = item.match(pattern);
    if (match?.[1]) return match[1];
  }
  return undefined;
}

function stripMarkup(value: string): string {
  return value.replace(/<[^>]+>/g, "");
}

/** Decode the handful of entities that actually show up in these feeds. */
function decodeEntities(value: string): string {
  return (
    value
      .replace(/&#8217;/g, "'")
      .replace(/&#8216;/g, "'")
      .replace(/&#8211;/g, "–")
      .replace(/&#8212;/g, "—")
      .replace(/&quot;/g, '"')
      .replace(/&apos;/g, "'")
      .replace(/&nbsp;/g, " ")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      // Ampersand last, so the replacements above cannot be double-decoded.
      .replace(/&amp;/g, "&")
  );
}

export function parseRSSXML(
  xml: string,
  sourceId: string,
  feedCategory: NewsCategory
): ParsedArticle[] {
  const articles: ParsedArticle[] = [];

  // RSS uses <item>, Atom uses <entry>.
  const items =
    xml.match(/<item[^>]*>[\s\S]*?<\/item>/gi) ??
    xml.match(/<entry[^>]*>[\s\S]*?<\/entry>/gi) ??
    [];

  const maxItems = sourceId.includes("arxiv")
    ? MAX_ITEMS_ARXIV
    : MAX_ITEMS_DEFAULT;

  for (const item of items.slice(0, maxItems)) {
    try {
      const rawTitle = firstMatch(item, [
        /<title[^>]*>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/title>/i,
      ]);
      const title = rawTitle
        ? decodeEntities(stripMarkup(rawTitle.trim())).trim()
        : "";

      const rawUrl = firstMatch(item, [
        /<link[^>]*>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/link>/i,
        /<link[^>]*href="([^"]+)"/i,
        /<id[^>]*>([\s\S]*?)<\/id>/i,
      ]);
      const url = rawUrl ? decodeEntities(rawUrl.trim()) : "";

      if (!title || !url) continue;

      const rawSummary = firstMatch(item, [
        /<description[^>]*>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/description>/i,
        /<summary[^>]*>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/summary>/i,
        /<content[^>]*>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/content>/i,
      ]);
      const summary = rawSummary
        ? decodeEntities(stripMarkup(rawSummary.trim()))
            .trim()
            .substring(0, SUMMARY_MAX_CHARS)
        : "";

      if (isNoiseArticle(title, summary)) continue;
      if (!isRelevantToFeedCategory(feedCategory, title, summary)) continue;

      const rawDate = firstMatch(item, [
        /<pubDate[^>]*>([\s\S]*?)<\/pubDate>/i,
        /<published[^>]*>([\s\S]*?)<\/published>/i,
        /<updated[^>]*>([\s\S]*?)<\/updated>/i,
        /<dc:date[^>]*>([\s\S]*?)<\/dc:date>/i,
      ]);
      const parsedDate = rawDate ? new Date(rawDate.trim()) : new Date();
      const publishedAt = Number.isNaN(parsedDate.getTime())
        ? new Date()
        : parsedDate;

      const rawAuthor = firstMatch(item, [
        /<author[^>]*>(?:<name>)?([\s\S]*?)(?:<\/name>)?<\/author>/i,
        /<dc:creator[^>]*>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/dc:creator>/i,
      ]);
      const author = rawAuthor
        ? decodeEntities(stripMarkup(rawAuthor.trim()))
            .trim()
            .substring(0, AUTHOR_MAX_CHARS) || null
        : null;

      const imageUrl =
        firstMatch(item, [
          /<media:thumbnail[^>]*url="([^"]+)"/i,
          /<enclosure[^>]*url="([^"]+)"[^>]*type="image/i,
          /<media:content[^>]*url="([^"]+)"/i,
        ]) ?? null;

      articles.push({
        sourceId: generateSourceId(url),
        source: sourceId,
        category: resolveCategory(feedCategory, title, summary),
        title,
        summary: summary || null,
        url,
        author,
        publishedAt,
        imageUrl,
      });
    } catch (error) {
      console.error("[RSS] Failed to parse item:", error);
    }
  }

  return articles;
}
