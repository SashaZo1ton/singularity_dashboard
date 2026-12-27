import type { NewsCategory } from "./categories";

/**
 * The news source registry — one record per outlet, used by everything.
 *
 * Previously this information lived in three places that had silently fallen
 * out of sync:
 *
 *   - `newsParser.NEWS_SOURCES` keyed sources by an identifier, but wrote a
 *     slug derived from the *display name* into the database
 *     ("MIT Technology Review" -> "mit_technology_review").
 *   - `newsEnricher.SOURCE_TIERS` looked tiers up by the *identifier*
 *     ("mit_tech_review"), so almost every lookup missed and fell back to
 *     tier 3. Nature Physics, arXiv, IEEE and The Robot Report were all being
 *     labelled "Tier 3: Tech media" in the UI.
 *   - `NewsFeed.SOURCE_NAMES` mapped yet another set of keys for display, most
 *     of which matched neither of the above.
 *
 * `id` is now the single identifier: it is what goes in the database, what the
 * tier lookup uses, and what the UI renders a display name from.
 */

/**
 * Credibility tiers.
 * 1 — primary sources: lab announcements, top peer-reviewed journals
 * 2 — specialist science journalism and preprint servers
 * 3 — general tech media
 * 4 — aggregators and everything unclassified
 */
export type SourceTier = 1 | 2 | 3 | 4;

export const TIER_LABELS: Record<SourceTier, string> = {
  1: "Tier 1: Lab announcements & peer-reviewed journals (highest credibility)",
  2: "Tier 2: Specialist science journalism & preprints",
  3: "Tier 3: Tech media",
  4: "Tier 4: Aggregators & unclassified",
};

export interface NewsFeedConfig {
  url: string;
  category: NewsCategory;
}

export interface NewsSource {
  /** Stable identifier. Stored in `news_articles.source`. Never change these. */
  id: string;
  /** Human-readable name for the UI. */
  name: string;
  tier: SourceTier;
  feeds: NewsFeedConfig[];
  /**
   * The outlet covers index topics only, so its items skip the topic check.
   * Leave unset for anything broader: those items must name a topic.
   */
  onTopic?: boolean;
}

/** Default tier for a source we do not recognise. */
export const DEFAULT_TIER: SourceTier = 4;

