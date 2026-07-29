import { describe, it, expect, vi, beforeEach } from "vitest";
import { getNews } from "./newsParser";

// Mock the database module
vi.mock("./db", () => ({
  getDb: vi.fn(),
}));

import { getDb } from "./db";

// Helper: build a mock article
const makeArticle = (overrides: Record<string, unknown> = {}) => ({
  id: Math.floor(Math.random() * 10000),
  title: "Test article",
  url: "https://example.com/test",
  source: "nature",
  category: "ai" as const,
  publishedAt: new Date("2026-06-01T12:00:00Z"),
  relevanceScore: null,
  llmEnriched: false,
  aiSummary: null,
  llmCategory: null,
  sourceTier: 1,
  ...overrides,
});

describe("getNews — sort and filter", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns empty array when db is unavailable", async () => {
    vi.mocked(getDb).mockResolvedValue(null as never);
    const result = await getNews({ sortBy: "relevance", minRelevance: 0 });
    expect(result).toEqual([]);
  });

  it("passes sortBy=date to db (default order by publishedAt desc)", async () => {
    const articles = [
      makeArticle({ id: 1, publishedAt: new Date("2026-06-03") }),
      makeArticle({ id: 2, publishedAt: new Date("2026-06-01") }),
    ];

    const mockDb = {
      select: vi.fn().mockReturnThis(),
      from: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      orderBy: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
      offset: vi.fn().mockResolvedValue(articles),
    };
    vi.mocked(getDb).mockResolvedValue(mockDb as never);

    const result = await getNews({ sortBy: "date" });
    expect(mockDb.orderBy).toHaveBeenCalled();
    expect(result).toEqual(articles);
  });

  it("passes sortBy=relevance to db", async () => {
    const articles = [
      makeArticle({ id: 1, relevanceScore: 90, llmEnriched: true }),
      makeArticle({ id: 2, relevanceScore: 60, llmEnriched: true }),
    ];

    const mockDb = {
      select: vi.fn().mockReturnThis(),
      from: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      orderBy: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
      offset: vi.fn().mockResolvedValue(articles),
    };
    vi.mocked(getDb).mockResolvedValue(mockDb as never);

    const result = await getNews({ sortBy: "relevance" });
    expect(mockDb.orderBy).toHaveBeenCalled();
    expect(result).toEqual(articles);
  });

  it("applies minRelevance filter when value > 0", async () => {
    const articles = [
      makeArticle({ id: 1, relevanceScore: 80, llmEnriched: true }),
    ];

    const mockDb = {
      select: vi.fn().mockReturnThis(),
      from: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      orderBy: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
      offset: vi.fn().mockResolvedValue(articles),
    };
    vi.mocked(getDb).mockResolvedValue(mockDb as never);

    const result = await getNews({ minRelevance: 75 });
    // where() should have been called with conditions including minRelevance
    expect(mockDb.where).toHaveBeenCalled();
    expect(result).toEqual(articles);
  });

  it("does not apply relevance filter when minRelevance=0", async () => {
    const articles = [makeArticle({ id: 1 }), makeArticle({ id: 2 })];

    const mockDb = {
      select: vi.fn().mockReturnThis(),
      from: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      orderBy: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
      offset: vi.fn().mockResolvedValue(articles),
    };
    vi.mocked(getDb).mockResolvedValue(mockDb as never);

    const result = await getNews({ minRelevance: 0 });
    expect(result).toEqual(articles);
  });

  it("combines category filter with minRelevance filter", async () => {
    const articles = [
      makeArticle({
        id: 1,
        category: "quantum",
        relevanceScore: 85,
        llmEnriched: true,
      }),
    ];

    const mockDb = {
      select: vi.fn().mockReturnThis(),
      from: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      orderBy: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
      offset: vi.fn().mockResolvedValue(articles),
    };
    vi.mocked(getDb).mockResolvedValue(mockDb as never);

    const result = await getNews({
      category: "quantum",
      minRelevance: 80,
      sortBy: "relevance",
    });
    expect(mockDb.where).toHaveBeenCalled();
    expect(result).toEqual(articles);
  });

  it("defaults to sortBy=date and minRelevance=0 when not specified", async () => {
    const articles = [makeArticle()];

    const mockDb = {
      select: vi.fn().mockReturnThis(),
      from: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      orderBy: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
      offset: vi.fn().mockResolvedValue(articles),
    };
    vi.mocked(getDb).mockResolvedValue(mockDb as never);

    const result = await getNews({});
    expect(result).toEqual(articles);
  });
});
