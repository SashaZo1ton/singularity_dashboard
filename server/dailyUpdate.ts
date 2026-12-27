import { getDb } from "./db";
import { breakthroughAlerts } from "../drizzle/schema";
import { desc, gte } from "drizzle-orm";
import { fetchAllNews, getNewsStats, type NewsStats } from "./newsParser";
import {
  scanForBreakthroughs,
  sendBreakthroughNotifications,
} from "./breakthroughDetector";
import { notifyOwner } from "./_core/notification";
import { enrichNewArticles } from "./newsEnricher";
import { claimCollection, releaseCollection } from "./pipelineState";
import { ingestAllMetrics } from "./metrics/ingest";
import { recordSRISnapshot } from "./metrics/snapshots";

// ============================================================
// DAILY UPDATE SYSTEM
// ============================================================

type BreakthroughScan = Awaited<ReturnType<typeof scanForBreakthroughs>>;
type RecentBreakthrough = {
  title: string;
  severity: string;
  score: number;
  category: string;
};

export interface DailyUpdateResult {
  timestamp: string;
  news: {
    added: number;
    updated: number;
    errors: number;
    totalInDb: number;
  };
  breakthroughs: {
    scanned: number;
    found: number;
    notificationsSent: number;
    notificationsFailed: number;
  };
  stats: {
    byCategory: { category: string; count: number }[];
    bySource: { source: string; count: number }[];
    recentBreakthroughs: {
      title: string;
      severity: string;
      score: number;
      category: string;
    }[];
  };
  reportSent: boolean;
  duration: number; // ms
}

/**
 * Run the full daily update pipeline:
 * 1. Fetch fresh news from all RSS sources
 * 2. Scan new articles for breakthroughs
 * 3. Send notifications for high-priority breakthroughs
 * 4. Generate and send daily report via notifyOwner
 */
export async function runDailyUpdate(
  sendReport: boolean = true
): Promise<DailyUpdateResult> {
  const startTime = Date.now();
  const timestamp = new Date().toISOString();

  console.log(`[DailyUpdate] Starting daily update at ${timestamp}`);

  // Step 1: Fetch fresh news
  console.log("[DailyUpdate] Step 1: Fetching news from RSS sources...");
  let newsResult = { added: 0, updated: 0, errors: 0 };
  try {
    newsResult = await fetchAllNews();
    console.log(
      `[DailyUpdate] News fetched: ${newsResult.added} new, ${newsResult.updated} updated, ${newsResult.errors} errors`
    );
  } catch (error) {
    console.error("[DailyUpdate] Error fetching news:", error);
    newsResult.errors = 1;
  }

  // Step 2: Scan for breakthroughs
  console.log("[DailyUpdate] Step 2: Scanning for breakthroughs...");
  let breakthroughResult: BreakthroughScan = {
    scanned: 0,
    breakthroughs: 0,
    alerts: [],
  };
  try {
    breakthroughResult = await scanForBreakthroughs();
    console.log(
      `[DailyUpdate] Scanned ${breakthroughResult.scanned} articles, found ${breakthroughResult.breakthroughs} breakthroughs`
    );
  } catch (error) {
    console.error("[DailyUpdate] Error scanning breakthroughs:", error);
  }

  // Step 3: Send breakthrough notifications
  console.log("[DailyUpdate] Step 3: Sending breakthrough notifications...");
  let notificationResult = { sent: 0, failed: 0 };
  try {
    notificationResult = await sendBreakthroughNotifications();
    console.log(
      `[DailyUpdate] Notifications: ${notificationResult.sent} sent, ${notificationResult.failed} failed`
    );
  } catch (error) {
    console.error("[DailyUpdate] Error sending notifications:", error);
  }

  // Step 4: Gather statistics
  console.log("[DailyUpdate] Step 4: Gathering statistics...");
  let newsStats: NewsStats = { total: 0, byCategory: [], bySource: [] };
  let recentBreakthroughs: RecentBreakthrough[] = [];

  try {
    newsStats = await getNewsStats();
  } catch (error) {
    console.error("[DailyUpdate] Error getting news stats:", error);
  }

  try {
    const db = await getDb();
    if (db) {
      // Get breakthroughs from last 24 hours
      const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);
      const recent = await db
        .select({
          title: breakthroughAlerts.title,
          severity: breakthroughAlerts.severity,
          score: breakthroughAlerts.score,
          category: breakthroughAlerts.category,
        })
        .from(breakthroughAlerts)
        .where(gte(breakthroughAlerts.triggeredAt, cutoff))
        .orderBy(desc(breakthroughAlerts.score))
        .limit(10);

      recentBreakthroughs = recent;
    }
  } catch (error) {
    console.error("[DailyUpdate] Error getting recent breakthroughs:", error);
  }

  // Step 5: Generate and send daily report
  let reportSent = false;
  if (sendReport) {
    console.log("[DailyUpdate] Step 5: Generating daily report...");
    try {
      const report = generateDailyReport({
        timestamp,
        newsResult,
        breakthroughResult: {
          scanned: breakthroughResult.scanned,
          found: breakthroughResult.breakthroughs,
        },
        notificationResult,
        newsStats,
        recentBreakthroughs,
      });

      reportSent = await notifyOwner({
        title: report.title,
        content: report.content,
      });

      console.log(
        `[DailyUpdate] Report ${reportSent ? "sent successfully" : "failed to send"}`
      );
    } catch (error) {
      console.error("[DailyUpdate] Error sending report:", error);
    }
  }

  const duration = Date.now() - startTime;
  console.log(`[DailyUpdate] Completed in ${duration}ms`);

  return {
    timestamp,
    news: {
      ...newsResult,
      totalInDb: newsStats.total,
    },
    breakthroughs: {
      scanned: breakthroughResult.scanned,
      found: breakthroughResult.breakthroughs,
      notificationsSent: notificationResult.sent,
      notificationsFailed: notificationResult.failed,
    },
    stats: {
      byCategory: newsStats.byCategory,
      bySource: newsStats.bySource,
      recentBreakthroughs,
    },
    reportSent,
    duration,
  };
}