export const NEWS_SOURCES: readonly NewsSource[] = [
  // ── AI ─────────────────────────────────────────────────────────────────────
  {
    id: "openai",
    name: "OpenAI",
    tier: 1,
    onTopic: true,
    feeds: [{ url: "https://openai.com/news/rss.xml", category: "ai" }],
  },
  {
    id: "huggingface",
    name: "Hugging Face",
    tier: 2,
    onTopic: true,
    feeds: [{ url: "https://huggingface.co/blog/feed.xml", category: "ai" }],
  },
  {
    id: "techcrunch",
    name: "TechCrunch",
    tier: 3,
    feeds: [
      {
        url: "https://techcrunch.com/category/artificial-intelligence/feed/",
        category: "ai",
      },
    ],
  },
  {
    id: "marktechpost",
    name: "MarkTechPost",
    tier: 4,
    onTopic: true,
    feeds: [{ url: "https://www.marktechpost.com/feed/", category: "ai" }],
  },
  {
    id: "the_verge_ai",
    name: "The Verge AI",
    tier: 3,
    feeds: [
      {
        url: "https://www.theverge.com/rss/ai-artificial-intelligence/index.xml",
        category: "ai",
      },
    ],
  },
  {
    id: "arxiv_ai",
    name: "arXiv cs.AI",
    tier: 2,
    onTopic: true,
    feeds: [{ url: "https://rss.arxiv.org/rss/cs.AI", category: "ai" }],
  },

  // ── Quantum ────────────────────────────────────────────────────────────────
  {
    id: "arxiv_quantum",
    name: "arXiv quant-ph",
    tier: 2,
    onTopic: true,
    feeds: [{ url: "https://rss.arxiv.org/rss/quant-ph", category: "quantum" }],
  },
  {
    id: "nature_physics",
    name: "Nature Physics",
    tier: 1,
    feeds: [{ url: "https://www.nature.com/nphys.rss", category: "quantum" }],
  },

  // ── Robotics ───────────────────────────────────────────────────────────────
  {
    id: "robot_report",
    name: "The Robot Report",
    tier: 2,
    onTopic: true,
    feeds: [
      { url: "https://www.therobotreport.com/feed/", category: "robotics" },
    ],
  },
  {
    id: "ieee_robotics",
    name: "IEEE Spectrum Robotics",
    tier: 2,
    onTopic: true,
    feeds: [
      {
        url: "https://spectrum.ieee.org/feeds/topic/robotics.rss",
        category: "robotics",
      },
    ],
  },
  {
    id: "arxiv_robotics",
    name: "arXiv cs.RO",
    tier: 2,
    onTopic: true,
    feeds: [{ url: "https://rss.arxiv.org/rss/cs.RO", category: "robotics" }],
  },

  // ── Fusion ─────────────────────────────────────────────────────────────────
  {
    id: "world_nuclear_news",
    name: "World Nuclear News",
    tier: 2,
    feeds: [
      { url: "https://www.world-nuclear-news.org/rss", category: "fusion" },
    ],
  },
  {
    id: "nature_energy",
    name: "Nature Energy",
    tier: 1,
    feeds: [{ url: "https://www.nature.com/nenergy.rss", category: "fusion" }],
  },

  // ── Compute ────────────────────────────────────────────────────────────────
  {
    id: "next_platform",
    name: "The Next Platform",
    tier: 2,
    feeds: [{ url: "https://www.nextplatform.com/feed/", category: "compute" }],
  },
  {
    id: "eetimes",
    name: "EE Times",
    tier: 2,
    feeds: [{ url: "https://www.eetimes.com/feed/", category: "compute" }],
  },
  {
    id: "ars_technica_tech",
    name: "Ars Technica Tech",
    tier: 3,
    feeds: [
      {
        url: "https://feeds.arstechnica.com/arstechnica/technology-lab",
        category: "compute",
      },
    ],
  },

  // ── General science ────────────────────────────────────────────────────────
  {
    id: "ieee_spectrum",
    name: "IEEE Spectrum",
    tier: 2,
    feeds: [
      { url: "https://spectrum.ieee.org/feeds/feed.rss", category: "general" },
    ],
  },
  {
    id: "ars_technica_science",
    name: "Ars Technica Science",
    tier: 3,
    feeds: [
      {
        url: "https://feeds.arstechnica.com/arstechnica/science",
        category: "general",
      },
    ],
  },

  // ── Cybersecurity ──────────────────────────────────────────────────────────
  {
    id: "the_hacker_news",
    name: "The Hacker News",
    tier: 3,
    feeds: [
      {
        url: "https://thehackernews.com/feeds/posts/default",
        category: "cybersecurity",
      },
    ],
  },
  {
    id: "securityweek",
    name: "SecurityWeek",
    tier: 3,
    feeds: [
      { url: "https://www.securityweek.com/feed/", category: "cybersecurity" },
    ],
  },
  {
    id: "bleepingcomputer",
    name: "BleepingComputer",
    tier: 3,
    feeds: [
      {
        url: "https://www.bleepingcomputer.com/feed/",
        category: "cybersecurity",
      },
    ],
  },
  {
    id: "dark_reading",
    name: "Dark Reading",
    tier: 3,
    feeds: [
      { url: "https://www.darkreading.com/rss.xml", category: "cybersecurity" },
    ],
  },
  {
    id: "schneier",
    name: "Schneier on Security",
    tier: 2,
    feeds: [
      { url: "https://www.schneier.com/feed/atom/", category: "cybersecurity" },
    ],
  },

  // ── Phys.org network ───────────────────────────────────────────────────────
  // Feeds are free for commercial use if credited, linked and left unaltered.
  {
    id: "techxplore",
    name: "TechXplore",
    tier: 3,
    feeds: [
      {
        url: "https://techxplore.com/rss-feed/robotics-news/",
        category: "robotics",
      },
      {
        url: "https://techxplore.com/rss-feed/machine-learning-ai-news/",
        category: "ai",
      },
      {
        url: "https://techxplore.com/rss-feed/breaking/semiconductors-news/",
        category: "compute",
      },
    ],
  },
  {
    id: "phys_org",
    name: "Phys.org",
    tier: 3,
    feeds: [
      {
        url: "https://phys.org/rss-feed/physics-news/quantum-physics/",
        category: "quantum",
      },
      {
        url: "https://phys.org/rss-feed/physics-news/plasma/",
        category: "fusion",
      },
    ],
  },
] as const;

