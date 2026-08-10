import { getDb } from "./db";
import {
  newsArticles,
  breakthroughAlerts,
  InsertNewsArticle,
} from "../drizzle/schema";
import { eq, desc, and, gte, sql } from "drizzle-orm";
import crypto from "crypto";

/**
 * NEWS SOURCES — Curated first-party and authoritative industry sources
 *
 * Selection criteria:
 * 1. Primary sources (lab blogs, official announcements) over aggregators
 * 2. Category-specific feeds over general tech news
 * 3. Verified RSS availability (tested Jul 2026)
 * 4. No consumer gadget/lifestyle content
 *
 * Categories: ai, quantum, robotics, fusion, compute
 */
const NEWS_SOURCES = {
  // ═══════════════════════════════════════════════════════
  // AI — Artificial Intelligence
  // ═══════════════════════════════════════════════════════

  // OpenAI Official — model launches, research, policy
  openai: {
    name: "OpenAI",
    feeds: [
      { url: "https://openai.com/news/rss.xml", category: "ai" as const },
    ],
  },
  // Hugging Face Blog — models, tooling, ecosystem (high quality)
  huggingface: {
    name: "Hugging Face",
    feeds: [
      { url: "https://huggingface.co/blog/feed.xml", category: "ai" as const },
    ],
  },
  // MIT Technology Review — AI section (editorial analysis, industry context)
  mit_tech_review: {
    name: "MIT Technology Review",
    feeds: [
      {
        url: "https://www.technologyreview.com/topic/artificial-intelligence/feed/",
        category: "ai" as const,
      },
    ],
  },
  // TechCrunch AI — industry news, funding, product launches
  techcrunch: {
    name: "TechCrunch",
    feeds: [
      {
        url: "https://techcrunch.com/category/artificial-intelligence/feed/",
        category: "ai" as const,
      },
    ],
  },
  // MarkTechPost — rapid AI paper and release summaries
  marktechpost: {
    name: "MarkTechPost",
    feeds: [
      { url: "https://www.marktechpost.com/feed/", category: "ai" as const },
    ],
  },
  // The Verge — AI section only (not general feed!)
  the_verge_ai: {
    name: "The Verge AI",
    feeds: [
      {
        url: "https://www.theverge.com/rss/ai-artificial-intelligence/index.xml",
        category: "ai" as const,
      },
    ],
  },
  // Last Week in AI — curated weekly roundup
  lastweekinai: {
    name: "Last Week in AI",
    feeds: [{ url: "https://lastweekin.ai/feed", category: "ai" as const }],
  },
  // arXiv cs.AI — primary research (limited to 10 items to avoid flood)
  arxiv_ai: {
    name: "arXiv AI",
    feeds: [
      { url: "https://rss.arxiv.org/rss/cs.AI", category: "ai" as const },
    ],
  },

  // ═══════════════════════════════════════════════════════
  // QUANTUM — Quantum Computing & Physics
  // ═══════════════════════════════════════════════════════

  // The Quantum Insider — dedicated quantum computing industry news
  quantum_insider: {
    name: "The Quantum Insider",
    feeds: [
      {
        url: "https://thequantuminsider.com/feed/",
        category: "quantum" as const,
      },
    ],
  },
  // arXiv quant-ph — primary quantum physics research
  arxiv_quantum: {
    name: "arXiv Quantum",
    feeds: [
      {
        url: "https://rss.arxiv.org/rss/quant-ph",
        category: "quantum" as const,
      },
    ],
  },
  // Nature Physics — top journal
  nature_physics: {
    name: "Nature Physics",
    feeds: [
      { url: "https://www.nature.com/nphys.rss", category: "quantum" as const },
    ],
  },

  // ═══════════════════════════════════════════════════════
  // ROBOTICS — Robots, Humanoids, Automation
  // ═══════════════════════════════════════════════════════

  // The Robot Report — dedicated robotics industry news
  robot_report: {
    name: "The Robot Report",
    feeds: [
      {
        url: "https://www.therobotreport.com/feed/",
        category: "robotics" as const,
      },
    ],
  },
  // IEEE Spectrum Robotics — authoritative engineering coverage
  ieee_robotics: {
    name: "IEEE Spectrum Robotics",
    feeds: [
      {
        url: "https://spectrum.ieee.org/feeds/topic/robotics.rss",
        category: "robotics" as const,
      },
    ],
  },
  // arXiv cs.RO — primary robotics research
  arxiv_robotics: {
    name: "arXiv Robotics",
    feeds: [
      { url: "https://rss.arxiv.org/rss/cs.RO", category: "robotics" as const },
    ],
  },

  // ═══════════════════════════════════════════════════════
  // FUSION — Nuclear Fusion & Energy
  // ═══════════════════════════════════════════════════════

  // American Nuclear Society — Nuclear Newswire (includes fusion)
  ans_nuclear: {
    name: "ANS Nuclear Newswire",
    feeds: [
      { url: "https://www.ans.org/news/feed/", category: "fusion" as const },
    ],
  },
  // World Nuclear News — global nuclear industry
  world_nuclear_news: {
    name: "World Nuclear News",
    feeds: [
      {
        url: "https://www.world-nuclear-news.org/rss",
        category: "fusion" as const,
      },
    ],
  },
  // Nature Energy — top energy research journal
  nature_energy: {
    name: "Nature Energy",
    feeds: [
      {
        url: "https://www.nature.com/nenergy.rss",
        category: "fusion" as const,
      },
    ],
  },

  // ═══════════════════════════════════════════════════════
  // COMPUTE — Semiconductors, GPUs, HPC, Data Centers
  // ═══════════════════════════════════════════════════════

  // The Next Platform — HPC, AI infrastructure, datacenter deep dives
  next_platform: {
    name: "The Next Platform",
    feeds: [
      {
        url: "https://www.nextplatform.com/feed/",
        category: "compute" as const,
      },
    ],
  },
  // Tom's Hardware — semiconductor/chip news
  toms_hardware: {
    name: "Tom's Hardware",
    feeds: [
      {
        url: "https://www.tomshardware.com/feeds/all",
        category: "compute" as const,
      },
    ],
  },
  // EE Times — semiconductor industry
  eetimes: {
    name: "EE Times",
    feeds: [
      { url: "https://www.eetimes.com/feed/", category: "compute" as const },
    ],
  },
  // SemiAnalysis — deep semiconductor analysis
  semianalysis: {
    name: "SemiAnalysis",
    feeds: [
      { url: "https://semianalysis.com/feed/", category: "compute" as const },
    ],
  },
  // Ars Technica — Technology Lab (hardware/compute focus)
  ars_technica_tech: {
    name: "Ars Technica Tech",
    feeds: [
      {
        url: "https://feeds.arstechnica.com/arstechnica/technology-lab",
        category: "compute" as const,
      },
    ],
  },

  // ═══════════════════════════════════════════════════════
  // GENERAL SCIENCE — Cross-category high-quality sources
  // ═══════════════════════════════════════════════════════

  // Science Magazine — AAAS top journal
  science: {
    name: "Science",
    feeds: [
      {
        url: "https://www.science.org/rss/news_current.xml",
        category: "general" as const,
      },
    ],
  },
  // IEEE Spectrum — general engineering/technology
  ieee_spectrum: {
    name: "IEEE Spectrum",
    feeds: [
      {
        url: "https://spectrum.ieee.org/feeds/feed.rss",
        category: "general" as const,
      },
    ],
  },
  // Ars Technica Science
  ars_technica_science: {
    name: "Ars Technica Science",
    feeds: [
      {
        url: "https://feeds.arstechnica.com/arstechnica/science",
        category: "general" as const,
      },
    ],
  },

  // ═══════════════════════════════════════════════════════
  // CYBERSECURITY — AI/Robot incidents, adversarial attacks, breaches
  // ═══════════════════════════════════════════════════════

  // The Hacker News — top cybersecurity news (AI hacks, jailbreaks, zero-days)
  the_hacker_news: {
    name: "The Hacker News",
    feeds: [
      {
        url: "https://thehackernews.com/feeds/posts/default",
        category: "cybersecurity" as const,
      },
    ],
  },
  // SecurityWeek — enterprise security, AI security incidents
  securityweek: {
    name: "SecurityWeek",
    feeds: [
      {
        url: "https://www.securityweek.com/feed/",
        category: "cybersecurity" as const,
      },
    ],
  },
  // BleepingComputer — malware, breaches, AI exploits
  bleepingcomputer: {
    name: "BleepingComputer",
    feeds: [
      {
        url: "https://www.bleepingcomputer.com/feed/",
        category: "cybersecurity" as const,
      },
    ],
  },
  // Dark Reading — AI security, cloud threats, robot vulnerabilities
  dark_reading: {
    name: "Dark Reading",
    feeds: [
      {
        url: "https://www.darkreading.com/rss.xml",
        category: "cybersecurity" as const,
      },
    ],
  },
  // Schneier on Security — expert analysis on AI/crypto/surveillance security
  schneier: {
    name: "Schneier on Security",
    feeds: [
      {
        url: "https://www.schneier.com/feed/atom/",
        category: "cybersecurity" as const,
      },
    ],
  },
};