// ============================================================
// REPORT GENERATION
// ============================================================

interface ReportData {
  timestamp: string;
  newsResult: { added: number; updated: number; errors: number };
  breakthroughResult: { scanned: number; found: number };
  notificationResult: { sent: number; failed: number };
  newsStats: NewsStats;
  recentBreakthroughs: {
    title: string;
    severity: string;
    score: number;
    category: string;
  }[];
}

function generateDailyReport(data: ReportData): {
  title: string;
  content: string;
} {
  const date = new Date(data.timestamp);
  const dateStr = date.toLocaleDateString("ru-RU", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  const timeStr = date.toLocaleTimeString("ru-RU", {
    hour: "2-digit",
    minute: "2-digit",
  });

  // Severity emoji mapping
  const severityEmoji: Record<string, string> = {
    critical: "🚨",
    high: "⚠️",
    medium: "📢",
    low: "ℹ️",
  };

  // Category emoji mapping
  const categoryEmoji: Record<string, string> = {
    ai: "🤖",
    quantum: "⚛️",
    robotics: "🦾",
    fusion: "☢️",
    compute: "💻",
    cybersecurity: "🔐",
    general: "📰",
  };

  // Build category stats
  const categoryLines = data.newsStats.byCategory
    .map(
      c => `  ${categoryEmoji[c.category] || "📄"} ${c.category}: ${c.count}`
    )
    .join("\n");

  // Build source stats
  const sourceLines = data.newsStats.bySource
    .sort((a, b) => b.count - a.count)
    .slice(0, 5)
    .map(s => `  • ${s.source}: ${s.count}`)
    .join("\n");

  // Build breakthroughs section
  let breakthroughSection = "";
  if (data.recentBreakthroughs.length > 0) {
    const breakthroughLines = data.recentBreakthroughs
      .map(
        b =>
          `  ${severityEmoji[b.severity] || "📄"} [${b.severity.toUpperCase()}] ${categoryEmoji[b.category] || ""} ${b.title.substring(0, 100)}${b.title.length > 100 ? "..." : ""} (Score: ${b.score})`
      )
      .join("\n");
    breakthroughSection = `\n🔬 **Прорывы за 24 часа (${data.recentBreakthroughs.length}):**\n${breakthroughLines}`;
  } else {
    breakthroughSection = "\n🔬 **Прорывы за 24 часа:** Не обнаружено";
  }

  const title = `📊 SINGULARITY INDEX — Ежедневный отчёт ${dateStr}`;

  const content = `
**Дата:** ${dateStr}, ${timeStr}

📰 **Обновление новостей:**
  • Новых статей: ${data.newsResult.added}
  • Обновлено: ${data.newsResult.updated}
  • Ошибок: ${data.newsResult.errors}
  • Всего в базе: ${data.newsStats.total}

📊 **По категориям:**
${categoryLines || "  Нет данных"}

📡 **Топ источников:**
${sourceLines || "  Нет данных"}

🔍 **Анализ прорывов:**
  • Просканировано: ${data.breakthroughResult.scanned}
  • Обнаружено: ${data.breakthroughResult.found}
  • Уведомлений отправлено: ${data.notificationResult.sent}
  • Ошибок отправки: ${data.notificationResult.failed}
${breakthroughSection}

---
_Автоматический отчёт Singularity Dashboard_
  `.trim();

  return { title, content };
}

// ============================================================
// SCHEDULED AUTO-REFRESH (runs inside server process)
// ============================================================

let autoRefreshInterval: ReturnType<typeof setInterval> | null = null;

/**
 * Start automatic news refresh every N minutes (server-side).
 * This runs within the Express server process.
 */
export function startAutoRefresh(intervalMinutes: number = 60): void {
  if (autoRefreshInterval) {
    console.log("[DailyUpdate] Auto-refresh already running, restarting...");
    stopAutoRefresh();
  }

  console.log(
    `[DailyUpdate] Starting auto-refresh every ${intervalMinutes} minutes`
  );
  configuredIntervalMinutes = intervalMinutes;

  // Run immediately on start
  runQuickRefresh().catch(err =>
    console.error("[DailyUpdate] Initial refresh error:", err)
  );

  // Then run on interval
  autoRefreshInterval = setInterval(
    () => {
      runQuickRefresh().catch(err =>
        console.error("[DailyUpdate] Auto-refresh error:", err)
      );
    },
    intervalMinutes * 60 * 1000
  );
}

/**
 * Stop automatic refresh
 */
export function stopAutoRefresh(): void {
  if (autoRefreshInterval) {
    clearInterval(autoRefreshInterval);
    autoRefreshInterval = null;
    configuredIntervalMinutes = null;
    console.log("[DailyUpdate] Auto-refresh stopped");
  }
}

type RefreshResult = NonNullable<AutoRefreshStatus["lastResult"]>;

let refreshInFlight: Promise<RefreshResult> | null = null;

/**
 * Quick refresh: fetch news + scan breakthroughs + LLM enrichment (no report).
 *
 * A call during a run joins it. A scheduler that wakes the server would
 * otherwise start a second run beside the one every start performs.
 *
 * @param windowMs Skip the run if another one started this recently.
 */
export function runQuickRefresh(
  windowMs: number = collectionWindowMs()
): Promise<RefreshResult> {
  refreshInFlight ??= performQuickRefresh(windowMs).finally(() => {
    refreshInFlight = null;
  });
  return refreshInFlight;
}

/** One LLM call, so that a day's allowance is spread over several runs. */
const ENRICH_PER_RUN = 5;

/** Slightly under the timer's own interval, so the timer never skips a turn. */
function collectionWindowMs(): number {
  return Math.min(50, (configuredIntervalMinutes ?? 60) * 0.8) * 60 * 1000;
}

async function performQuickRefresh(windowMs: number): Promise<RefreshResult> {
  // Every cold start asks for a refresh, and a schedule may repeat a call.
  if ((await getDb()) && !(await claimCollection(windowMs))) {
    console.log("[DailyUpdate] Skipped: collected recently");
    return {
      articlesAdded: 0,
      metricsUpdated: 0,
      breakthroughsFound: 0,
      durationMs: 0,
      error: null,
      skipped: true,
    };
  }

  console.log("[DailyUpdate] Running quick refresh...");

  const startedAt = Date.now();
  let metricsUpdated = 0;
  let articlesAdded = 0;
  let breakthroughsFound = 0;
  let error: string | null = null;

  // Index metrics first: they are cheap, independent of the news pipeline, and
  // a failure here must not stop news from being fetched.
  try {
    const metrics = await ingestAllMetrics();
    metricsUpdated = metrics.accepted;
    if (metrics.attempted > 0) {
      console.log(
        `[DailyUpdate] Metrics: ${metrics.accepted} updated, ` +
          `${metrics.rejected} rejected, ${metrics.errors} errors`
      );
    }
  } catch (metricError) {
    console.error(
      "[DailyUpdate] Metric ingestion error (non-fatal):",
      metricError
    );
    error = describeError(metricError);
  }

  // Record what the index actually is today. The chart continues
  // the computed history with these readings.
  try {
    const snapshot = await recordSRISnapshot();
    console.log(
      `[DailyUpdate] SRI ${snapshot.sri} ±${snapshot.uncertainty} ` +
        `(${Math.round(snapshot.dataQuality * 100)}% measured)` +
        (snapshot.recorded
          ? ""
          : ` — not persisted, ${snapshot.error ?? "no database"}`)
    );
    // A day that is never written is lost for good, so a failing write has to
    // reach the owner panel rather than only the log.
    if (snapshot.error) error = `SRI snapshot not saved: ${snapshot.error}`;
  } catch (snapshotError) {
    console.error("[DailyUpdate] Snapshot error (non-fatal):", snapshotError);
    error = `SRI snapshot not saved: ${describeError(snapshotError)}`;
  }

  try {
    const newsResult = await fetchAllNews();
    articlesAdded = newsResult.added;
    console.log(
      `[DailyUpdate] Quick refresh: ${newsResult.added} new articles`
    );

    // Both steps run even when nothing new arrived: one pass handles a limited
    // number of articles, so an earlier run may have left some waiting.
    try {
      const enrichResult = await enrichNewArticles(ENRICH_PER_RUN);
      console.log(
        `[DailyUpdate] LLM enrichment: ${enrichResult.enriched} articles enriched`
      );
    } catch (enrichError) {
      console.error(
        "[DailyUpdate] LLM enrichment error (non-fatal):",
        enrichError
      );
    }

    const breakthroughResult = await scanForBreakthroughs();
    breakthroughsFound = breakthroughResult.breakthroughs;
    if (breakthroughResult.breakthroughs > 0) {
      console.log(
        `[DailyUpdate] Found ${breakthroughResult.breakthroughs} new breakthroughs`
      );
      await sendBreakthroughNotifications();
    }
  } catch (newsError) {
    console.error("[DailyUpdate] Quick refresh error:", newsError);
    error = describeError(newsError);
  }

  // Recorded whether or not the run succeeded: an owner needs to distinguish
  // "ran and found nothing" from "has not run since Tuesday".
  lastRefreshAt = new Date();
  const result: RefreshResult = {
    articlesAdded,
    metricsUpdated,
    breakthroughsFound,
    durationMs: Date.now() - startedAt,
    error,
  };
  lastRefreshResult = result;
  if (error) await releaseCollection();
  return result;
}

function describeError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/**
 * Outcome of the most recent background refresh.
 *
 * The status endpoint previously reported `lastRefresh: null` unconditionally,
 * with a comment saying it could be tracked "if needed" — so the owner panel
 * had no way to tell a pipeline that ran five minutes ago from one that had
 * been silently dead for a week. It is needed.
 */
export interface AutoRefreshStatus {
  isRunning: boolean;
  intervalMinutes: number | null;
  lastRefresh: string | null;
  /** Summary of that run, so a failing pipeline is visible rather than merely old. */
  lastResult: {
    articlesAdded: number;
    metricsUpdated: number;
    breakthroughsFound: number;
    durationMs: number;
    error: string | null;
    /** Nothing was done, because another run had just collected. */
    skipped?: boolean;
  } | null;
}

let lastRefreshAt: Date | null = null;
let lastRefreshResult: AutoRefreshStatus["lastResult"] = null;
let configuredIntervalMinutes: number | null = null;

export function getAutoRefreshStatus(): AutoRefreshStatus {
  return {
    isRunning: autoRefreshInterval !== null,
    intervalMinutes: configuredIntervalMinutes,
    lastRefresh: lastRefreshAt?.toISOString() ?? null,
    lastResult: lastRefreshResult,
  };
}
