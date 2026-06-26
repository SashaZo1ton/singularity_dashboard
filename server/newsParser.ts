import { getDb } from "./db";
import { newsArticles, InsertNewsArticle } from "../drizzle/schema";
import { eq, desc, and, gte, sql } from "drizzle-orm";
import crypto from "crypto";

// RSS Feed URLs from authoritative sources
const NEWS_SOURCES = {
  // Nature - Top scientific journal
  nature: {
    name: "Nature",
    feeds: [
      { url: "https://www.nature.com/nature.rss", category: "general" as const },
      { url: "https://www.nature.com/subjects/artificial-intelligence.rss", category: "ai" as const },
      { url: "https://www.nature.com/subjects/quantum-physics.rss", category: "quantum" as const },
      { url: "https://www.nature.com/subjects/robotics.rss", category: "robotics" as const },
    ],
  },
  // Science Magazine - AAAS
  science: {
    name: "Science",
    feeds: [
      { url: "https://www.science.org/rss/news_current.xml", category: "general" as const },
    ],
  },
  // arXiv - Preprints
  arxiv: {
    name: "arXiv",
    feeds: [
      { url: "https://rss.arxiv.org/rss/cs.AI", category: "ai" as const },
      { url: "https://rss.arxiv.org/rss/cs.RO", category: "robotics" as const },
      { url: "https://rss.arxiv.org/rss/quant-ph", category: "quantum" as const },
      { url: "https://rss.arxiv.org/rss/cs.LG", category: "ai" as const },
    ],
  },
  // MIT Technology Review
  mit_tech_review: {
    name: "MIT Technology Review",
    feeds: [
      { url: "https://www.technologyreview.com/feed/", category: "general" as const },
    ],
  },
  // IEEE Spectrum
  ieee: {
    name: "IEEE Spectrum",
    feeds: [
      { url: "https://spectrum.ieee.org/feeds/feed.rss", category: "general" as const },
    ],
  },
  // Wired
  wired: {
    name: "Wired",
    feeds: [
      { url: "https://www.wired.com/feed/rss", category: "general" as const },
    ],
  },
  // Ars Technica - Science
  ars_technica: {
    name: "Ars Technica",
    feeds: [
      { url: "https://feeds.arstechnica.com/arstechnica/science", category: "general" as const },
    ],
  },
  // The Verge - Tech
  the_verge: {
    name: "The Verge",
    feeds: [
      { url: "https://www.theverge.com/rss/index.xml", category: "general" as const },
    ],
  },
  // TechCrunch - AI
  techcrunch: {
    name: "TechCrunch",
    feeds: [
      { url: "https://techcrunch.com/category/artificial-intelligence/feed/", category: "ai" as const },
    ],
  },
  // === NEW SOURCES (Tier 1 — Lab Blogs) ===
  // OpenAI Official Blog
  openai: {
    name: "OpenAI",
    feeds: [
      { url: "https://openai.com/news/rss.xml", category: "ai" as const },
    ],
  },
  // Google DeepMind Blog
  deepmind: {
    name: "DeepMind",
    feeds: [
      { url: "https://deepmind.google/blog/feed/basic/", category: "ai" as const },
    ],
  },
  // Google AI Blog
  google_ai: {
    name: "Google AI",
    feeds: [
      { url: "https://blog.google/technology/ai/rss/", category: "ai" as const },
    ],
  },
  // Microsoft Research Blog
  microsoft_research: {
    name: "Microsoft Research",
    feeds: [
      { url: "https://www.microsoft.com/en-us/research/feed/", category: "ai" as const },
    ],
  },
  // NVIDIA Blog
  nvidia: {
    name: "NVIDIA Blog",
    feeds: [
      { url: "https://blogs.nvidia.com/feed/", category: "compute" as const },
    ],
  },
  // === NEW SOURCES (Tier 2 — Specialized Science) ===
  // ScienceDaily — Category-specific feeds
  sciencedaily: {
    name: "ScienceDaily",
    feeds: [
      { url: "https://www.sciencedaily.com/rss/computers_math/artificial_intelligence.xml", category: "ai" as const },
      { url: "https://www.sciencedaily.com/rss/matter_energy/quantum_physics.xml", category: "quantum" as const },
      { url: "https://www.sciencedaily.com/rss/computers_math/robotics.xml", category: "robotics" as const },
      { url: "https://www.sciencedaily.com/rss/matter_energy/nuclear_energy.xml", category: "fusion" as const },
    ],
  },
  // Quanta Magazine — High-quality science journalism
  quanta: {
    name: "Quanta Magazine",
    feeds: [
      { url: "https://www.quantamagazine.org/feed/", category: "general" as const },
    ],
  },
  // Science News
  science_news: {
    name: "Science News",
    feeds: [
      { url: "https://www.sciencenews.org/feed", category: "general" as const },
    ],
  },
  // === NEW SOURCES (Tier 2 — Industry Specialized) ===
  // The Robot Report — Robotics industry
  robot_report: {
    name: "The Robot Report",
    feeds: [
      { url: "https://www.therobotreport.com/feed/", category: "robotics" as const },
    ],
  },
  // EE Times — Semiconductors & Electronics
  eetimes: {
    name: "EE Times",
    feeds: [
      { url: "https://www.eetimes.com/feed/", category: "compute" as const },
    ],
  },
  // Ars Technica — Technology Lab (hardware/compute)
  ars_technica_tech: {
    name: "Ars Technica Tech",
    feeds: [
      { url: "https://feeds.arstechnica.com/arstechnica/technology-lab", category: "compute" as const },
    ],
  },
};

