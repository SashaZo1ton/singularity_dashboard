import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";

// Mock dependencies before importing the module
vi.mock("./newsParser", () => ({
  fetchAllNews: vi.fn().mockResolvedValue({ added: 5, updated: 3, errors: 0 }),
  getNewsStats: vi.fn().mockResolvedValue({
    total: 100,
    byCategory: [
      { category: "ai", count: 40 },
      { category: "quantum", count: 20 },
      { category: "robotics", count: 15 },
      { category: "fusion", count: 10 },
      { category: "compute", count: 15 },
    ],
    bySource: [
      { source: "nature", count: 30 },
      { source: "arxiv", count: 25 },
      { source: "ieee", count: 20 },
    ],
  }),
}));

vi.mock("./breakthroughDetector", () => ({
  scanForBreakthroughs: vi.fn().mockResolvedValue({
    scanned: 10,
    breakthroughs: 2,
    alerts: [],
  }),
  sendBreakthroughNotifications: vi.fn().mockResolvedValue({
    sent: 1,
    failed: 0,
  }),
}));

vi.mock("./_core/notification", () => ({
  notifyOwner: vi.fn().mockResolvedValue(true),
}));

vi.mock("./db", () => ({
  getDb: vi.fn().mockResolvedValue(null), // No DB in tests
}));

// Otherwise a refresh downloads the published index sources, and the test
// passes or times out depending on how fast those sites answer.
vi.mock("./metrics/ingest", () => ({
  ingestAllMetrics: vi.fn().mockResolvedValue({
    attempted: 0,
    accepted: 0,
    rejected: 0,
    errors: 0,
    skippedUnverified: 0,
    outcomes: [],
    ranAt: "2026-01-01T00:00:00.000Z",
  }),
}));

// Import after mocks
import {
  runDailyUpdate,
  runQuickRefresh,
  startAutoRefresh,
  stopAutoRefresh,
  getAutoRefreshStatus,
} from "./dailyUpdate";
import { fetchAllNews, getNewsStats } from "./newsParser";
import {
  scanForBreakthroughs,
  sendBreakthroughNotifications,
} from "./breakthroughDetector";
import { notifyOwner } from "./_core/notification";

