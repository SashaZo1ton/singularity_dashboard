import {
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
  boolean,
  json,
} from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * News articles table for caching parsed news from authoritative sources
 */
export const newsArticles = mysqlTable("news_articles", {
  id: int("id").autoincrement().primaryKey(),
  /** Unique identifier from source (URL hash or article ID) */
  sourceId: varchar("sourceId", { length: 128 }).notNull().unique(),
  /** Source name: nature, science, arxiv, mit_tech_review, ieee, reuters, wired */
  source: varchar("source", { length: 64 }).notNull(),
  /** Category: ai, quantum, robotics, fusion, compute, general */
  category: mysqlEnum("category", [
    "ai",
    "quantum",
    "robotics",
    "fusion",
    "compute",
    "cybersecurity",
    "general",
  ])
    .default("general")
    .notNull(),
  /** Article title */
  title: varchar("title", { length: 512 }).notNull(),
  /** Article summary/description */
  summary: text("summary"),
  /** Original article URL */
  url: varchar("url", { length: 1024 }).notNull(),
  /** Author name(s) */
  author: varchar("author", { length: 512 }),
  /** Publication date from source */
  publishedAt: timestamp("publishedAt"),
  /** Image URL if available */
  imageUrl: varchar("imageUrl", { length: 1024 }),
  /** Whether article is featured/highlighted */
  isFeatured: boolean("isFeatured").default(false).notNull(),
  /** Whether this article triggered a breakthrough alert */
  isBreakthrough: boolean("isBreakthrough").default(false).notNull(),
  /** Breakthrough score (0-100) based on keyword matching */
  breakthroughScore: int("breakthroughScore").default(0).notNull(),
  /**
   * Whether the breakthrough detector has examined this article.
   *
   * Kept separate from `breakthroughScore` deliberately: the scanner used to
   * treat score = 0 as "not yet analysed", but an article that scores 0 is
   * written back with score 0 and so stayed in the queue forever. With tens of
   * thousands of such rows the scanner re-processed the same batch on every run
   * and newly fetched articles were never reached.
   */
  isAnalyzed: boolean("isAnalyzed").default(false).notNull(),
  /** LLM-assigned relevance score (0-100): how relevant to singularity topics */
  relevanceScore: int("relevanceScore").default(0).notNull(),
  /** LLM-generated one-sentence summary in English */
  aiSummary: text("aiSummary"),
  /** Whether LLM enrichment has been applied */
  llmEnriched: boolean("llmEnriched").default(false).notNull(),
  /** Source credibility tier: 1=Lab blogs/Nature, 2=Quanta/MIT, 3=Wired/Ars, 4=General */
  sourceTier: int("sourceTier").default(3).notNull(),
  /** When we fetched this article */
  fetchedAt: timestamp("fetchedAt").defaultNow().notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type NewsArticle = typeof newsArticles.$inferSelect;
export type InsertNewsArticle = typeof newsArticles.$inferInsert;

/**
 * Breakthrough alerts table for tracking detected breakthrough news
 */
export const breakthroughAlerts = mysqlTable("breakthrough_alerts", {
  id: int("id").autoincrement().primaryKey(),
  /** Reference to the news article */
  articleId: int("articleId").notNull(),
  /** Alert severity: low, medium, high, critical */
  severity: mysqlEnum("severity", ["low", "medium", "high", "critical"])
    .default("medium")
    .notNull(),
  /** Category of the breakthrough */
  category: mysqlEnum("category", [
    "ai",
    "quantum",
    "robotics",
    "fusion",
    "compute",
    "cybersecurity",
    "general",
  ])
    .default("general")
    .notNull(),
  /** Matched keywords that triggered the alert */
  matchedKeywords: json("matchedKeywords").$type<string[]>().notNull(),
  /** Breakthrough score (0-100) */
  score: int("score").default(0).notNull(),
  /** Alert title (generated from article) */
  title: varchar("title", { length: 512 }).notNull(),
  /** Alert summary */
  summary: text("summary"),
  /** Original article URL */
  articleUrl: varchar("articleUrl", { length: 1024 }).notNull(),
  /** Whether notification was sent to owner */
  notificationSent: boolean("notificationSent").default(false).notNull(),
  /** Whether alert has been acknowledged/read */
  isAcknowledged: boolean("isAcknowledged").default(false).notNull(),
  /** When the alert was triggered */
  triggeredAt: timestamp("triggeredAt").defaultNow().notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type BreakthroughAlert = typeof breakthroughAlerts.$inferSelect;
export type InsertBreakthroughAlert = typeof breakthroughAlerts.$inferInsert;

/**
 * Alert settings table for configuring notification preferences
 */
export const alertSettings = mysqlTable("alert_settings", {
  id: int("id").autoincrement().primaryKey(),
  /** Setting key */
  key: varchar("key", { length: 64 }).notNull().unique(),
  /** Setting value (JSON) */
  value: json("value").$type<unknown>().notNull(),
  /** Description of the setting */
  description: text("description"),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type AlertSetting = typeof alertSettings.$inferSelect;
export type InsertAlertSetting = typeof alertSettings.$inferInsert;
