import { and, desc, eq, inArray } from "drizzle-orm";
import { getDb } from "./db";
import { newsArticles, newsBookmarks } from "../drizzle/schema";

/** A bookmark is private to the authenticated user who created it. */
export async function listBookmarkArticleIds(
  userId: number
): Promise<number[]> {
  const db = await getDb();
  if (!db) return [];

  const rows = await db
    .select({ articleId: newsBookmarks.articleId })
    .from(newsBookmarks)
    .where(eq(newsBookmarks.userId, userId));

  return rows.map(row => row.articleId);
}

/** Save an article for later. Returns false when the article does not exist. */
export async function addBookmark(
  userId: number,
  articleId: number
): Promise<boolean> {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");

  const article = await db
    .select({ id: newsArticles.id })
    .from(newsArticles)
    .where(eq(newsArticles.id, articleId))
    .limit(1);

  if (article.length === 0) return false;

  await db
    .insert(newsBookmarks)
    .values({ userId, articleId })
    .onDuplicateKeyUpdate({ set: { articleId } });

  return true;
}

/** Remove an article from the user's personal reading list. */
export async function removeBookmark(
  userId: number,
  articleId: number
): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");

  await db
    .delete(newsBookmarks)
    .where(
      and(
        eq(newsBookmarks.userId, userId),
        eq(newsBookmarks.articleId, articleId)
      )
    );
}

/** Return bookmarked article IDs that still exist in the news cache. */
export async function pruneMissingBookmarks(userId: number): Promise<number> {
  const db = await getDb();
  if (!db) return 0;

  const bookmarkIds = await listBookmarkArticleIds(userId);
  if (bookmarkIds.length === 0) return 0;

  const liveArticles = await db
    .select({ id: newsArticles.id })
    .from(newsArticles)
    .where(inArray(newsArticles.id, bookmarkIds));
  const liveIds = new Set(liveArticles.map(article => article.id));
  const staleIds = bookmarkIds.filter(id => !liveIds.has(id));

  if (staleIds.length === 0) return 0;

  await db
    .delete(newsBookmarks)
    .where(
      and(
        eq(newsBookmarks.userId, userId),
        inArray(newsBookmarks.articleId, staleIds)
      )
    );

  return staleIds.length;
}

/** Return the user's saved articles newest bookmark first. */
export async function listBookmarkedArticles(userId: number, limit: number) {
  const db = await getDb();
  if (!db) return [];

  return db
    .select({
      id: newsArticles.id,
      sourceId: newsArticles.sourceId,
      source: newsArticles.source,
      category: newsArticles.category,
      title: newsArticles.title,
      summary: newsArticles.summary,
      url: newsArticles.url,
      author: newsArticles.author,
      publishedAt: newsArticles.publishedAt,
      imageUrl: newsArticles.imageUrl,
      isFeatured: newsArticles.isFeatured,
      fetchedAt: newsArticles.fetchedAt,
      relevanceScore: newsArticles.relevanceScore,
      aiSummary: newsArticles.aiSummary,
      llmEnriched: newsArticles.llmEnriched,
      sourceTier: newsArticles.sourceTier,
      bookmarkedAt: newsBookmarks.createdAt,
    })
    .from(newsBookmarks)
    .innerJoin(newsArticles, eq(newsBookmarks.articleId, newsArticles.id))
    .where(eq(newsBookmarks.userId, userId))
    .orderBy(desc(newsBookmarks.createdAt))
    .limit(limit);
}
