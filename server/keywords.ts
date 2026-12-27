/**
 * Whole-word keyword matching for headlines.
 *
 * A plain `text.includes(keyword)` finds "nfl" in "influence", "iter" in
 * "literature" and "intel" in "intelligence", which silently dropped research
 * articles as sports news and filed others under the wrong domain.
 *
 * A keyword matches at a word start and may be followed by a plural ending or
 * by a digit ("gpt4", "galaxy s25"), but not by further letters.
 */
/** "news" is not the plural of "new". */
const NO_PLURAL = new Set(["new"]);

const compiled = new Map<string, RegExp>();

function toPattern(keyword: string): RegExp {
  let pattern = compiled.get(keyword);
  if (!pattern) {
    const lower = keyword.toLowerCase();
    const escaped = lower.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    // "save $" and "review:" end in punctuation, so anything may follow.
    const plural = NO_PLURAL.has(lower) ? "" : "(?:s|es)?";
    const end = /[a-z0-9]$/.test(lower) ? `${plural}(?![a-z])` : "";
    pattern = new RegExp(`(?<![a-z0-9])${escaped}${end}`);
    compiled.set(keyword, pattern);
  }
  return pattern;
}

export function matchKeywords(
  text: string,
  keywords: readonly string[]
): string[] {
  const lower = text.toLowerCase();
  return keywords.filter(keyword => toPattern(keyword).test(lower));
}