// Keywords for category detection
const CATEGORY_KEYWORDS = {
  ai: ["artificial intelligence", "machine learning", "deep learning", "neural network", "llm", "gpt", "claude", "gemini", "transformer", "chatbot", "language model", "ai model", "openai", "anthropic", "google ai", "meta ai"],
  quantum: ["quantum", "qubit", "superposition", "entanglement", "quantum computer", "quantum computing", "ibm quantum", "google quantum", "d-wave"],
  robotics: ["robot", "humanoid", "boston dynamics", "tesla bot", "optimus", "automation", "autonomous", "droid", "mechanical", "actuator"],
  fusion: ["fusion", "plasma", "tokamak", "iter", "nif", "nuclear fusion", "stellarator", "q-factor", "ignition", "helion"],
  compute: ["gpu", "nvidia", "amd", "chip", "semiconductor", "datacenter", "data center", "flops", "blackwell", "h100", "tpu", "accelerator"],
};

/**
 * Generate a unique source ID from URL
 */
function generateSourceId(url: string): string {
  return crypto.createHash("md5").update(url).digest("hex");
}

/**
 * Detect category based on title and summary
 */
function detectCategory(title: string, summary: string): "ai" | "quantum" | "robotics" | "fusion" | "compute" | "general" {
  const text = `${title} ${summary}`.toLowerCase();
  
  for (const [category, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    for (const keyword of keywords) {
      if (text.includes(keyword)) {
        return category as "ai" | "quantum" | "robotics" | "fusion" | "compute";
      }
    }
  }
  
  return "general";
}

/**
 * Parse RSS XML and extract articles
 */
function parseRSSXML(xml: string, sourceName: string, defaultCategory: "ai" | "quantum" | "robotics" | "fusion" | "compute" | "general"): Omit<InsertNewsArticle, "id">[] {
  const articles: Omit<InsertNewsArticle, "id">[] = [];
  
  // Simple XML parsing for RSS items
  const itemRegex = /<item[^>]*>([\s\S]*?)<\/item>/gi;
  const entryRegex = /<entry[^>]*>([\s\S]*?)<\/entry>/gi;
  
  const items = xml.match(itemRegex) || xml.match(entryRegex) || [];
  
  for (const item of items.slice(0, 20)) { // Limit to 20 items per feed
    try {
      // Extract title
      const titleMatch = item.match(/<title[^>]*>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/title>/i);
      const title = titleMatch?.[1]?.trim().replace(/<[^>]+>/g, "") || "";
      
      // Extract link
      const linkMatch = item.match(/<link[^>]*>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/link>/i) ||
                        item.match(/<link[^>]*href="([^"]+)"/i) ||
                        item.match(/<id[^>]*>([\s\S]*?)<\/id>/i);
      const url = linkMatch?.[1]?.trim() || "";
      
      // Extract description/summary
      const descMatch = item.match(/<description[^>]*>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/description>/i) ||
                        item.match(/<summary[^>]*>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/summary>/i) ||
                        item.match(/<content[^>]*>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/content>/i);
      let summary = descMatch?.[1]?.trim().replace(/<[^>]+>/g, "").substring(0, 500) || "";
      
      // Extract published date
      const dateMatch = item.match(/<pubDate[^>]*>([\s\S]*?)<\/pubDate>/i) ||
                        item.match(/<published[^>]*>([\s\S]*?)<\/published>/i) ||
                        item.match(/<updated[^>]*>([\s\S]*?)<\/updated>/i) ||
                        item.match(/<dc:date[^>]*>([\s\S]*?)<\/dc:date>/i);
      const publishedAt = dateMatch?.[1] ? new Date(dateMatch[1].trim()) : new Date();
      
      // Extract author
      const authorMatch = item.match(/<author[^>]*>(?:<name>)?([\s\S]*?)(?:<\/name>)?<\/author>/i) ||
                          item.match(/<dc:creator[^>]*>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/dc:creator>/i);
      const authorRaw = authorMatch?.[1]?.trim().replace(/<[^>]+>/g, "") || null;
      const author = authorRaw ? authorRaw.substring(0, 500) : null;
      
      // Extract image
      const imageMatch = item.match(/<media:thumbnail[^>]*url="([^"]+)"/i) ||
                         item.match(/<enclosure[^>]*url="([^"]+)"[^>]*type="image/i) ||
                         item.match(/<media:content[^>]*url="([^"]+)"/i);
      const imageUrl = imageMatch?.[1] || null;
      
      if (title && url) {
        const detectedCategory = detectCategory(title, summary);
        const category = detectedCategory !== "general" ? detectedCategory : defaultCategory;
        
        articles.push({
          sourceId: generateSourceId(url),
          source: sourceName.toLowerCase().replace(/\s+/g, "_"),
          category,
          title,
          summary: summary || null,
          url,
          author,
          publishedAt: isNaN(publishedAt.getTime()) ? new Date() : publishedAt,
          imageUrl,
          isFeatured: false,
          fetchedAt: new Date(),
        });
      }
    } catch (e) {
      console.error("Error parsing RSS item:", e);
    }
  }
  
  return articles;
}

