import { getDb } from "./db";
import {
  newsArticles,
  breakthroughAlerts,
  alertSettings,
  InsertBreakthroughAlert,
} from "../drizzle/schema";
import { eq, desc, and, gte, isNull, sql } from "drizzle-orm";
import { notifyOwner } from "./_core/notification";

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
  category: string
): {
  score: number;
  matchedKeywords: string[];
  severity: "low" | "medium" | "high" | "critical";
} {
  const text = `${title} ${summary || ""}`.toLowerCase();
  let score = 0;
  const matchedKeywords: string[] = [];

  // Check high impact keywords (30 points each)
  for (const keyword of BREAKTHROUGH_KEYWORDS.high) {
    if (text.includes(keyword.toLowerCase())) {
      score += 30;
      matchedKeywords.push(keyword);
    }
  }

  // Check medium impact keywords (20 points each)
  for (const keyword of BREAKTHROUGH_KEYWORDS.medium) {
    if (text.includes(keyword.toLowerCase())) {
      score += 20;
      matchedKeywords.push(keyword);
    }
  }

  // Check low impact keywords (10 points each)
  for (const keyword of BREAKTHROUGH_KEYWORDS.low) {
    if (text.includes(keyword.toLowerCase())) {
      score += 10;
      matchedKeywords.push(keyword);
    }
  }

  // Check category-specific keywords (25 points each)
  const categoryKeywords =
    BREAKTHROUGH_KEYWORDS[category as keyof typeof BREAKTHROUGH_KEYWORDS];
  if (categoryKeywords && Array.isArray(categoryKeywords)) {
    for (const keyword of categoryKeywords) {
      if (text.includes(keyword.toLowerCase())) {
        score += 25;
        matchedKeywords.push(`[${category}] ${keyword}`);
      }
    }
  }

  // Cap score at 100
  score = Math.min(score, 100);

  // Determine severity
  let severity: "low" | "medium" | "high" | "critical" = "low";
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
 * Analyze a single article for breakthrough potential
 */
export async function analyzeArticle(article: {
  id: number;
  title: string;
  summary: string | null;
  category: string;
  url: string;
}): Promise<{ isBreakthrough: boolean; alert?: InsertBreakthroughAlert }> {
  const { score, matchedKeywords, severity } = calculateBreakthroughScore(
    article.title,
    article.summary,
    article.category
  );

  // Only create alert if score is above minimum threshold
  if (score >= SEVERITY_THRESHOLDS.low) {
    const alert: InsertBreakthroughAlert = {
      articleId: article.id,
      severity,
      category: article.category as
        | "ai"
        | "quantum"
        | "robotics"
        | "fusion"
        | "compute"
        | "cybersecurity"
        | "general",
      matchedKeywords,
      score,
      title: article.title,
      summary: article.summary,
      articleUrl: article.url,
      notificationSent: false,
      isAcknowledged: false,
      triggeredAt: new Date(),
    };

    return { isBreakthrough: true, alert };
  }

  return { isBreakthrough: false };
}

/**
 * Scan all unanalyzed articles for breakthroughs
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

  // Get articles that haven't been analyzed yet (breakthroughScore = 0)
  const unanalyzedArticles = await db
    .select()
    .from(newsArticles)
    .where(eq(newsArticles.breakthroughScore, 0))
    .limit(100);

  const alerts: InsertBreakthroughAlert[] = [];
  let breakthroughs = 0;

  for (const article of unanalyzedArticles) {
    const result = await analyzeArticle({
      id: article.id,
      title: article.title,
      summary: article.summary,
      category: article.category,
      url: article.url,
    });

    // Update article with breakthrough score
    const { score } = calculateBreakthroughScore(
      article.title,
      article.summary,
      article.category
    );
    await db
      .update(newsArticles)
      .set({
        breakthroughScore: score,
        isBreakthrough: result.isBreakthrough,
      })
      .where(eq(newsArticles.id, article.id));

    if (result.isBreakthrough && result.alert) {
      alerts.push(result.alert);
      breakthroughs++;
    }
  }

  // Save alerts to database
  if (alerts.length > 0) {
    for (const alert of alerts) {
      try {
        await db.insert(breakthroughAlerts).values(alert);
      } catch (e) {
        console.error("[BreakthroughDetector] Error saving alert:", e);
      }
    }
  }

  return { scanned: unanalyzedArticles.length, breakthroughs, alerts };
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
  const severityOrder = ["low", "medium", "high", "critical"];
  const minSeverityIndex = severityOrder.indexOf(minSeverity);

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