// ═══════════════════════════════════════════════════════
// CATEGORY DETECTION — Strict keyword matching
// ═══════════════════════════════════════════════════════

const CATEGORY_KEYWORDS = {
  ai: [
    "artificial intelligence",
    "machine learning",
    "deep learning",
    "neural network",
    "llm",
    "large language model",
    "gpt",
    "claude",
    "gemini",
    "transformer",
    "chatbot",
    "language model",
    "ai model",
    "openai",
    "anthropic",
    "deepmind",
    "meta ai",
    "foundation model",
    "generative ai",
    "ai agent",
    "agi",
    "reinforcement learning",
    "computer vision",
    "natural language processing",
  ],
  quantum: [
    "quantum computer",
    "quantum computing",
    "qubit",
    "superposition",
    "entanglement",
    "quantum processor",
    "ibm quantum",
    "google quantum",
    "quantinuum",
    "ionq",
    "d-wave",
    "quantum error correction",
    "quantum supremacy",
    "quantum advantage",
    "topological qubit",
    "quantum algorithm",
    "quantum network",
    "quantum internet",
  ],
  robotics: [
    "humanoid robot",
    "boston dynamics",
    "tesla bot",
    "optimus robot",
    "figure ai",
    "unitree",
    "autonomous robot",
    "robotic arm",
    "robot manipulation",
    "legged robot",
    "drone swarm",
    "surgical robot",
    "warehouse robot",
    "cobot",
    "robot learning",
    "embodied ai",
  ],
  fusion: [
    "nuclear fusion",
    "fusion reactor",
    "tokamak",
    "iter",
    "nif",
    "national ignition facility",
    "stellarator",
    "plasma confinement",
    "q-factor",
    "fusion ignition",
    "helion",
    "commonwealth fusion",
    "fusion energy",
    "magnetic confinement",
    "inertial confinement",
    "tritium",
    "deuterium",
    "fusion power plant",
    "net energy gain",
    "nuclear energy",
    "small modular reactor",
    "smr",
    "fission",
  ],
  compute: [
    "gpu",
    "nvidia",
    "amd",
    "intel",
    "semiconductor",
    "chip",
    "datacenter",
    "data center",
    "flops",
    "exaflop",
    "blackwell",
    "h100",
    "h200",
    "b200",
    "tpu",
    "accelerator",
    "hpc",
    "supercomputer",
    "wafer",
    "tsmc",
    "asml",
    "ai infrastructure",
    "ai chip",
    "neuromorphic",
  ],
  cybersecurity: [
    "ai breach",
    "ai hack",
    "ai jailbreak",
    "adversarial attack",
    "prompt injection",
    "model poisoning",
    "data poisoning",
    "ai vulnerability",
    "ai exploit",
    "ai escape",
    "ai sandbox escape",
    "robot hack",
    "robot vulnerability",
    "robot exploit",
    "robot security",
    "drone hack",
    "autonomous vehicle hack",
    "self-driving hack",
    "deepfake attack",
    "synthetic identity",
    "ai fraud",
    "llm attack",
    "llm vulnerability",
    "chatbot exploit",
    "ai safety incident",
    "ai misalignment",
    "ai alignment failure",
    "machine learning attack",
    "model extraction",
    "model inversion",
    "neural network attack",
    "backdoor attack",
    "trojan model",
    "ai supply chain",
    "ai malware",
    "ai-powered attack",
    "cybersecurity ai",
    "ai threat",
    "ai risk",
  ],
};

