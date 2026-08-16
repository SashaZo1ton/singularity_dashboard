import { getDb } from "./db";
import { newsArticles } from "../drizzle/schema";
import { eq, and, isNull, or } from "drizzle-orm";
import { invokeLLM } from "./_core/llm";

/**
 * Source tier mapping — credibility level per source key
 * Tier 1: Official lab blogs, top peer-reviewed journals
 * Tier 2: High-quality science journalism, specialized industry
 * Tier 3: Tech media, general science news
 * Tier 4: General tech blogs
 */
const SOURCE_TIERS: Record<string, number> = {
  // Tier 1 — Lab blogs & top journals
  nature: 1,
  science: 1,
  openai: 1,
  deepmind: 1,
  google_ai: 1,
  microsoft_research: 1,
  // Tier 2 — High-quality science journalism
  arxiv: 2,
  quanta: 2,
  science_news: 2,
  mit_tech_review: 2,
  ieee: 2,
  sciencedaily: 2,
  nvidia: 2,
  robot_report: 2,
  eetimes: 2,
  // Tier 3 — Tech media
  ars_technica: 3,
  ars_technica_tech: 3,
  wired: 3,
  the_verge: 3,
  techcrunch: 3,
  // Tier 4 — General
  general: 4,
};

/**
 * Get tier for a source key
 */
export function getSourceTier(sourceKey: string): number {
  return SOURCE_TIERS[sourceKey.toLowerCase()] ?? 3;
}

/**
 * LLM enrichment result for a single article
 */
interface EnrichmentResult {
  relevanceScore: number; // 0-100
  aiSummary: string; // 1-sentence summary
  category:
    | "ai"
    | "quantum"
    | "robotics"
    | "fusion"
    | "compute"
    | "cybersecurity"
    | "general";
}

/**
 * Enrich a batch of articles using LLM
 * Processes up to 5 articles per LLM call to save tokens
 */
async function enrichBatch(
  articles: Array<{
    id: number;
    title: string;
    summary: string | null;
    source: string;
  }>
): Promise<Map<number, EnrichmentResult>> {
  const results = new Map<number, EnrichmentResult>();

  if (articles.length === 0) return results;

  const articlesText = articles
    .map(
      (a, i) =>
        `[${i + 1}] ID:${a.id}\nTitle: ${a.title}\nSummary: ${a.summary?.substring(0, 300) || "N/A"}\nSource: ${a.source}`
    )
    .join("\n\n");

  try {
    const response = await invokeLLM({
      messages: [
        {
          role: "system",
          content: `You are an AI analyst for the Singularity Index Dashboard, which tracks progress toward technological singularity across 6 domains: AI, Quantum Computing, Robotics, Nuclear Fusion, Compute/Semiconductors, and Cybersecurity (AI/robot security incidents).

For each article, return a JSON array with objects containing:
- id: the article ID number
- relevanceScore: integer 0-100 (how relevant this article is to singularity/technological acceleration topics — 0=irrelevant, 50=somewhat relevant, 100=directly about breakthrough)
- aiSummary: one concise sentence (max 120 chars) summarizing the key finding or news
- category: one of "ai", "quantum", "robotics", "fusion", "compute", "cybersecurity", "general"

Be strict with relevanceScore: only score 80+ for genuine breakthroughs or major milestones. Most articles should score 30-70.`,
        },
        {
          role: "user",
          content: `Analyze these ${articles.length} articles and return a JSON array:\n\n${articlesText}`,
        },
      ],
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "article_enrichments",
          strict: true,
          schema: {
            type: "object",
            properties: {
              enrichments: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    id: { type: "integer" },
                    relevanceScore: {
                      type: "integer",
                      description: "0-100 relevance to singularity topics",
                    },
                    aiSummary: {
                      type: "string",
                      description: "One sentence max 120 chars",
                    },
                    category: {
                      type: "string",
                      enum: [
                        "ai",
                        "quantum",
                        "robotics",
                        "fusion",
                        "compute",
                        "cybersecurity",
                        "general",
                      ],
                    },
                  },
                  required: ["id", "relevanceScore", "aiSummary", "category"],
                  additionalProperties: false,
                },
              },
            },
            required: ["enrichments"],
            additionalProperties: false,
          },
        },
      },
    });

    const content = response.choices?.[0]?.message?.content;
    if (!content) return results;

    const parsed = JSON.parse(
      typeof content === "string" ? content : JSON.stringify(content)
    );
    const enrichments = parsed.enrichments as Array<{
      id: number;
      relevanceScore: number;
      aiSummary: string;
      category: string;
    }>;

    for (const e of enrichments) {
      results.set(e.id, {
        relevanceScore: Math.max(0, Math.min(100, e.relevanceScore)),
        aiSummary: e.aiSummary?.substring(0, 500) || "",
        category: e.category as EnrichmentResult["category"],
      });
    }
  } catch (error) {
    console.error("[NewsEnricher] LLM batch error:", error);
  }

  return results;
}

