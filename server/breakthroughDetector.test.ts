import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  calculateBreakthroughScore,
  getBreakthroughKeywords,
  isRecentEnoughToAlert,
} from "./breakthroughDetector";

// Mock the database module
vi.mock("./db", () => ({
  getDb: vi.fn().mockResolvedValue(null),
}));

describe("Breakthrough Detector", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("getBreakthroughKeywords", () => {
    it("should return keyword categories", () => {
      const keywords = getBreakthroughKeywords();

      expect(keywords).toBeDefined();
      expect(keywords).toHaveProperty("high");
      expect(keywords).toHaveProperty("medium");
      expect(keywords).toHaveProperty("low");
      expect(keywords).toHaveProperty("ai");
      expect(keywords).toHaveProperty("quantum");
      expect(keywords).toHaveProperty("robotics");
      expect(keywords).toHaveProperty("fusion");
      expect(keywords).toHaveProperty("compute");
    });

    it("should have breakthrough in high impact keywords", () => {
      const keywords = getBreakthroughKeywords();
      expect(keywords.high).toContain("breakthrough");
    });

    it("should have record in medium impact keywords", () => {
      const keywords = getBreakthroughKeywords();
      expect(keywords.medium).toContain("record");
    });
  });

  describe("calculateBreakthroughScore", () => {
    it("should return low score for generic text", () => {
      const result = calculateBreakthroughScore(
        "Regular article about technology updates",
        "This is a standard article discussing recent developments.",
        "general"
      );

      // Generic text may still match some low-impact keywords like 'new'
      // but should have low severity
      expect(result.severity).toBe("low");
    });

    it("should detect breakthrough keyword with high score", () => {
      const result = calculateBreakthroughScore(
        "Scientists achieve breakthrough in AI research",
        "A revolutionary new approach to machine learning.",
        "ai"
      );

      expect(result.score).toBeGreaterThan(0);
      expect(result.matchedKeywords).toContain("breakthrough");
      expect(result.matchedKeywords).toContain("revolutionary");
    });

    it("should detect record-breaking news", () => {
      const result = calculateBreakthroughScore(
        "New record set in quantum computing",
        "Scientists demonstrate record-breaking qubit coherence time.",
        "quantum"
      );

      expect(result.score).toBeGreaterThan(0);
      expect(result.matchedKeywords.some(k => k.includes("record"))).toBe(true);
    });

    it("should assign critical severity for high scores", () => {
      const result = calculateBreakthroughScore(
        "Breakthrough: World first revolutionary achievement in AI demonstrates unprecedented results",
        "This groundbreaking historic milestone proves transformative potential.",
        "ai"
      );

      expect(result.score).toBeGreaterThanOrEqual(80);
      expect(result.severity).toBe("critical");
    });

    it("should assign high severity for scores 60-79", () => {
      const result = calculateBreakthroughScore(
        "Major breakthrough in quantum computing research",
        "Scientists achieve significant progress with new record.",
        "quantum"
      );

      // This should trigger breakthrough (30) + record (20) + significant progress (20) = 70
      expect(result.score).toBeGreaterThanOrEqual(60);
      expect(["high", "critical"]).toContain(result.severity);
    });

    it("should detect AI-specific keywords", () => {
      const result = calculateBreakthroughScore(
        "New AI model achieves human-level performance",
        "The system surpasses human capabilities in reasoning tasks.",
        "ai"
      );

      expect(result.matchedKeywords.some(k => k.includes("[ai]"))).toBe(true);
    });

    it("should detect quantum-specific keywords", () => {
      const result = calculateBreakthroughScore(
        "Quantum supremacy achieved with error-corrected qubits",
        "Fault-tolerant quantum computing becomes reality.",
        "quantum"
      );

      expect(result.matchedKeywords.some(k => k.includes("[quantum]"))).toBe(
        true
      );
    });

    it("should detect fusion-specific keywords", () => {
      const result = calculateBreakthroughScore(
        "Nuclear fusion achieves ignition milestone",
        "Net energy gain demonstrated with Q factor greater than 1.",
        "fusion"
      );

      expect(result.matchedKeywords.some(k => k.includes("[fusion]"))).toBe(
        true
      );
    });

    it("should detect robotics-specific keywords", () => {
      const result = calculateBreakthroughScore(
        "Humanoid robots enter mass production",
        "General purpose robot demonstrates autonomous capabilities.",
        "robotics"
      );

      expect(result.matchedKeywords.some(k => k.includes("[robotics]"))).toBe(
        true
      );
    });

    it("should cap score at 100", () => {
      const result = calculateBreakthroughScore(
        "Breakthrough revolutionary groundbreaking unprecedented world first historic game-changing paradigm shift milestone landmark transformative",
        "Record record-breaking new record surpasses exceeds achieves demonstrates proves validates confirms major advance significant progress key discovery important finding",
        "ai"
      );

      expect(result.score).toBeLessThanOrEqual(100);
    });

    it("should be case insensitive", () => {
      const result1 = calculateBreakthroughScore(
        "BREAKTHROUGH in science",
        null,
        "general"
      );
      const result2 = calculateBreakthroughScore(
        "breakthrough in science",
        null,
        "general"
      );

      expect(result1.score).toBe(result2.score);
    });

    it("should handle null summary", () => {
      const result = calculateBreakthroughScore(
        "Breakthrough discovery announced",
        null,
        "general"
      );

      expect(result.score).toBeGreaterThan(0);
      expect(result.matchedKeywords).toContain("breakthrough");
    });

    it("should return correct severity levels", () => {
      // Low severity (score < 40)
      const lowResult = calculateBreakthroughScore(
        "New research published",
        "First results are promising.",
        "general"
      );
      expect(["low", "medium"]).toContain(lowResult.severity);

      // Medium severity (score 40-59)
      const mediumResult = calculateBreakthroughScore(
        "Breakthrough announced",
        "New findings published.",
        "general"
      );
      expect(["medium", "high"]).toContain(mediumResult.severity);
    });
  });
});

describe("breakthrough false alarms", () => {
  it("ignores text the publisher adds to every item", () => {
    const { score } = calculateBreakthroughScore(
      "Marginals before conditionals",
      "arXiv:2603.12378v1 Announce Type: new \nAbstract: We study order.",
      "ai"
    );
    expect(score).toBe(0);
    expect(
      calculateBreakthroughScore(
        "Quarterly results",
        "Sales grew.\nThe post Quarterly results appeared first on EE Times.",
        "compute"
      ).score
    ).toBe(0);
  });

  it("does not find keywords inside other words", () => {
    expect(
      calculateBreakthroughScore("Imaging news from recordings", null, "ai")
        .matchedKeywords
    ).toEqual([]);
  });

  it("alerts only about articles from the last week", () => {
    const now = new Date("2026-12-27T00:00:00Z");
    expect(isRecentEnoughToAlert(new Date("2026-12-22"), now)).toBe(true);
    expect(isRecentEnoughToAlert(new Date("2026-03-15"), now)).toBe(false);
    expect(isRecentEnoughToAlert(null, now)).toBe(false);
  });
});