// ═══════════════════════════════════════════════════════
// NOISE FILTER — Block irrelevant content
// ═══════════════════════════════════════════════════════

const NOISE_KEYWORDS = [
  // Shopping / deals
  "coupon",
  "promo code",
  "discount code",
  "deal of the day",
  "best gifts",
  "gift guide",
  "buying guide",
  "back-to-school",
  "save $",
  "score this",
  "just $",
  "starting from $",
  "pre-order",
  "on sale",
  // Consumer gadgets
  "review:",
  "hands-on:",
  "unboxing",
  "apple watch",
  "iphone",
  "galaxy s",
  "pixel phone",
  "gaming headset",
  "gaming mouse",
  "gaming keyboard",
  "gaming pc",
  "gaming laptop",
  "gaming monitor",
  "retro console",
  "neo geo",
  "playstation",
  "xbox",
  "smart home",
  "robot vacuum",
  "air purifier",
  // Software/services
  "vpn",
  "antivirus",
  "password manager",
  "streaming service",
  "netflix",
  "disney+",
  // Lifestyle
  "recipe",
  "cookbook",
  "fashion",
  "celebrity",
  "entertainment",
  "movie review",
  "sports",
  "nfl",
  "nba",
  "mlb",
  // Hardware noise (consumer-only)
  "motherboard vrm",
  "external storage",
  "testing old drives",
  "oled laptop",
  "affordable laptop",
  "budget laptop",
];