/**
 * No longer collected or listed: their terms forbid commercial use or automated
 * collection. Kept so that saved bookmarks still show a proper name.
 */
export const RETIRED_SOURCES: readonly NewsSource[] = [
  { id: "science", name: "Science", tier: 1, feeds: [] },
  { id: "mit_tech_review", name: "MIT Technology Review", tier: 2, feeds: [] },
  { id: "toms_hardware", name: "Tom's Hardware", tier: 3, feeds: [] },
  { id: "ans_nuclear", name: "ANS Nuclear Newswire", tier: 2, feeds: [] },
  { id: "quantum_insider", name: "The Quantum Insider", tier: 3, feeds: [] },
  { id: "lastweekinai", name: "Last Week in AI", tier: 4, feeds: [] },
  { id: "semianalysis", name: "SemiAnalysis", tier: 2, feeds: [] },
];

const BY_ID = new Map(
  [...NEWS_SOURCES, ...RETIRED_SOURCES].map(s => [s.id, s])
);

export function getSource(id: string): NewsSource | undefined {
  return BY_ID.get(id);
}

export function getSourceTier(id: string): SourceTier {
  return BY_ID.get(id)?.tier ?? DEFAULT_TIER;
}

/** Display name for a source id, falling back to a readable form of the id. */
export function getSourceName(id: string): string {
  const known = BY_ID.get(id);
  if (known) return known.name;
  return id.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase());
}

/**
 * Legacy identifiers written before the registry existed, when the `source`
 * column held a slug of the display name. Used once by `backfillSourceTiers`
 * to normalise historical rows; new writes always use `NewsSource.id`.
 */
export const LEGACY_SOURCE_ALIASES: Record<string, string> = {
  mit_technology_review: "mit_tech_review",
  the_robot_report: "robot_report",
  the_quantum_insider: "quantum_insider",
  ieee_spectrum_robotics: "ieee_robotics",
  hugging_face: "huggingface",
  ee_times: "eetimes",
  arxiv_quantum: "arxiv_quantum",
  arxiv_ai: "arxiv_ai",
  arxiv: "arxiv_ai",
  nature: "nature_physics",
  ieee: "ieee_spectrum",
  ars_technica: "ars_technica_science",
  the_verge: "the_verge_ai",
  the_next_platform: "next_platform",
  ans_nuclear_newswire: "ans_nuclear",
  schneier_on_security: "schneier",
  last_week_in_ai: "lastweekinai",
};

/** Map any historical or current source string onto a registry id. */
export function canonicalSourceId(raw: string): string {
  const normalized = raw.trim().toLowerCase();
  if (BY_ID.has(normalized)) return normalized;
  return LEGACY_SOURCE_ALIASES[normalized] ?? normalized;
}

/** Summary shape returned by the `news.sources` endpoint. */
export function listSources() {
  return NEWS_SOURCES.map(s => ({
    id: s.id,
    name: s.name,
    tier: s.tier,
    feedCount: s.feeds.length,
    categories: Array.from(new Set(s.feeds.map(f => f.category))),
  }));
}
