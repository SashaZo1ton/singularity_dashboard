import { getDb } from "./db";
import {
  newsArticles,
  breakthroughAlerts,
  alertSettings,
  InsertBreakthroughAlert,
} from "../drizzle/schema";
import { eq, desc, and, gte, sql } from "drizzle-orm";
import { notifyOwner } from "./_core/notification";
import type { AlertSeverity, NewsCategory } from "@shared/categories";
import { matchKeywords } from "./keywords";
import { stripFeedBoilerplate } from "./rssParser";

// Breakthrough detection keywords with weights
const BREAKTHROUGH_KEYWORDS = {
  // High impact words (weight: 30)
  high: [
    "breakthrough",
    "revolutionary",
    "groundbreaking",
    "unprecedented",
    "world first",
    "world's first",
    "historic",
    "game-changing",
    "paradigm shift",
    "milestone",
    "landmark",
    "transformative",
  ],
  // Medium impact words (weight: 20)
  medium: [
    "record",
    "record-breaking",
    "new record",
    "surpasses",
    "exceeds",
    "achieves",
    "demonstrates",
    "proves",
    "validates",
    "confirms",
    "major advance",
    "significant progress",
    "key discovery",
    "important finding",
  ],
  // Lower impact words (weight: 10)
  low: [
    "first",
    "novel",
    "new",
    "improved",
    "enhanced",
    "advanced",
    "successful",
    "promising",
    "potential",
    "possible",
    "could lead to",
  ],
  // Category-specific high-impact terms (weight: 25)
  ai: [
    "agi",
    "artificial general intelligence",
    "superhuman",
    "human-level",
    "passes turing",
    "consciousness",
    "sentient",
    "self-improving",
    "100% accuracy",
    "surpasses human",
    "beats human",
  ],
  quantum: [
    "quantum supremacy",
    "quantum advantage",
    "error-corrected",
    "fault-tolerant",
    "1000 qubits",
    "logical qubit",
    "topological",
  ],
  robotics: [
    "humanoid",
    "autonomous",
    "self-learning",
    "general purpose robot",
    "mass production",
    "commercial deployment",
    "human-like",
  ],
  fusion: [
    "ignition",
    "net energy",
    "q factor",
    "q-factor",
    "q>1",
    "q > 1",
    "sustained fusion",
    "commercial fusion",
    "fusion power plant",
  ],
  compute: [
    "exascale",
    "zettascale",
    "yottascale",
    "petaflop",
    "exaflop",
    "moore's law",
    "quantum computing",
    "neuromorphic",
  ],
};

// Severity thresholds
const SEVERITY_THRESHOLDS = {
  critical: 80, // Score >= 80
  high: 60, // Score >= 60
  medium: 40, // Score >= 40
  low: 20, // Score >= 20
};

/**
 * Calculate breakthrough score for an article
 */
export function calculateBreakthroughScore(
  title: string,
  summary: string | null,
  category: NewsCategory
): {
  score: number;
  matchedKeywords: string[];
  severity: AlertSeverity;
} {
  // Stored rows may predate the parser stripping this text itself.
  const text = `${title} ${stripFeedBoilerplate(summary ?? "")}`;
  let score = 0;
  const matchedKeywords: string[] = [];

  // Check high impact keywords (30 points each)
  for (const keyword of matchKeywords(text, BREAKTHROUGH_KEYWORDS.high)) {
    score += 30;
    matchedKeywords.push(keyword);
  }

  // Check medium impact keywords (20 points each)
  for (const keyword of matchKeywords(text, BREAKTHROUGH_KEYWORDS.medium)) {
    score += 20;
    matchedKeywords.push(keyword);
  }

  // Check low impact keywords (10 points each)
  for (const keyword of matchKeywords(text, BREAKTHROUGH_KEYWORDS.low)) {
    score += 10;
    matchedKeywords.push(keyword);
  }

  // Check category-specific keywords (25 points each)
  const categoryKeywords =
    BREAKTHROUGH_KEYWORDS[category as keyof typeof BREAKTHROUGH_KEYWORDS];
  if (categoryKeywords && Array.isArray(categoryKeywords)) {
    for (const keyword of matchKeywords(text, categoryKeywords)) {
      score += 25;
      matchedKeywords.push(`[${category}] ${keyword}`);
    }
  }

  // Cap score at 100
  score = Math.min(score, 100);

  // Determine severity
  let severity: AlertSeverity = "low";
  if (score >= SEVERITY_THRESHOLDS.critical) {
    severity = "critical";
  } else if (score >= SEVERITY_THRESHOLDS.high) {
    severity = "high";
  } else if (score >= SEVERITY_THRESHOLDS.medium) {
    severity = "medium";
  }

  return { score, matchedKeywords, severity };
}

