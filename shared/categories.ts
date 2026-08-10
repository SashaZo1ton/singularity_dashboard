/**
 * The domain taxonomy, defined once.
 *
 * These identifiers appear in the database enum, the tRPC input schemas, the
 * RSS classifier and the UI filter tabs. They used to be re-typed as inline
 * string unions in six places, which is how "cybersecurity" ended up present in
 * some of them and missing from others. Import from here instead.
 */
export const NEWS_CATEGORIES = [
  "ai",
  "quantum",
  "robotics",
  "fusion",
  "compute",
  "cybersecurity",
  "general",
] as const;

export type NewsCategory = (typeof NEWS_CATEGORIES)[number];

/** Categories a user can filter by in the UI, in display order. */
export const FILTERABLE_CATEGORIES = [
  "ai",
  "quantum",
  "robotics",
  "fusion",
  "compute",
  "cybersecurity",
] as const satisfies readonly NewsCategory[];

/** The catch-all bucket used when classification finds no strong signal. */
export const DEFAULT_CATEGORY: NewsCategory = "general";

export function isNewsCategory(value: string): value is NewsCategory {
  return (NEWS_CATEGORIES as readonly string[]).includes(value);
}

/** Alert severities, ordered from least to most urgent. */
export const ALERT_SEVERITIES = ["low", "medium", "high", "critical"] as const;

export type AlertSeverity = (typeof ALERT_SEVERITIES)[number];
