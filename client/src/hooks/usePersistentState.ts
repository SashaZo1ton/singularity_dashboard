import { useCallback, useEffect, useRef, useState } from "react";

/**
 * `useState` that survives a reload, backed by localStorage.
 *
 * Deliberately conservative about what it trusts: a stored value is only used
 * if it parses *and* passes the supplied guard. Anything else falls back to the
 * default, so a stale key left over from an older build — or a hand-edited
 * localStorage entry — cannot put the UI into a state it has no code path for.
 *
 * Writes are best-effort. localStorage throws in private-browsing modes and
 * when the origin's quota is exhausted, and losing a UI preference is never
 * worth breaking a render over.
 */
export function usePersistentState<T>(
  key: string,
  defaultValue: T,
  isValid: (value: unknown) => value is T
): [T, (value: T) => void] {
  const [value, setValue] = useState<T>(() =>
    readStored(key, defaultValue, isValid)
  );

  // Keep the guard in a ref so callers can pass an inline predicate without
  // making `set` change identity on every render.
  const guardRef = useRef(isValid);
  useEffect(() => {
    guardRef.current = isValid;
  }, [isValid]);

  const set = useCallback(
    (next: T) => {
      setValue(next);
      try {
        window.localStorage.setItem(key, JSON.stringify(next));
      } catch {
        // Private mode or quota exceeded — the in-memory value still applies.
      }
    },
    [key]
  );

  return [value, set];
}

function readStored<T>(
  key: string,
  defaultValue: T,
  isValid: (value: unknown) => value is T
): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return defaultValue;

    const parsed: unknown = JSON.parse(raw);
    return isValid(parsed) ? parsed : defaultValue;
  } catch {
    return defaultValue;
  }
}

/** Guard builder for a fixed set of allowed values. */
export function oneOf<T extends string>(
  allowed: readonly T[]
): (value: unknown) => value is T {
  return (value: unknown): value is T =>
    typeof value === "string" && (allowed as readonly string[]).includes(value);
}

/** Guard builder for a bounded number. */
export function numberBetween(
  min: number,
  max: number
): (value: unknown) => value is number {
  return (value: unknown): value is number =>
    typeof value === "number" &&
    Number.isFinite(value) &&
    value >= min &&
    value <= max;
}

/** Keys used across the app, in one place so they cannot silently collide. */
export const STORAGE_KEYS = {
  scenario: "sri.scenario",
  musicVolume: "sri.musicVolume",
  liveVoice: "sri.liveVoice",
  newsCategory: "sri.news.category",
  newsTimeRange: "sri.news.timeRange",
  newsSortBy: "sri.news.sortBy",
  newsMinRelevance: "sri.news.minRelevance",
} as const;