/**
 * Score one article and, if it clears the alert floor, build the alert row.
 * Pure: no database access, so it is directly unit testable.
 */
export function analyzeArticle(article: {
  id: number;
  title: string;
  summary: string | null;
  category: NewsCategory;
  url: string;
}): {
  score: number;
  isBreakthrough: boolean;
  alert?: InsertBreakthroughAlert;
} {
  const { score, matchedKeywords, severity } = calculateBreakthroughScore(
    article.title,
    article.summary,
    article.category
  );

  if (score < SEVERITY_THRESHOLDS.low) {
    return { score, isBreakthrough: false };
  }

  return {
    score,
    isBreakthrough: true,
    alert: {
      articleId: article.id,
      severity,
      category: article.category,
      matchedKeywords,
      score,
      title: article.title,
      summary: article.summary,
      articleUrl: article.url,
      notificationSent: false,
      isAcknowledged: false,
      triggeredAt: new Date(),
    },
  };
}

/** How many articles one scan pass will examine. */
const SCAN_BATCH_SIZE = 100;

/**
 * Older articles are scored but raise no alert. An alert is stamped with the
 * scan time, so working through a backlog used to announce months-old stories
 * as today's breakthroughs.
 */
const ALERT_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

export function isRecentEnoughToAlert(
  publishedAt: Date | null,
  now: Date = new Date()
): boolean {
  return (
    publishedAt !== null &&
    now.getTime() - publishedAt.getTime() <= ALERT_MAX_AGE_MS
  );
}

/**
 * Score the next batch of unexamined articles.
 *
 * Selection is driven by the `isAnalyzed` flag rather than by
 * `breakthroughScore = 0`. Under the old predicate an article that legitimately
 * scored 0 was written back with score 0 and therefore stayed in the queue
 * permanently; with a large archive the scanner re-processed the same rows on
 * every run and never reached new articles. Newest first, so a backlog can
 * never keep today's articles waiting.
 */
export async function scanForBreakthroughs(): Promise<{
  scanned: number;
  breakthroughs: number;
  alerts: InsertBreakthroughAlert[];
}> {
  const db = await getDb();
  if (!db) {
    console.warn("[BreakthroughDetector] Database not available");
    return { scanned: 0, breakthroughs: 0, alerts: [] };
  }

  const pending = await db
    .select()
    .from(newsArticles)
    .where(eq(newsArticles.isAnalyzed, false))
    .orderBy(desc(newsArticles.id))
    .limit(SCAN_BATCH_SIZE);

  const alerts: InsertBreakthroughAlert[] = [];

  for (const article of pending) {
    const result = analyzeArticle({
      id: article.id,
      title: article.title,
      summary: article.summary,
      category: article.category,
      url: article.url,
    });

    try {
      await db
        .update(newsArticles)
        .set({
          breakthroughScore: result.score,
          isBreakthrough: result.isBreakthrough,
          isAnalyzed: true,
        })
        .where(eq(newsArticles.id, article.id));
    } catch (error) {
      console.error("[BreakthroughDetector] Failed to mark article:", error);
      // Leave isAnalyzed false so the article is retried next pass.
      continue;
    }

    if (result.alert && isRecentEnoughToAlert(article.publishedAt)) {
      try {
        await db.insert(breakthroughAlerts).values(result.alert);
        alerts.push(result.alert);
      } catch (error) {
        console.error("[BreakthroughDetector] Failed to save alert:", error);
      }
    }
  }

  return {
    scanned: pending.length,
    breakthroughs: alerts.length,
    alerts,
  };
}

