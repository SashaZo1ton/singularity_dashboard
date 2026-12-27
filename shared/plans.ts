/**
 * Access plans and what each one buys.
 *
 * Shared so that the account page always shows the limits the server enforces.
 */
export type Plan = "free" | "paid";

export type JarvisRequestKind = "text" | "voice";

export interface JarvisLimit {
  limit: number;
  windowMs: number;
  /** The window in words, for "5 per day". */
  per: string;
}

const TEN_MINUTES = { windowMs: 10 * 60 * 1000, per: "10 minutes" };
const DAY = { windowMs: 24 * 60 * 60 * 1000, per: "day" };

/**
 * Assistant questions allowed per plan. "Jarvis" is its former name, kept in
 * identifiers and API paths; visitors see `ASSISTANT_NAME`. Each one bills the project owner; voice
 * also costs an upload and a transcription, so it is stricter. Voice is the
 * only kind the UI offers, and the one the paid plan is sold on.
 */
export const JARVIS_LIMITS: Record<
  Plan,
  Record<JarvisRequestKind, JarvisLimit>
> = {
  free: { text: { limit: 20, ...TEN_MINUTES }, voice: { limit: 5, ...DAY } },
  paid: {
    text: { limit: 100, ...TEN_MINUTES },
    voice: { limit: 40, ...TEN_MINUTES },
  },
};
