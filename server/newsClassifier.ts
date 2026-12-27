import { DEFAULT_CATEGORY, type NewsCategory } from "@shared/categories";
import { getSource } from "@shared/newsSources";
import { matchKeywords } from "./keywords";

/**
 * Article classification: which domain a headline belongs to, and whether it is
 * worth keeping at all.
 *
 * Extracted from newsParser so it can be unit tested without a database or a
 * network. These keyword tables drive what ends up in the feed, and they had no
 * test coverage at all.
 */

const CATEGORY_KEYWORDS = {
  ai: [
    "artificial intelligence",
    "machine learning",
    "deep learning",
    "neural network",
    "llm",
    "large language model",
    "gpt",
    "chatgpt",
    "claude",
    "gemini",
    "grok",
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
    "deepfake",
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
  "ryzen 7",
  "ryzen 5",
  "ryzen 9",
  "mosquito-zapping",
  "mosquito zapping",
  "mosquito laser",
  "hard drive reliability",
  "hard drives rank",
  "mp3 player",
  "vlc media player",
  "tom's hardware premium",
  "pc market",
  "mainstream taking a beating",
  "enthusiast sockets",
  "solar power",
  "every us power plant",
  "replacement ssds",
  "warranty clause",
  // AI/tech culture rather than a development, deployment, or safety signal.
  "have a laugh at ai",
  "roleplaying as a chatbot",
  "ai meme",
  "ai memes",
  "chatbot personality quiz",
  // Tutorials and speculative finance are not industry developments.
  "complete guide",
  "step-by-step guide",
  "how to fine-tune",
  "stock bet",
  "stock windfall",
  "stock market",
  "hack-back",
  "offensive hack-back operations",
];

/**
 * Check if an article title is noise/irrelevant
 */

/** True when a headline is consumer/lifestyle noise rather than research news. */
export function isNoiseArticle(title: string, summary: string): boolean {
  return matchKeywords(`${title} ${summary}`, NOISE_KEYWORDS).length > 0;
}

/**
 * Words that show an article is about a topic at all. Too common to rank one
 * domain above another, so they only count when nothing in CATEGORY_KEYWORDS
 * matched.
 */
const TOPIC_WORDS: ReadonlyArray<[NewsCategory, readonly string[]]> = [
  ["quantum", ["quantum"]],
  ["robotics", ["robot", "robotics", "robotic", "humanoid"]],
  ["fusion", ["fusion"]],
  ["compute", ["data centre", "microchip", "transistor", "photonic"]],
  ["ai", ["ai", "chatbot"]],
];

function namesTopic(text: string, category: NewsCategory): boolean {
  if (category === "general") return false;
  const words = TOPIC_WORDS.find(([topic]) => topic === category)?.[1] ?? [];
  return (
    countCategoryMatches(text, category) > 0 ||
    matchKeywords(text, words).length > 0
  );
}

/** The index domain an article is about, or null when it names none. */
function findTopic(title: string, summary: string): NewsCategory | null {
  const detected = detectCategory(title, summary);
  if (detected !== DEFAULT_CATEGORY) return detected;
  const text = `${title} ${summary}`;
  return (
    TOPIC_WORDS.find(
      ([, words]) => matchKeywords(text, words).length > 0
    )?.[0] ?? null
  );
}

/** Number of category keywords matched by the text. */
export function countCategoryMatches(
  text: string,
  category: keyof typeof CATEGORY_KEYWORDS
): number {
  return matchKeywords(text, CATEGORY_KEYWORDS[category]).length;
}

/**
 * Classify by keyword frequency.
 *
 * Ties are broken by the declaration order of CATEGORY_KEYWORDS, which biases
 * toward `ai`. That is intentional for this dashboard, but it is a bias rather
 * than a measurement — worth remembering when reading category counts.
 */
export function detectCategory(title: string, summary: string): NewsCategory {
  const text = `${title} ${summary}`;

  let best: NewsCategory = DEFAULT_CATEGORY;
  let bestScore = 0;

  for (const category of Object.keys(CATEGORY_KEYWORDS) as Array<
    keyof typeof CATEGORY_KEYWORDS
  >) {
    const score = countCategoryMatches(text, category);
    if (score > bestScore) {
      bestScore = score;
      best = category;
    }
  }

  return best;
}

/**
 * Decide an article's final category.
 *
 * A category-specific feed is trusted by default: an item from the arXiv
 * robotics feed is robotics even if it mentions GPUs more often. Only a clearly
 * stronger signal for a different domain overrides it.
 */
export function resolveCategory(
  feedCategory: NewsCategory,
  title: string,
  summary: string
): NewsCategory {
  if (feedCategory === DEFAULT_CATEGORY) {
    return detectCategory(title, summary);
  }

  const detected = detectCategory(title, summary);
  if (detected === DEFAULT_CATEGORY || detected === feedCategory) {
    return feedCategory;
  }

  const text = `${title} ${summary}`;
  const detectedScore = countCategoryMatches(
    text,
    detected as keyof typeof CATEGORY_KEYWORDS
  );
  const feedScore =
    feedCategory in CATEGORY_KEYWORDS
      ? countCategoryMatches(
          text,
          feedCategory as keyof typeof CATEGORY_KEYWORDS
        )
      : 0;

  const OVERRIDE_MIN_MATCHES = 2;
  return detectedScore >= OVERRIDE_MIN_MATCHES && detectedScore > feedScore
    ? detected
    : feedCategory;
}

/** Keep cybersecurity feed items only when they concern AI systems or robotics. */
export function isRelevantToFeedCategory(
  feedCategory: NewsCategory,
  title: string,
  summary: string
): boolean {
  if (feedCategory !== "cybersecurity") return true;
  const text = `${title} ${summary}`;
  return (
    countCategoryMatches(text, "cybersecurity") > 0 ||
    countCategoryMatches(text, "ai") > 0 ||
    countCategoryMatches(text, "robotics") > 0
  );
}

/**
 * The category to store an item under, or null to leave it out of the feed.
 *
 * Only outlets marked `onTopic` are taken at their word. From any other, the
 * item itself has to name an index topic, and it is filed under that topic: a
 * nuclear power feed is not fusion news unless the story is about fusion.
 */
export function classifyItem(
  sourceId: string,
  feedCategory: NewsCategory,
  title: string,
  summary: string
): NewsCategory | null {
  if (isNoiseArticle(title, summary)) return null;
  if (!isRelevantToFeedCategory(feedCategory, title, summary)) return null;

  const resolved = resolveCategory(feedCategory, title, summary);
  if (getSource(sourceId)?.onTopic || feedCategory === "cybersecurity") {
    return resolved;
  }

  const topic = findTopic(title, summary);
  if (topic === null || resolved !== feedCategory) {
    return topic === null ? null : resolved;
  }
  return namesTopic(`${title} ${summary}`, feedCategory) ? resolved : topic;
}

export { CATEGORY_KEYWORDS, NOISE_KEYWORDS };
