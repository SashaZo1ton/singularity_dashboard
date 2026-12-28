import { getDb } from "./db";
import {
  newsArticles,
  breakthroughAlerts,
  newsBookmarks,
} from "../drizzle/schema";
import { eq, desc, and, gte, inArray, sql, type SQL } from "drizzle-orm";
import { NEWS_SOURCES, listSources, getSourceTier } from "@shared/newsSources";
import type { NewsCategory } from "@shared/categories";
import { parseRSSXML, type ParsedArticle } from "./rssParser";

/**
 * RSS ingestion and the read API over the article table.
 *
 * Classification lives in `newsClassifier.ts` and XML handling in
 * `rssParser.ts`; the source list is `@shared/newsSources`. This module is
 * responsible only for fetching feeds and talking to the database.
 */

const FEED_TIMEOUT_MS = 15_000;
const USER_AGENT = "SingularityDashboard/2.0 (Research News Aggregator)";

async function fetchFeed(
  feedUrl: string,
  sourceId: string,
  feedCategory: NewsCategory,
  failures: string[]
): Promise<ParsedArticle[]> {
  try {
    const response = await fetch(feedUrl, {
      headers: {
        "User-Agent": USER_AGENT,
        Accept:
          "application/rss+xml, application/xml, text/xml, application/atom+xml, */*",
      },
      signal: AbortSignal.timeout(FEED_TIMEOUT_MS),
    });

    if (!response.ok) {
      console.warn(`[NewsParser] ${feedUrl} responded ${response.status}`);
      failures.push(`HTTP ${response.status}`);
      return [];
    }

    return parseRSSXML(await response.text(), sourceId, feedCategory);
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    console.warn(`[NewsParser] ${feedUrl} failed:`, reason);
    failures.push(reason);
    return [];
  }
}

/**
 * Fetch every configured feed and upsert the results.
 *
 * Feeds are fetched concurrently — the previous sequential loop took 28
 * round-trips of latency in series, which with a 15s timeout could exceed
 * seven minutes when several sources were slow.
 */
export async function fetchAllNews(): Promise<{
  added: number;
  updated: number;
  errors: number;
}> {
  const db = await getDb();
  if (!db) {
    console.warn("[NewsParser] Database not available");
    return { added: 0, updated: 0, errors: 1 };
  }

  const feedJobs = NEWS_SOURCES.flatMap(source =>
    source.feeds.map(feed => ({ source, feed }))
  );

  const failures: string[] = [];
  const results = await Promise.all(
    feedJobs.map(({ source, feed }) =>
      fetchFeed(feed.url, source.id, feed.category, failures)
    )
  );

  let added = 0;
  let updated = 0;
  let errors = 0;

  // Two feeds of one publisher can carry the same story; the first one wins.
  const articles = new Map<string, ParsedArticle>();
  for (const article of results.flat()) {
    if (!articles.has(article.sourceId)) {
      articles.set(article.sourceId, article);
    }
  }
  // Every feed failing at once is our problem, not theirs. Reported as a
  // failure, with the reasons, or the run would count as a collection and hold
  // back the next one.
  if (articles.size === 0) {
    const reasons = Array.from(new Set(failures)).slice(0, 5).join("; ");
    throw new Error(
      `No news feed could be read (${failures.length} of ${feedJobs.length} failed: ${reasons})`
    );
  }

  // One lookup for the whole run instead of one per article, which took over
  // two minutes and risked the process being stopped halfway.
  const sourceIds = Array.from(articles.keys());
  const existingRows = await db
    .select({
      sourceId: newsArticles.sourceId,
      title: newsArticles.title,
      summary: newsArticles.summary,
    })
    .from(newsArticles)
    .where(inArray(newsArticles.sourceId, sourceIds));
  const existing = new Map(existingRows.map(row => [row.sourceId, row]));

  if (existing.size > 0) {
    await db
      .update(newsArticles)
      .set({ fetchedAt: new Date() })
      .where(inArray(newsArticles.sourceId, Array.from(existing.keys())));
  }

  for (const article of Array.from(articles.values())) {
    try {
      const stored = existing.get(article.sourceId);

      if (!stored) {
        await db.insert(newsArticles).values({
          ...article,
          sourceTier: getSourceTier(article.source),
          isFeatured: false,
          fetchedAt: new Date(),
        });
        added++;
      } else {
        // Refresh mutable fields only. Notably we do not reset breakthrough or
        // enrichment state, so re-seeing an article does not re-queue analysis.
        if (
          stored.title !== article.title ||
          stored.summary !== article.summary
        ) {
          await db
            .update(newsArticles)
            .set({ title: article.title, summary: article.summary })
            .where(eq(newsArticles.sourceId, article.sourceId));
        }
        updated++;
      }
    } catch (error) {
      console.error("[NewsParser] Failed to save article:", error);
      errors++;
    }
  }

  return { added, updated, errors };
}

