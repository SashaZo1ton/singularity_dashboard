import {
  double,
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
  boolean,
  json,
  index,
  uniqueIndex,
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
  /**
   * Paid access granted by hand (a gift, a tester). Never written by billing,
   * so an expired subscription cannot leave access open through this column.
   * Read it through `resolvePlan` in server/plan.ts, not directly.
   */
  manualPaidAccess: boolean("manualPaidAccess").default(false).notNull(),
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

/** A private read-later list, scoped to the user who saved each article. */
export const newsBookmarks = mysqlTable(
  "news_bookmarks",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("userId").notNull(),
    articleId: int("articleId").notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => ({
    userIndex: index("news_bookmarks_user_idx").on(table.userId),
    articleIndex: index("news_bookmarks_article_idx").on(table.articleId),
    userArticleUnique: uniqueIndex("news_bookmarks_user_article_uq").on(
      table.userId,
      table.articleId
    ),
  })
);

export type NewsBookmark = typeof newsBookmarks.$inferSelect;
export type InsertNewsBookmark = typeof newsBookmarks.$inferInsert;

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

/**
 * Automatically ingested metric values.
 *
 * The compiled-in numbers in `shared/sri.ts` are the fallback and the record of
 * what a human last verified; rows here override them when an automated source
 * has produced a value that passed validation. Keeping both means a broken or
 * disabled source degrades to the vouched-for number rather than to nothing.
 *
 * One row per metric — the current value. History lives in `metric_readings`.
 */
export const metricValues = mysqlTable("metric_values", {
  id: int("id").autoincrement().primaryKey(),
  /** Matches MetricId in shared/sri.ts. */
  metricId: varchar("metricId", { length: 64 }).notNull().unique(),
  /** Validated value, in the metric's own unit. */
  value: double("value").notNull(),
  /** Publisher the value came from, for provenance display. */
  source: varchar("source", { length: 128 }).notNull(),
  /** URL fetched, so a suspicious value can be traced back. */
  sourceUrl: varchar("sourceUrl", { length: 1024 }).notNull(),
  /**
   * How the value got here.
   *
   * Only an automated reading is machine-verified, and only machine
   * verification upgrades a metric's provenance to "measured". Storing this
   * explicitly rather than inferring it from `source` keeps that distinction
   * from resting on a string comparison against a publisher name.
   */
  entryKind: mysqlEnum("entryKind", ["automated", "manual"])
    .default("automated")
    .notNull(),
  /** Who entered a manual value; null for automated readings. */
  enteredBy: varchar("enteredBy", { length: 128 }),
  /** Optional note from the owner explaining a manual entry. */
  note: varchar("note", { length: 512 }),
  /** When the value was successfully fetched and accepted. */
  fetchedAt: timestamp("fetchedAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type MetricValue = typeof metricValues.$inferSelect;
export type InsertMetricValue = typeof metricValues.$inferInsert;

/**
 * Append-only log of every ingestion attempt, accepted or rejected.
 *
 * Rejections are the interesting rows: a source that starts failing validation
 * is how a silently redesigned page announces itself.
 */
export const metricReadings = mysqlTable(
  "metric_readings",
  {
    id: int("id").autoincrement().primaryKey(),
    metricId: varchar("metricId", { length: 64 }).notNull(),
    /** Raw extracted number before scaling; null when extraction itself failed. */
    rawValue: double("rawValue"),
    /** Post-scale value, null unless the reading was accepted. */
    value: double("value"),
    accepted: boolean("accepted").default(false).notNull(),
    /** Why a reading was rejected, or the failure that prevented one. */
    reason: text("reason"),
    source: varchar("source", { length: 128 }).notNull(),
    attemptedAt: timestamp("attemptedAt").defaultNow().notNull(),
  },
  table => [
    index("metric_readings_metric_attempted_idx").on(
      table.metricId,
      table.attemptedAt
    ),
  ]
);

export type MetricReading = typeof metricReadings.$inferSelect;
export type InsertMetricReading = typeof metricReadings.$inferInsert;

/**
 * Recorded index values, one per scheduled run.
 *
 * The compiled-in `HISTORICAL_SRI` series is a reconstruction — the index did
 * not exist before this dashboard, so those points estimate what today's
 * formula would have produced. Every scheduled run now records what the index
 * actually was, so that invented prefix is progressively replaced by observed
 * data and the projection stops resting on guesswork.
 */
export const sriSnapshots = mysqlTable("sri_snapshots", {
  id: int("id").autoincrement().primaryKey(),
  /** Date of the observation. One row per day; re-running a day overwrites it. */
  observedOn: varchar("observedOn", { length: 10 }).notNull().unique(),
  /** Index value, 0-100. */
  sri: double("sri").notNull(),
  /** ± percentage points, from the confidence model. */
  uncertainty: double("uncertainty").notNull(),
  /** Share of index weight carried by measured inputs at the time, 0-1. */
  dataQuality: double("dataQuality").notNull(),
  /** How many metrics were served by automated sources at the time. */
  automatedMetrics: int("automatedMetrics").default(0).notNull(),
  recordedAt: timestamp("recordedAt").defaultNow().notNull(),
});

export type SRISnapshot = typeof sriSnapshots.$inferSelect;
export type InsertSRISnapshot = typeof sriSnapshots.$inferInsert;

/**
 * Paid subscriptions, as last reported by the payment provider.
 *
 * The provider owns this state; rows are written from its signed webhooks (see
 * `server/billing/`), never from the browser. Whether a user may use paid
 * features is derived from these columns on every check and is not stored
 * anywhere else, so access ends when the paid period does, even if the
 * provider's final event never arrives.
 */
export const subscriptions = mysqlTable(
  "subscriptions",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("userId").notNull(),
    /**
     * Payment provider including its environment, e.g. "polar_sandbox". Test
     * purchases therefore never count once the app runs against live payments.
     */
    provider: varchar("provider", { length: 32 }).notNull(),
    providerSubscriptionId: varchar("providerSubscriptionId", {
      length: 128,
    }).notNull(),
    interval: mysqlEnum("interval", ["month", "year"]).notNull(),
    status: mysqlEnum("status", [
      "pending",
      "active",
      "past_due",
      "ended",
    ]).notNull(),
    /** End of the period the customer has been billed for. */
    currentPeriodEnd: timestamp("currentPeriodEnd").notNull(),
    /** Cancelled by the customer: stays usable until currentPeriodEnd. */
    cancelAtPeriodEnd: boolean("cancelAtPeriodEnd").default(false).notNull(),
    /**
     * Provider timestamp of the newest event applied. Deliveries can arrive out
     * of order, and an older one must not overwrite newer state.
     */
    lastEventAt: timestamp("lastEventAt", { fsp: 3 }).notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [
    uniqueIndex("subscriptions_provider_id_unique").on(
      table.provider,
      table.providerSubscriptionId
    ),
    index("subscriptions_user_idx").on(table.userId),
  ]
);

export type Subscription = typeof subscriptions.$inferSelect;
export type InsertSubscription = typeof subscriptions.$inferInsert;

/**
 * Every payment event processed, once. The unique key is what makes a repeated
 * delivery harmless. Payloads are not kept: they carry customer details.
 */
export const paymentEvents = mysqlTable(
  "payment_events",
  {
    id: int("id").autoincrement().primaryKey(),
    provider: varchar("provider", { length: 32 }).notNull(),
    eventId: varchar("eventId", { length: 128 }).notNull(),
    type: varchar("type", { length: 64 }).notNull(),
    providerSubscriptionId: varchar("providerSubscriptionId", {
      length: 128,
    }).notNull(),
    outcome: mysqlEnum("outcome", [
      "applied",
      "stale",
      "unknown_user",
      "unknown_product",
    ]).notNull(),
    occurredAt: timestamp("occurredAt", { fsp: 3 }).notNull(),
    processedAt: timestamp("processedAt").defaultNow().notNull(),
  },
  table => [
    uniqueIndex("payment_events_provider_event_unique").on(
      table.provider,
      table.eventId
    ),
  ]
);

export type PaymentEvent = typeof paymentEvents.$inferSelect;
