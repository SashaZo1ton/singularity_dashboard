import path from "node:path";
import { eq } from "drizzle-orm";
import { drizzle, type MySql2Database } from "drizzle-orm/mysql2";
import { migrate } from "drizzle-orm/mysql2/migrator";
import mysql from "mysql2/promise";
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

/**
 * Collection, scoring and alerts against a real MySQL. Runs when
 * TEST_DATABASE_URL is set, as it is in CI, in a database of its own
 * (`news_pipeline_test`) on that server.
 */
const { databaseUrl } = vi.hoisted(() => {
  if (!process.env.TEST_DATABASE_URL) return { databaseUrl: "" };
  const url = new URL(process.env.TEST_DATABASE_URL);
  url.pathname = "/news_pipeline_test";
  process.env.DATABASE_URL = url.toString();
  return { databaseUrl: url.toString() };
});

vi.mock("./_core/llm", () => ({ invokeLLM: vi.fn() }));

import {
  alertSettings,
  breakthroughAlerts,
  newsArticles,
} from "../drizzle/schema";
import { invokeLLM } from "./_core/llm";
import { scanForBreakthroughs } from "./breakthroughDetector";
import { runQuickRefresh } from "./dailyUpdate";
import { enrichNewArticles } from "./newsEnricher";
import { fetchAllNews, getNews } from "./newsParser";
import {
  claimCollection,
  claimNewsAiCall,
  NEWS_AI_CALLS_PER_DAY,
  releaseCollection,
} from "./pipelineState";

const DAY = 24 * 60 * 60 * 1000;
const daysAgo = (days: number) => new Date(Date.now() - days * DAY);

const row = (n: number, publishedAt: Date, title = `Article ${n}`) => ({
  sourceId: `s${n}`,
  source: "openai",
  category: "ai" as const,
  title,
  url: `https://x.test/${n}`,
  publishedAt,
});

/** Answers for every article in the prompt, as the real service does. */
const answerAll = async (params: Parameters<typeof invokeLLM>[0]) => {
  const prompt = String(params.messages[1].content);
  const enrichments = Array.from(prompt.matchAll(/ID:(\d+)/g)).map(m => ({
    id: Number(m[1]),
    relevanceScore: 70,
    aiSummary: "Short summary",
    category: "ai",
  }));
  return {
    choices: [{ message: { content: JSON.stringify({ enrichments }) } }],
  } as unknown as Awaited<ReturnType<typeof invokeLLM>>;
};