/**
 * Fetch and parse a single RSS feed
 */
async function fetchFeed(feedUrl: string, sourceName: string, defaultCategory: "ai" | "quantum" | "robotics" | "fusion" | "compute" | "general"): Promise<Omit<InsertNewsArticle, "id">[]> {
  try {
    const response = await fetch(feedUrl, {
      headers: {
        "User-Agent": "SingularityDashboard/1.0 (News Aggregator)",
        "Accept": "application/rss+xml, application/xml, text/xml, */*",
      },
      signal: AbortSignal.timeout(10000), // 10s timeout
    });
    
    if (!response.ok) {
      console.warn(`Failed to fetch ${feedUrl}: ${response.status}`);
      return [];
    }
    
    const xml = await response.text();
    return parseRSSXML(xml, sourceName, defaultCategory);
  } catch (error) {
    console.warn(`Error fetching ${feedUrl}:`, error);
    return [];
  }
}

/**
 * Fetch all news from all sources and save to database
 */
export async function fetchAllNews(): Promise<{ added: number; updated: number; errors: number }> {
  const db = await getDb();
  if (!db) {
    console.warn("[NewsParser] Database not available");
    return { added: 0, updated: 0, errors: 1 };
  }
  
  let added = 0;
  let updated = 0;
  let errors = 0;
  
  for (const [sourceKey, sourceConfig] of Object.entries(NEWS_SOURCES)) {
    for (const feed of sourceConfig.feeds) {
      try {
        const articles = await fetchFeed(feed.url, sourceConfig.name, feed.category);
        
        for (const article of articles) {
          try {
            // Check if article already exists
            const existing = await db
              .select()
              .from(newsArticles)
              .where(eq(newsArticles.sourceId, article.sourceId))
              .limit(1);
            
            if (existing.length === 0) {
              // Insert new article
              await db.insert(newsArticles).values(article);
              added++;
            } else {
              // Update existing article if needed
              await db
                .update(newsArticles)
                .set({
                  title: article.title,
                  summary: article.summary,
                  fetchedAt: new Date(),
                })
                .where(eq(newsArticles.sourceId, article.sourceId));
              updated++;
            }
          } catch (e) {
            console.error("Error saving article:", e);
            errors++;
          }
        }
      } catch (e) {
        console.error(`Error processing feed ${feed.url}:`, e);
        errors++;
      }
    }
  }
  
  return { added, updated, errors };
}

