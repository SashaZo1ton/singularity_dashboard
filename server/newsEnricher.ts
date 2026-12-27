import { getDb } from "./db";
import { newsArticles } from "../drizzle/schema";
import { and, desc, eq, gte, inArray } from "drizzle-orm";
import { invokeLLM } from "./_core/llm";
import {
  canonicalSourceId,
  getSourceTier,
  NEWS_SOURCES,
} from "@shared/newsSources";
import { claimNewsAiCall } from "./pipelineState";
import type { NewsCategory } from "@shared/categories";

/** The scheduler's request is cut off after about 125 seconds in total. */
const LLM_TIMEOUT_MS = 30_000;

/**
 * LLM enrichment result for a single article
 */
interface EnrichmentResult {
  /** 0-100 */
  relevanceScore: number;
  /** One-sentence summary */
  aiSummary: string;
  category: NewsCategory;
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
      timeoutMs: LLM_TIMEOUT_MS,
      messages: [
        {
          role: "system",
          content: `You are an AI analyst for the Singularity Index Dashboard, which tracks progress toward technological singularity across 6 domains: AI, Quantum Computing, Robotics, Nuclear Fusion, Compute/Semiconductors, and Cybersecurity (AI/robot security incidents).

For each article, return a JSON array with objects containing:
- id: the article ID number
- relevanceScore: integer 0-100 (how relevant this article is to singularity/technological acceleration topics — 0=irrelevant, 50=somewhat relevant, 100=directly about breakthrough)
- aiSummary: one concise sentence (max 120 chars) summarizing the key finding or news
- category: one of "ai", "quantum", "robotics", "fusion", "compute", "cybersecurity", "general"

Use "fusion" only for nuclear fusion. Conventional nuclear power (fission, SMRs, plant operations) is "general".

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

/** The feed never shows anything older, so scoring it would waste LLM budget. */
const ENRICH_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

/** Consecutive failed LLM calls after which a run gives up until the next one. */
const MAX_FAILED_BATCHES = 2;

/**
 * Enrich unenriched articles with LLM classification, newest first.
 * An article the LLM did not answer for stays queued for the next run, and so
 * does everything beyond the daily call allowance.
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
    .where(
      and(
        eq(newsArticles.llmEnriched, false),
        inArray(
          newsArticles.source,
          NEWS_SOURCES.map(s => s.id)
        ),
        gte(newsArticles.publishedAt, new Date(Date.now() - ENRICH_MAX_AGE_MS))
      )
    )
    .orderBy(desc(newsArticles.publishedAt), desc(newsArticles.id))
    .limit(limit);

  if (unenriched.length === 0) {
    console.log("[NewsEnricher] No unenriched articles found");
    return { enriched: 0, errors: 0 };
  }

  console.log(`[NewsEnricher] Enriching ${unenriched.length} articles...`);

  let enriched = 0;
  let errors = 0;
  let failedBatches = 0;
  const BATCH_SIZE = 5;

  for (let i = 0; i < unenriched.length; i += BATCH_SIZE) {
    const batch = unenriched.slice(i, i + BATCH_SIZE);
    if (!(await claimNewsAiCall())) {
      console.log("[NewsEnricher] Daily LLM allowance used up");
      break;
    }
    const results = await enrichBatch(batch);

    failedBatches = results.size === 0 ? failedBatches + 1 : 0;
    if (failedBatches >= MAX_FAILED_BATCHES) {
      errors += batch.length;
      console.error("[NewsEnricher] LLM keeps failing, stopping this run");
      break;
    }

    for (const article of batch) {
      const result = results.get(article.id);
      if (!result) {
        errors++;
        continue;
      }
      const tier = getSourceTier(canonicalSourceId(article.source));

      try {
        await db
          .update(newsArticles)
          .set({
            relevanceScore: result.relevanceScore,
            aiSummary: result.aiSummary || null,
            category: result.category,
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
 * Recompute `source` and `sourceTier` for every article.
 *
 * Historically the `source` column held a slug of the display name
 * ("mit_technology_review") while the tier table was keyed by identifier
 * ("mit_tech_review"), so most lookups missed and defaulted to tier 3 — Nature,
 * arXiv, IEEE and The Robot Report were all shown as "Tier 3: Tech media".
 * This normalises legacy values onto the registry ids and writes the correct
 * tier. Safe to re-run; rows already correct are skipped.
 */
export async function backfillSourceTiers(): Promise<number> {
  const db = await getDb();
  if (!db) return 0;

  const all = await db
    .select({
      id: newsArticles.id,
      source: newsArticles.source,
      sourceTier: newsArticles.sourceTier,
    })
    .from(newsArticles);

  let updated = 0;

  for (const article of all) {
    const canonical = canonicalSourceId(article.source);
    const tier = getSourceTier(canonical);

    if (canonical === article.source && tier === article.sourceTier) continue;

    await db
      .update(newsArticles)
      .set({ source: canonical, sourceTier: tier })
      .where(eq(newsArticles.id, article.id));
    updated++;
  }

  return updated;
}