/**
 * Send notifications for unnotified high-priority alerts
 */
export async function sendBreakthroughNotifications(): Promise<{
  sent: number;
  failed: number;
}> {
  const db = await getDb();
  if (!db) {
    console.warn("[BreakthroughDetector] Database not available");
    return { sent: 0, failed: 0 };
  }

  // Get settings
  const settings = await getAlertSettings();
  if (!settings.notificationsEnabled) {
    return { sent: 0, failed: 0 };
  }

  // Get unnotified alerts above threshold
  const minSeverity = settings.minSeverityForNotification || "high";

  const unnotifiedAlerts = await db
    .select()
    .from(breakthroughAlerts)
    .where(
      and(
        eq(breakthroughAlerts.notificationSent, false),
        gte(breakthroughAlerts.score, SEVERITY_THRESHOLDS[minSeverity])
      )
    )
    .orderBy(desc(breakthroughAlerts.score))
    .limit(10);

  let sent = 0;
  let failed = 0;

  for (const alert of unnotifiedAlerts) {
    try {
      // Format notification
      const severityEmoji = {
        critical: "🚨",
        high: "⚠️",
        medium: "📢",
        low: "ℹ️",
      };

      const title = `${severityEmoji[alert.severity]} SINGULARITY ALERT: ${alert.category.toUpperCase()}`;
      const content = `
**${alert.title}**

Score: ${alert.score}/100 | Severity: ${alert.severity.toUpperCase()}
Category: ${alert.category}
Keywords: ${alert.matchedKeywords.join(", ")}

${alert.summary || ""}

🔗 Read more: ${alert.articleUrl}
      `.trim();

      const success = await notifyOwner({ title, content });

      if (success) {
        // Mark as notified
        await db
          .update(breakthroughAlerts)
          .set({ notificationSent: true })
          .where(eq(breakthroughAlerts.id, alert.id));
        sent++;
      } else {
        failed++;
      }
    } catch (e) {
      console.error("[BreakthroughDetector] Error sending notification:", e);
      failed++;
    }
  }

  return { sent, failed };
}

/**
 * Get alert settings
 */
export async function getAlertSettings(): Promise<{
  notificationsEnabled: boolean;
  minSeverityForNotification: "low" | "medium" | "high" | "critical";
  categories: string[];
  customKeywords: string[];
}> {
  const db = await getDb();
  if (!db) {
    return {
      notificationsEnabled: true,
      minSeverityForNotification: "high",
      categories: [
        "ai",
        "quantum",
        "robotics",
        "fusion",
        "compute",
        "cybersecurity",
      ],
      customKeywords: [],
    };
  }

  try {
    const settings = await db.select().from(alertSettings);
    const settingsMap: Record<string, unknown> = {};
    for (const s of settings) {
      settingsMap[s.key] = s.value;
    }

    return {
      notificationsEnabled:
        (settingsMap["notificationsEnabled"] as boolean) ?? true,
      minSeverityForNotification:
        (settingsMap["minSeverityForNotification"] as
          | "low"
          | "medium"
          | "high"
          | "critical") ?? "high",
      categories: (settingsMap["categories"] as string[]) ?? [
        "ai",
        "quantum",
        "robotics",
        "fusion",
        "compute",
        "cybersecurity",
      ],
      customKeywords: (settingsMap["customKeywords"] as string[]) ?? [],
    };
  } catch (e) {
    console.error("[BreakthroughDetector] Error getting settings:", e);
    return {
      notificationsEnabled: true,
      minSeverityForNotification: "high",
      categories: [
        "ai",
        "quantum",
        "robotics",
        "fusion",
        "compute",
        "cybersecurity",
      ],
      customKeywords: [],
    };
  }
}

