/**
 * Parse a number typed into the owner panel; null when it is not one.
 *
 * `Number("")` is 0, and 0 sits inside the plausible range of most metrics, so
 * saving a cleared field would have published a zero. Accepts a decimal comma.
 */
export function parseMetricValue(input: string): number | null {
  const text = input.trim().replace(",", ".");
  if (text === "") return null;
  const value = Number(text);
  return Number.isFinite(value) ? value : null;
}