describe("dailyUpdate", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    stopAutoRefresh(); // Clean up any running intervals
  });

  describe("runDailyUpdate", () => {
    it("should run full update pipeline and return results", async () => {
      const result = await runDailyUpdate(false); // Don't send report in test

      expect(result).toBeDefined();
      expect(result.timestamp).toBeDefined();
      expect(result.news.added).toBe(5);
      expect(result.news.updated).toBe(3);
      expect(result.news.errors).toBe(0);
      expect(result.news.totalInDb).toBe(100);
      expect(result.breakthroughs.scanned).toBe(10);
      expect(result.breakthroughs.found).toBe(2);
      expect(result.breakthroughs.notificationsSent).toBe(1);
      expect(result.breakthroughs.notificationsFailed).toBe(0);
      expect(result.reportSent).toBe(false); // sendReport was false
    });

    it("should report how long the pipeline took", async () => {
      // Fake the clock: with every dependency mocked the real pipeline can
      // finish within the same millisecond, making the duration 0.
      vi.useFakeTimers({ toFake: ["Date"] });
      try {
        vi.mocked(fetchAllNews).mockImplementationOnce(async () => {
          vi.setSystemTime(Date.now() + 250);
          return { added: 5, updated: 3, errors: 0 };
        });

        const result = await runDailyUpdate(false);

        expect(result.duration).toBe(250);
      } finally {
        vi.useRealTimers();
      }
    });

    it("should call fetchAllNews", async () => {
      await runDailyUpdate(false);
      expect(fetchAllNews).toHaveBeenCalledOnce();
    });

    it("should call scanForBreakthroughs", async () => {
      await runDailyUpdate(false);
      expect(scanForBreakthroughs).toHaveBeenCalledOnce();
    });

    it("should call sendBreakthroughNotifications", async () => {
      await runDailyUpdate(false);
      expect(sendBreakthroughNotifications).toHaveBeenCalledOnce();
    });

    it("should call getNewsStats for statistics", async () => {
      await runDailyUpdate(false);
      expect(getNewsStats).toHaveBeenCalledOnce();
    });

    it("should send report when sendReport is true", async () => {
      const result = await runDailyUpdate(true);
      expect(notifyOwner).toHaveBeenCalledOnce();
      expect(result.reportSent).toBe(true);
    });

    it("should not send report when sendReport is false", async () => {
      const result = await runDailyUpdate(false);
      expect(notifyOwner).not.toHaveBeenCalled();
      expect(result.reportSent).toBe(false);
    });

    it("should generate report with correct title format", async () => {
      await runDailyUpdate(true);

      const call = vi.mocked(notifyOwner).mock.calls[0][0];
      expect(call.title).toContain("SINGULARITY INDEX");
      expect(call.title).toContain("Ежедневный отчёт");
    });

    it("should include news stats in report content", async () => {
      await runDailyUpdate(true);

      const call = vi.mocked(notifyOwner).mock.calls[0][0];
      expect(call.content).toContain("Новых статей: 5");
      expect(call.content).toContain("Обновлено: 3");
      expect(call.content).toContain("Всего в базе: 100");
    });

    it("should include breakthrough stats in report content", async () => {
      await runDailyUpdate(true);

      const call = vi.mocked(notifyOwner).mock.calls[0][0];
      expect(call.content).toContain("Просканировано: 10");
      expect(call.content).toContain("Обнаружено: 2");
    });

    it("should handle fetchAllNews error gracefully", async () => {
      vi.mocked(fetchAllNews).mockRejectedValueOnce(new Error("Network error"));

      const result = await runDailyUpdate(false);
      expect(result.news.errors).toBe(1);
      expect(result.news.added).toBe(0);
    });

    it("should handle scanForBreakthroughs error gracefully", async () => {
      vi.mocked(scanForBreakthroughs).mockRejectedValueOnce(
        new Error("Scan error")
      );

      const result = await runDailyUpdate(false);
      expect(result.breakthroughs.scanned).toBe(0);
      expect(result.breakthroughs.found).toBe(0);
    });

    it("should return stats with category breakdown", async () => {
      const result = await runDailyUpdate(false);
      expect(result.stats.byCategory).toHaveLength(5);
      expect(result.stats.byCategory[0]).toEqual({ category: "ai", count: 40 });
    });

    it("should return stats with source breakdown", async () => {
      const result = await runDailyUpdate(false);
      expect(result.stats.bySource).toHaveLength(3);
    });
  });

  describe("runQuickRefresh", () => {
    it("joins a run already in progress, then allows the next one", async () => {
      const [first, second] = await Promise.all([
        runQuickRefresh(),
        runQuickRefresh(),
      ]);
      expect(second).toBe(first);
      expect(fetchAllNews).toHaveBeenCalledOnce();

      await runQuickRefresh();
      expect(fetchAllNews).toHaveBeenCalledTimes(2);
    });
  });

  describe("autoRefresh", () => {
    it("should start and stop auto-refresh", () => {
      expect(getAutoRefreshStatus().isRunning).toBe(false);

      startAutoRefresh(60);
      expect(getAutoRefreshStatus().isRunning).toBe(true);

      stopAutoRefresh();
      expect(getAutoRefreshStatus().isRunning).toBe(false);
    });

    it("should report running status correctly", () => {
      const statusBefore = getAutoRefreshStatus();
      expect(statusBefore.isRunning).toBe(false);

      startAutoRefresh(60);
      const statusDuring = getAutoRefreshStatus();
      expect(statusDuring.isRunning).toBe(true);

      stopAutoRefresh();
      const statusAfter = getAutoRefreshStatus();
      expect(statusAfter.isRunning).toBe(false);
    });

    it("should restart if already running", () => {
      startAutoRefresh(60);
      expect(getAutoRefreshStatus().isRunning).toBe(true);

      // Start again should not throw
      startAutoRefresh(30);
      expect(getAutoRefreshStatus().isRunning).toBe(true);

      stopAutoRefresh();
    });

    it("should handle stop when not running", () => {
      expect(getAutoRefreshStatus().isRunning).toBe(false);
      // Should not throw
      stopAutoRefresh();
      expect(getAutoRefreshStatus().isRunning).toBe(false);
    });
  });
});