/**
 * Get news articles with optional filtering
 */
export async function getNews(options: {
  category?: "ai" | "quantum" | "robotics" | "fusion" | "compute" | "general" | "all";
  source?: string;
  limit?: number;
  offset?: number;
  hoursAgo?: number;
  sortBy?: "date" | "relevance";
  minRelevance?: number;
}) {
  const db = await getDb();
  if (!db) {
    console.warn("[NewsParser] Database not available");
    return [];
  }
  
  const { category = "all", source, limit = 50, offset = 0, hoursAgo = 168, sortBy = "date", minRelevance = 0 } = options;
  
  const conditions = [];
  
  if (category && category !== "all") {
    conditions.push(eq(newsArticles.category, category));
  }
  
  if (source) {
    conditions.push(eq(newsArticles.source, source));
  }
  
  if (hoursAgo > 0) {
    const cutoffDate = new Date(Date.now() - hoursAgo * 60 * 60 * 1000);
    conditions.push(gte(newsArticles.publishedAt, cutoffDate));
  }

  // Filter by minimum relevance score (only applies to LLM-enriched articles when minRelevance > 0)
  if (minRelevance > 0) {
    conditions.push(gte(newsArticles.relevanceScore, minRelevance));
  }
  
  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  // Choose sort order
  const orderClause = sortBy === "relevance"
    ? [desc(newsArticles.relevanceScore), desc(newsArticles.publishedAt)]
    : [desc(newsArticles.publishedAt)];
  
  const articles = await db
    .select()
    .from(newsArticles)
    .where(whereClause)
    .orderBy(...orderClause)
    .limit(limit)
    .offset(offset);
  
  return articles;
}

/**
 * Get news statistics
 */
export async function getNewsStats() {
  const db = await getDb();
  if (!db) {
    console.warn("[NewsParser] Database not available");
    return { total: 0, byCategory: [], bySource: [] };
  }
  
  const stats = await db
    .select({
      category: newsArticles.category,
      count: sql<number>`count(*)`,
    })
    .from(newsArticles)
    .groupBy(newsArticles.category);
  
  const sourceStats = await db
    .select({
      source: newsArticles.source,
      count: sql<number>`count(*)`,
    })
    .from(newsArticles)
    .groupBy(newsArticles.source);
  
  const total = await db
    .select({ count: sql<number>`count(*)` })
    .from(newsArticles);
  
  return {
    total: total[0]?.count || 0,
    byCategory: stats,
    bySource: sourceStats,
  };
}

/**
 * Delete old news articles (older than specified days)
 */
export async function cleanupOldNews(daysOld: number = 30) {
  const db = await getDb();
  if (!db) {
    console.warn("[NewsParser] Database not available");
    return null;
  }
  
  const cutoffDate = new Date(Date.now() - daysOld * 24 * 60 * 60 * 1000);
  
  const result = await db
    .delete(newsArticles)
    .where(sql`${newsArticles.publishedAt} < ${cutoffDate}`);
  
  return result;
}

/**
 * Get available news sources
 */
export function getNewsSources() {
  return Object.entries(NEWS_SOURCES).map(([key, config]) => ({
    id: key,
    name: config.name,
    feedCount: config.feeds.length,
    categories: Array.from(new Set(config.feeds.map(f => f.category))),
  }));
}