export interface GetNewsOptions {
  category?: NewsCategory | "all";
  source?: string;
  limit?: number;
  offset?: number;
  hoursAgo?: number;
  sortBy?: "date" | "relevance";
  minRelevance?: number;
}

export async function getNews(options: GetNewsOptions = {}) {
  const db = await getDb();
  if (!db) {
    console.warn("[NewsParser] Database not available");
    return [];
  }

  const {
    category = "all",
    source,
    limit = 50,
    offset = 0,
    // Matches the router default so the two cannot drift.
    hoursAgo = 720,
    sortBy = "date",
    minRelevance = 0,
  } = options;

  // Articles of retired sources stay stored for bookmarks but are not listed.
  const conditions: SQL[] = [
    inArray(
      newsArticles.source,
      NEWS_SOURCES.map(s => s.id)
    ),
  ];

  if (category !== "all") {
    conditions.push(eq(newsArticles.category, category));
  }
  if (source) {
    conditions.push(eq(newsArticles.source, source));
  }
  if (hoursAgo > 0) {
    conditions.push(
      gte(
        newsArticles.publishedAt,
        new Date(Date.now() - hoursAgo * 60 * 60 * 1000)
      )
    );
  }
  if (minRelevance > 0) {
    conditions.push(gte(newsArticles.relevanceScore, minRelevance));
  }

  const orderClause =
    sortBy === "relevance"
      ? [desc(newsArticles.relevanceScore), desc(newsArticles.publishedAt)]
      : [desc(newsArticles.publishedAt)];

  return db
    .select()
    .from(newsArticles)
    .where(and(...conditions))
    .orderBy(...orderClause)
    .limit(limit)
    .offset(offset);
}

export interface NewsStats {
  total: number;
  byCategory: { category: string; count: number }[];
  bySource: { source: string; count: number }[];
}

export async function getNewsStats(): Promise<NewsStats> {
  const db = await getDb();
  if (!db) {
    console.warn("[NewsParser] Database not available");
    return { total: 0, byCategory: [], bySource: [] };
  }

  const [byCategory, bySource, total] = await Promise.all([
    db
      .select({
        category: newsArticles.category,
        count: sql<number>`count(*)`,
      })
      .from(newsArticles)
      .groupBy(newsArticles.category),
    db
      .select({ source: newsArticles.source, count: sql<number>`count(*)` })
      .from(newsArticles)
      .groupBy(newsArticles.source),
    db.select({ count: sql<number>`count(*)` }).from(newsArticles),
  ]);

  return { total: total[0]?.count ?? 0, byCategory, bySource };
}

/**
 * Delete articles older than `daysOld`, plus the alerts that reference them.
 *
 * Alerts point at articles by id with no foreign key, so deleting articles on
 * their own left orphaned alert rows that the feed still rendered.
 */
export async function cleanupOldNews(daysOld: number = 30): Promise<{
  deletedArticles: number;
  deletedAlerts: number;
  deletedBookmarks: number;
}> {
  const db = await getDb();
  if (!db) {
    console.warn("[NewsParser] Database not available");
    return { deletedArticles: 0, deletedAlerts: 0, deletedBookmarks: 0 };
  }

  const cutoffDate = new Date(Date.now() - daysOld * 24 * 60 * 60 * 1000);

  const staleAlerts = await db
    .delete(breakthroughAlerts)
    .where(sql`${breakthroughAlerts.triggeredAt} < ${cutoffDate}`);

  const staleArticleRows = await db
    .select({ id: newsArticles.id })
    .from(newsArticles)
    .where(sql`${newsArticles.publishedAt} < ${cutoffDate}`);
  const staleArticleIds = staleArticleRows.map(article => article.id);
  const staleBookmarks =
    staleArticleIds.length > 0
      ? await db
          .delete(newsBookmarks)
          .where(inArray(newsBookmarks.articleId, staleArticleIds))
      : undefined;

  const staleArticles = await db
    .delete(newsArticles)
    .where(sql`${newsArticles.publishedAt} < ${cutoffDate}`);

  return {
    deletedArticles: affectedRows(staleArticles),
    deletedAlerts: affectedRows(staleAlerts),
    deletedBookmarks: staleBookmarks ? affectedRows(staleBookmarks) : 0,
  };
}

/** mysql2 returns `[ResultSetHeader, fields]`; drizzle passes that through. */
function affectedRows(result: unknown): number {
  if (Array.isArray(result)) {
    return (
      (result[0] as { affectedRows?: number } | undefined)?.affectedRows ?? 0
    );
  }
  return (result as { affectedRows?: number })?.affectedRows ?? 0;
}

export function getNewsSources() {
  return listSources();
}