/**
 * Update alert settings
 */
export async function updateAlertSettings(settings: {
  notificationsEnabled?: boolean;
  minSeverityForNotification?: "low" | "medium" | "high" | "critical";
  categories?: string[];
  customKeywords?: string[];
}): Promise<boolean> {
  const db = await getDb();
  if (!db) {
    return false;
  }

  try {
    for (const [key, value] of Object.entries(settings)) {
      if (value !== undefined) {
        await db
          .insert(alertSettings)
          .values({ key, value, description: `Alert setting: ${key}` })
          .onDuplicateKeyUpdate({ set: { value } });
      }
    }
    return true;
  } catch (e) {
    console.error("[BreakthroughDetector] Error updating settings:", e);
    return false;
  }
}

/**
 * Get recent alerts
 */
export async function getRecentAlerts(options: {
  limit?: number;
  category?: string;
  severity?: string;
  unacknowledgedOnly?: boolean;
}) {
  const db = await getDb();
  if (!db) {
    return [];
  }

  const {
    limit = 20,
    category,
    severity,
    unacknowledgedOnly = false,
  } = options;

  const conditions = [];

  if (category && category !== "all") {
    conditions.push(
      eq(
        breakthroughAlerts.category,
        category as
          | "ai"
          | "quantum"
          | "robotics"
          | "fusion"
          | "compute"
          | "cybersecurity"
          | "general"
      )
    );
  }

  if (severity) {
    conditions.push(
      eq(
        breakthroughAlerts.severity,
        severity as "low" | "medium" | "high" | "critical"
      )
    );
  }

  if (unacknowledgedOnly) {
    conditions.push(eq(breakthroughAlerts.isAcknowledged, false));
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const alerts = await db
    .select()
    .from(breakthroughAlerts)
    .where(whereClause)
    .orderBy(desc(breakthroughAlerts.triggeredAt))
    .limit(limit);

  return alerts;
}

/**
 * Acknowledge an alert
 */
export async function acknowledgeAlert(alertId: number): Promise<boolean> {
  const db = await getDb();
  if (!db) {
    return false;
  }

  try {
    await db
      .update(breakthroughAlerts)
      .set({ isAcknowledged: true })
      .where(eq(breakthroughAlerts.id, alertId));
    return true;
  } catch (e) {
    console.error("[BreakthroughDetector] Error acknowledging alert:", e);
    return false;
  }
}

/**
 * Get alert statistics
 */
export async function getAlertStats() {
  const db = await getDb();
  if (!db) {
    return { total: 0, unacknowledged: 0, bySeverity: [], byCategory: [] };
  }

  try {
    const total = await db
      .select({ count: sql<number>`count(*)` })
      .from(breakthroughAlerts);

    const unacknowledged = await db
      .select({ count: sql<number>`count(*)` })
      .from(breakthroughAlerts)
      .where(eq(breakthroughAlerts.isAcknowledged, false));

    const bySeverity = await db
      .select({
        severity: breakthroughAlerts.severity,
        count: sql<number>`count(*)`,
      })
      .from(breakthroughAlerts)
      .groupBy(breakthroughAlerts.severity);

    const byCategory = await db
      .select({
        category: breakthroughAlerts.category,
        count: sql<number>`count(*)`,
      })
      .from(breakthroughAlerts)
      .groupBy(breakthroughAlerts.category);

    return {
      total: total[0]?.count || 0,
      unacknowledged: unacknowledged[0]?.count || 0,
      bySeverity,
      byCategory,
    };
  } catch (e) {
    console.error("[BreakthroughDetector] Error getting stats:", e);
    return { total: 0, unacknowledged: 0, bySeverity: [], byCategory: [] };
  }
}

/**
 * Get available keywords for reference
 */
export function getBreakthroughKeywords() {
  return BREAKTHROUGH_KEYWORDS;
}
