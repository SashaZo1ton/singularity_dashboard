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
  // Tags only, so "p < 0.05 and q > 1" in an abstract survives.
  return value.replace(/<!--[\s\S]*?-->|<\/?[a-z][^>]*>/gi, "");
}

const NAMED_ENTITIES: Record<string, string> = {
  quot: '"',
  apos: "'",
  nbsp: " ",
  lt: "<",
  gt: ">",
  amp: "&",
  hellip: "…",
  ndash: "–",
  mdash: "—",
  lsquo: "'",
  rsquo: "'",
  ldquo: "“",
  rdquo: "”",
  eacute: "é",
  oacute: "ó",
};

/** Decode one level of entities. A single pass, so nothing is decoded twice. */
function decodeEntities(value: string): string {
  return value.replace(
    /&(?:#(\d{1,7})|#x([\da-f]{1,6})|([a-z]+));/gi,
    (entity, decimal, hex, name) => {
      if (name) return NAMED_ENTITIES[name.toLowerCase()] ?? entity;
      const code = decimal ? parseInt(decimal, 10) : parseInt(hex, 16);
      if (code === 160) return " ";
      if (code === 8216 || code === 8217) return "'";
      return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : entity;
    }
  );
}

const CDATA = /^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/;

/** The text of an XML element, whether escaped or wrapped in CDATA. */
function elementText(raw: string): string {
  const cdata = raw.match(CDATA);
  return (cdata ? cdata[1] : raw).trim();
}

function plainTitle(raw: string): string {
  return decodeEntities(stripMarkup(elementText(raw)))
    .replace(/\s+/g, " ")
    .trim();
}

/** Descriptions hold HTML: either in CDATA, or escaped one level deeper. */
function plainSummary(raw: string): string {
  const html = CDATA.test(raw)
    ? elementText(raw)
    : decodeEntities(elementText(raw));
  return stripFeedBoilerplate(decodeEntities(stripMarkup(html))).trim();
}

/**
 * Remove text the publisher's software adds to every item. It is not about the
 * article, yet "Announce Type: new" and "appeared first on" scored points as
 * breakthrough wording.
 */
export function stripFeedBoilerplate(summary: string): string {
  return summary
    .replace(/^\s*arXiv:\S+\s+Announce Type:\s*\S+\s*(?:Abstract:\s*)?/i, "")
    .replace(
      /\s*The post\s(?:(?!The post\s)[\s\S])*\sappeared first on\s[\s\S]*$/,
      ""
    )
    .trim();
}

/** Null when the feed gives no usable date. */
function parseDate(raw: string | undefined): Date | null {
  if (!raw) return null;
  const date = new Date(elementText(raw));
  return Number.isNaN(date.getTime()) ? null : date;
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

  const now = new Date();
  let undated = 0;

  for (const item of items) {
    try {
      const rawTitle = firstMatch(item, [/<title[^>]*>([\s\S]*?)<\/title>/i]);
      const title = rawTitle ? plainTitle(rawTitle) : "";

      const rawUrl = firstMatch(item, [
        /<link[^>]*>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/link>/i,
        /<link[^>]*href="([^"]+)"/i,
        /<id[^>]*>([\s\S]*?)<\/id>/i,
      ]);
      const url = rawUrl ? decodeEntities(rawUrl.trim()) : "";

      if (!title || !url) continue;

      const rawSummary = firstMatch(item, [
        /<description[^>]*>([\s\S]*?)<\/description>/i,
        /<summary[^>]*>([\s\S]*?)<\/summary>/i,
        /<content[^>]*>([\s\S]*?)<\/content>/i,
      ]);
      const summary = rawSummary
        ? plainSummary(rawSummary).substring(0, SUMMARY_MAX_CHARS)
        : "";

      if (isNoiseArticle(title, summary)) continue;
      if (!isRelevantToFeedCategory(feedCategory, title, summary)) continue;

      const rawDate = firstMatch(item, [
        /<pubDate[^>]*>([\s\S]*?)<\/pubDate>/i,
        /<published[^>]*>([\s\S]*?)<\/published>/i,
        /<updated[^>]*>([\s\S]*?)<\/updated>/i,
        /<dc:date[^>]*>([\s\S]*?)<\/dc:date>/i,
        /<prism:publicationDate[^>]*>([\s\S]*?)<\/prism:publicationDate>/i,
        /<prism:coverDate[^>]*>([\s\S]*?)<\/prism:coverDate>/i,
      ]);
      const parsedDate = parseDate(rawDate);
      if (!parsedDate) undated++;
      // A date in the future would pin the article to the top of the feed.
      const publishedAt = parsedDate && parsedDate < now ? parsedDate : now;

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

  if (undated > 0) {
    // Without a date the time of collection is stored, which looks brand new.
    console.warn(`[RSS] ${sourceId}: ${undated} items without a usable date`);
  }

  // Not every feed lists its newest items first, so sort before cutting. The
  // sort is stable: items sharing a date keep the publisher's order.
  return articles
    .sort((a, b) => b.publishedAt.getTime() - a.publishedAt.getTime())
    .slice(0, maxItems);
}