describe.skipIf(!databaseUrl)("news pipeline with a database", () => {
  let db: MySql2Database;

  beforeAll(async () => {
    const admin = await mysql.createConnection(process.env.TEST_DATABASE_URL!);
    await admin.query("CREATE DATABASE IF NOT EXISTS news_pipeline_test");
    await admin.end();
    db = drizzle(databaseUrl);
    await migrate(db, {
      migrationsFolder: path.resolve(import.meta.dirname, "../drizzle"),
    });
  }, 60_000);

  beforeEach(async () => {
    vi.mocked(invokeLLM).mockReset();
    await db.delete(breakthroughAlerts);
    await db.delete(newsArticles);
    await db.delete(alertSettings);
  });

  afterEach(() => vi.unstubAllGlobals());

  const serveFeed = (title: string) =>
    vi.stubGlobal("fetch", async (url: string) =>
      url.includes("openai.com")
        ? new Response(`<rss><channel><item><title>${title}</title>
            <link>https://openai.com/a</link>
            <pubDate>${daysAgo(1).toUTCString()}</pubDate></item></channel></rss>`)
        : new Response("", { status: 503 })
    );

  it("adds an article once and refreshes a corrected title", async () => {
    serveFeed("A new modle");
    expect(await fetchAllNews()).toEqual({ added: 1, updated: 0, errors: 0 });
    await db.update(newsArticles).set({ llmEnriched: true });

    serveFeed("A new model");
    expect(await fetchAllNews()).toEqual({ added: 0, updated: 1, errors: 0 });

    const stored = await db.select().from(newsArticles);
    expect(stored).toHaveLength(1);
    expect(stored[0].title).toBe("A new model");
    expect(stored[0].llmEnriched).toBe(true);
  });

  it("lets the next refresh run when no feed could be read", async () => {
    vi.stubGlobal("fetch", async () => {
      throw new Error("The operation was aborted due to timeout");
    });
    expect((await runQuickRefresh()).error).toMatch(
      /^No news feed could be read \((\d+) of \1 failed: The operation was aborted due to timeout\)$/
    );

    serveFeed("A new model");
    expect(await runQuickRefresh()).toMatchObject({
      articlesAdded: 1,
      error: null,
    });
    expect(await runQuickRefresh()).toMatchObject({ skipped: true });
    // A window that has passed runs again, as a scheduled call does.
    expect((await runQuickRefresh(0)).skipped).toBeUndefined();
  });

  it("scores the newest articles first and skips those off the feed", async () => {
    await db
      .insert(newsArticles)
      .values([
        row(1, daysAgo(200)),
        ...Array.from({ length: 6 }, (_, i) => row(i + 2, daysAgo(10 - i))),
      ]);
    vi.mocked(invokeLLM).mockImplementation(answerAll);

    expect(await enrichNewArticles(5)).toEqual({ enriched: 5, errors: 0 });
    const waiting = async () =>
      (
        await db
          .select()
          .from(newsArticles)
          .where(eq(newsArticles.llmEnriched, false))
      ).map(a => a.sourceId);
    expect(await waiting()).toEqual(["s1", "s2"]);

    await enrichNewArticles(5);
    expect(await waiting()).toEqual(["s1"]);
  });

  it("keeps articles queued when the LLM fails, and stops calling it", async () => {
    await db
      .insert(newsArticles)
      .values(Array.from({ length: 20 }, (_, i) => row(i, daysAgo(1))));
    vi.mocked(invokeLLM).mockRejectedValue(new Error("LLM down"));

    expect((await enrichNewArticles(20)).enriched).toBe(0);
    expect(invokeLLM).toHaveBeenCalledTimes(2);
    const stored = await db.select().from(newsArticles);
    expect(stored.every(a => !a.llmEnriched && a.category === "ai")).toBe(true);
  });

  it("scores old articles without announcing them as today's news", async () => {
    await db
      .insert(newsArticles)
      .values([
        row(1, daysAgo(200), "A historic breakthrough"),
        row(2, daysAgo(1), "Another historic breakthrough"),
      ]);
    expect((await scanForBreakthroughs()).scanned).toBe(2);

    const alerts = await db.select().from(breakthroughAlerts);
    expect(alerts.map(a => a.title)).toEqual(["Another historic breakthrough"]);
    const stored = await db.select().from(newsArticles);
    expect(stored.every(a => a.isAnalyzed && a.breakthroughScore === 60)).toBe(
      true
    );
  });

  it("does not list stored articles of retired sources", async () => {
    await db
      .insert(newsArticles)
      .values([
        row(1, daysAgo(1)),
        { ...row(2, daysAgo(1)), source: "science" },
      ]);
    expect((await getNews()).map(a => a.sourceId)).toEqual(["s1"]);
  });

  it("spends no more LLM calls a day than allowed", async () => {
    await db
      .insert(newsArticles)
      .values(Array.from({ length: 30 }, (_, i) => row(i, daysAgo(1))));
    vi.mocked(invokeLLM).mockImplementation(answerAll);

    await enrichNewArticles(30);
    await enrichNewArticles(30);
    expect(invokeLLM).toHaveBeenCalledTimes(NEWS_AI_CALLS_PER_DAY);
  });

  it("does not spend LLM calls on retired sources", async () => {
    await db
      .insert(newsArticles)
      .values({ ...row(1, daysAgo(1)), source: "science" });
    await enrichNewArticles(5);
    expect(invokeLLM).not.toHaveBeenCalled();
  });

  it("renews the allowance the next day, even for simultaneous claims", async () => {
    const claims = (day: string) =>
      Promise.all(
        Array.from({ length: 8 }, () =>
          claimNewsAiCall(new Date(`${day}T23:00:00Z`))
        )
      ).then(all => all.filter(Boolean).length);
    expect(await claims("2026-12-27")).toBe(NEWS_AI_CALLS_PER_DAY);
    expect(await claims("2026-12-28")).toBe(NEWS_AI_CALLS_PER_DAY);
  });

  it("lets one collection start per window, and a failed one retry", async () => {
    const window = 48 * 60 * 1000;
    const at = (minutes: number) =>
      new Date(Date.UTC(2026, 11, 27, 0, minutes));
    const first = await Promise.all(
      Array.from({ length: 4 }, () => claimCollection(window, at(0)))
    );
    expect(first.filter(Boolean)).toHaveLength(1);
    expect(await claimCollection(window, at(47))).toBe(false);
    expect(await claimCollection(window, at(60))).toBe(true);

    await releaseCollection();
    expect(await claimCollection(window, at(61))).toBe(true);
  });
});
