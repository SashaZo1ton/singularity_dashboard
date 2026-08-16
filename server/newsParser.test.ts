import { describe, it, expect, vi, beforeEach } from "vitest";
import { getNewsSources } from "./newsParser";

// Mock the database module
vi.mock("./db", () => ({
  getDb: vi.fn().mockResolvedValue(null),
}));

describe("News Parser", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("getNewsSources", () => {
    it("should return list of news sources", () => {
      const sources = getNewsSources();

      expect(sources).toBeDefined();
      expect(Array.isArray(sources)).toBe(true);
      expect(sources.length).toBeGreaterThan(0);
    });

    it("should include required source properties", () => {
      const sources = getNewsSources();

      for (const source of sources) {
        expect(source).toHaveProperty("id");
        expect(source).toHaveProperty("name");
        expect(source).toHaveProperty("feedCount");
        expect(source).toHaveProperty("categories");
        expect(typeof source.id).toBe("string");
        expect(typeof source.name).toBe("string");
        expect(typeof source.feedCount).toBe("number");
        expect(Array.isArray(source.categories)).toBe(true);
      }
    });

    it("should include Nature Physics as a source", () => {
      const sources = getNewsSources();
      const nature = sources.find(s => s.name === "Nature Physics");

      expect(nature).toBeDefined();
      expect(nature?.feedCount).toBeGreaterThan(0);
    });

    it("should include arXiv AI as a source", () => {
      const sources = getNewsSources();
      const arxiv = sources.find(s => s.name === "arXiv AI");

      expect(arxiv).toBeDefined();
      expect(arxiv?.feedCount).toBeGreaterThan(0);
    });

    it("should include IEEE Spectrum as a source", () => {
      const sources = getNewsSources();
      const ieee = sources.find(s => s.name === "IEEE Spectrum");

      expect(ieee).toBeDefined();
    });

    it("should include MIT Technology Review as a source", () => {
      const sources = getNewsSources();
      const mit = sources.find(s => s.name === "MIT Technology Review");

      expect(mit).toBeDefined();
    });

    it("should have valid categories for each source", () => {
      const sources = getNewsSources();
      const validCategories = [
        "ai",
        "quantum",
        "robotics",
        "fusion",
        "compute",
        "cybersecurity",
        "general",
      ];

      for (const source of sources) {
        for (const category of source.categories) {
          expect(validCategories).toContain(category);
        }
      }
    });

    it("should have at least 5 different sources", () => {
      const sources = getNewsSources();
      expect(sources.length).toBeGreaterThanOrEqual(5);
    });
  });
});