/**
 * Check if an article title is noise/irrelevant
 */
function isNoiseArticle(title: string, summary: string): boolean {
  const text = `${title} ${summary}`.toLowerCase();
  return NOISE_KEYWORDS.some(keyword => text.includes(keyword));
}

/**
 * Generate a unique source ID from URL
 */
function generateSourceId(url: string): string {
  return crypto.createHash("md5").update(url).digest("hex");
}

/**
 * Detect category based on title and summary
 */
function detectCategory(
  title: string,
  summary: string
):
  | "ai"
  | "quantum"
  | "robotics"
  | "fusion"
  | "compute"
  | "cybersecurity"
  | "general" {
  const text = `${title} ${summary}`.toLowerCase();

  // Score each category by number of keyword matches
  const scores: Record<string, number> = {
    ai: 0,
    quantum: 0,
    robotics: 0,
    fusion: 0,
    compute: 0,
    cybersecurity: 0,
  };

  for (const [category, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    for (const keyword of keywords) {
      if (text.includes(keyword)) {
        scores[category]++;
      }
    }
  }

  // Find the category with the highest score
  const maxScore = Math.max(...Object.values(scores));
  if (maxScore === 0) return "general";

  const topCategory = Object.entries(scores).find(
    ([_, score]) => score === maxScore
  )?.[0];
  return (
    (topCategory as
      | "ai"
      | "quantum"
      | "robotics"
      | "fusion"
      | "compute"
      | "cybersecurity") || "general"
  );
}

/**
 * Parse RSS XML and extract articles
 */
function parseRSSXML(
  xml: string,
  sourceName: string,
  defaultCategory:
    | "ai"
    | "quantum"
    | "robotics"
    | "fusion"
    | "compute"
    | "cybersecurity"
    | "general"
): Omit<InsertNewsArticle, "id">[] {
  const articles: Omit<InsertNewsArticle, "id">[] = [];

  // Simple XML parsing for RSS items
  const itemRegex = /<item[^>]*>([\s\S]*?)<\/item>/gi;
  const entryRegex = /<entry[^>]*>([\s\S]*?)<\/entry>/gi;

  const items = xml.match(itemRegex) || xml.match(entryRegex) || [];

  // Limit arXiv to 10 items (too many otherwise), others to 15
  const isArxiv = sourceName.toLowerCase().includes("arxiv");
  const maxItems = isArxiv ? 10 : 15;

  for (const item of items.slice(0, maxItems)) {
    try {
      // Extract title
      const titleMatch = item.match(
        /<title[^>]*>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/title>/i
      );
      const title =
        titleMatch?.[1]
          ?.trim()
          .replace(/<[^>]+>/g, "")
          .replace(/&amp;/g, "&")
          .replace(/&#8217;/g, "'")
          .replace(/&#8211;/g, "–") || "";

      // Extract link
      const linkMatch =
        item.match(
          /<link[^>]*>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/link>/i
        ) ||
        item.match(/<link[^>]*href="([^"]+)"/i) ||
        item.match(/<id[^>]*>([\s\S]*?)<\/id>/i);
      const url = linkMatch?.[1]?.trim() || "";

      // Extract description/summary
      const descMatch =
        item.match(
          /<description[^>]*>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/description>/i
        ) ||
        item.match(
          /<summary[^>]*>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/summary>/i
        ) ||
        item.match(
          /<content[^>]*>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/content>/i
        );
      const summary =
        descMatch?.[1]
          ?.trim()
          .replace(/<[^>]+>/g, "")
          .substring(0, 500) || "";

      // Extract published date
      const dateMatch =
        item.match(/<pubDate[^>]*>([\s\S]*?)<\/pubDate>/i) ||
        item.match(/<published[^>]*>([\s\S]*?)<\/published>/i) ||
        item.match(/<updated[^>]*>([\s\S]*?)<\/updated>/i) ||
        item.match(/<dc:date[^>]*>([\s\S]*?)<\/dc:date>/i);
      const publishedAt = dateMatch?.[1]
        ? new Date(dateMatch[1].trim())
        : new Date();

      // Extract author
      const authorMatch =
        item.match(
          /<author[^>]*>(?:<name>)?([\s\S]*?)(?:<\/name>)?<\/author>/i
        ) ||
        item.match(
          /<dc:creator[^>]*>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/dc:creator>/i
        );
      const authorRaw =
        authorMatch?.[1]?.trim().replace(/<[^>]+>/g, "") || null;
      const author = authorRaw ? authorRaw.substring(0, 500) : null;

      // Extract image
      const imageMatch =
        item.match(/<media:thumbnail[^>]*url="([^"]+)"/i) ||
        item.match(/<enclosure[^>]*url="([^"]+)"[^>]*type="image/i) ||
        item.match(/<media:content[^>]*url="([^"]+)"/i);
      const imageUrl = imageMatch?.[1] || null;

      if (title && url) {
        // NOISE FILTER: Skip irrelevant articles
        if (isNoiseArticle(title, summary)) {
          continue;
        }

        // For category-specific feeds, trust the feed's category unless detection strongly disagrees
        // For general feeds, use keyword detection
        let category:
          | "ai"
          | "quantum"
          | "robotics"
          | "fusion"
          | "compute"
          | "cybersecurity"
          | "general";
        if (defaultCategory !== "general") {
          // Category-specific feed: use feed category, but allow re-categorization if detection is strong
          const detectedCategory = detectCategory(title, summary);
          category = defaultCategory;
          // Only override if detection found a DIFFERENT specific category with high confidence
          if (
            detectedCategory !== "general" &&
            detectedCategory !== defaultCategory
          ) {
            // Count matches for detected vs default
            const text = `${title} ${summary}`.toLowerCase();
            const detectedScore =
              CATEGORY_KEYWORDS[detectedCategory]?.filter(k => text.includes(k))
                .length || 0;
            const defaultScore =
              CATEGORY_KEYWORDS[defaultCategory]?.filter(k => text.includes(k))
                .length || 0;
            if (detectedScore >= 2 && detectedScore > defaultScore) {
              category = detectedCategory;
            }
          }
        } else {
          // General feed: use keyword detection
          const detectedCategory = detectCategory(title, summary);
          category = detectedCategory;
        }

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
async function fetchFeed(
  feedUrl: string,
  sourceName: string,
  defaultCategory:
    | "ai"
    | "quantum"
    | "robotics"
    | "fusion"
    | "compute"
    | "cybersecurity"
    | "general"
): Promise<Omit<InsertNewsArticle, "id">[]> {
  try {
    const response = await fetch(feedUrl, {
      headers: {
        "User-Agent": "SingularityDashboard/2.0 (Research News Aggregator)",
        Accept:
          "application/rss+xml, application/xml, text/xml, application/atom+xml, */*",
      },
      signal: AbortSignal.timeout(15000), // 15s timeout (some feeds are slow)
    });

    if (!response.ok) {
      console.warn(
        `[${new Date().toLocaleTimeString()}] Failed to fetch ${feedUrl}: ${response.status}`
      );
      return [];
    }

    const xml = await response.text();
    return parseRSSXML(xml, sourceName, defaultCategory);
  } catch (error: any) {
    console.warn(
      `[${new Date().toLocaleTimeString()}] Error fetching ${feedUrl}:`,
      error?.message || error
    );
    return [];
  }
}

/**
 * Fetch all news from all sources and save to database
 */
export async function fetchAllNews(): Promise<{
  added: number;
  updated: number;
  errors: number;
}> {
  const db = await getDb();
  if (!db) {
    console.warn("[NewsParser] Database not available");
    return { added: 0, updated: 0, errors: 1 };
  }

  let added = 0;
  let updated = 0;
  let errors = 0;

  for (const sourceConfig of Object.values(NEWS_SOURCES)) {
    for (const feed of sourceConfig.feeds) {
      try {
        const articles = await fetchFeed(
          feed.url,
          sourceConfig.name,
          feed.category
        );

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
  category?:
    | "ai"
    | "quantum"
    | "robotics"
    | "fusion"
    | "compute"
    | "cybersecurity"
    | "general"
    | "all";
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

  const {
    category = "all",
    source,
    limit = 50,
    offset = 0,
    hoursAgo = 168,
    sortBy = "date",
    minRelevance = 0,
  } = options;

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
  const orderClause =
    sortBy === "relevance"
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
export async function cleanupOldNews(
  daysOld: number = 30
): Promise<{ deletedArticles: number; deletedAlerts: number }> {
  const db = await getDb();
  if (!db) {
    console.warn("[NewsParser] Database not available");
    return { deletedArticles: 0, deletedAlerts: 0 };
  }

  const cutoffDate = new Date(Date.now() - daysOld * 24 * 60 * 60 * 1000);

  // Alerts reference articles by id with no foreign key, so deleting articles
  // alone left orphaned rows that the alert feed would still surface with a
  // dangling articleId. Remove the dependants first.
  const staleAlerts = await db
    .delete(breakthroughAlerts)
    .where(sql`${breakthroughAlerts.triggeredAt} < ${cutoffDate}`);

  const staleArticles = await db
    .delete(newsArticles)
    .where(sql`${newsArticles.publishedAt} < ${cutoffDate}`);

  return {
    deletedArticles: affectedRows(staleArticles),
    deletedAlerts: affectedRows(staleAlerts),
  };
}

/** mysql2 returns `[ResultSetHeader, fields]`; drizzle passes that through. */
function affectedRows(result: unknown): number {
  if (Array.isArray(result)) {
    const header = result[0] as { affectedRows?: number } | undefined;
    return header?.affectedRows ?? 0;
  }
  return (result as { affectedRows?: number })?.affectedRows ?? 0;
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