/**
 * Enrich unenriched articles with LLM classification
 * Processes in batches of 5 to avoid token limits
 * @param limit Max articles to enrich per run (default 20)
 */
export async function enrichNewArticles(
  limit = 20
): Promise<{ enriched: number; errors: number }> {
  const db = await getDb();
  if (!db) {
    console.warn("[NewsEnricher] Database not available");
    return { enriched: 0, errors: 1 };
  }

  // Find articles that haven't been LLM-enriched yet
  const unenriched = await db
    .select({
      id: newsArticles.id,
      title: newsArticles.title,
      summary: newsArticles.summary,
      source: newsArticles.source,
    })
    .from(newsArticles)
    .where(eq(newsArticles.llmEnriched, false))
    .orderBy(newsArticles.createdAt)
    .limit(limit);

  if (unenriched.length === 0) {
    console.log("[NewsEnricher] No unenriched articles found");
    return { enriched: 0, errors: 0 };
  }

  console.log(`[NewsEnricher] Enriching ${unenriched.length} articles...`);

  let enriched = 0;
  let errors = 0;
  const BATCH_SIZE = 5;

  for (let i = 0; i < unenriched.length; i += BATCH_SIZE) {
    const batch = unenriched.slice(i, i + BATCH_SIZE);
    const results = await enrichBatch(batch);

    for (const article of batch) {
      const result = results.get(article.id);
      const tier = getSourceTier(article.source);

      try {
        await db
          .update(newsArticles)
          .set({
            relevanceScore: result?.relevanceScore ?? 50,
            aiSummary: result?.aiSummary ?? null,
            category: result?.category ?? "general",
            sourceTier: tier,
            llmEnriched: true,
          })
          .where(eq(newsArticles.id, article.id));
        enriched++;
      } catch (e) {
        console.error(
          `[NewsEnricher] Error updating article ${article.id}:`,
          e
        );
        errors++;
      }
    }

    // Small delay between batches to avoid rate limiting
    if (i + BATCH_SIZE < unenriched.length) {
      await new Promise(resolve => setTimeout(resolve, 500));
    }
  }

  console.log(`[NewsEnricher] Done: ${enriched} enriched, ${errors} errors`);
  return { enriched, errors };
}

/**
 * Backfill tier for all articles (run once after adding new sources)
 */
export async function backfillSourceTiers(): Promise<number> {
  const db = await getDb();
  if (!db) return 0;

  const all = await db
    .select({ id: newsArticles.id, source: newsArticles.source })
    .from(newsArticles);

  let updated = 0;
  for (const article of all) {
    const tier = getSourceTier(article.source);
    await db
      .update(newsArticles)
      .set({ sourceTier: tier })
      .where(eq(newsArticles.id, article.id));
    updated++;
  }

  return updated;
}
