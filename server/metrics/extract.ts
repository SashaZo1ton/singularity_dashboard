import type { ExtractorSpec } from "@shared/metricSources";

/**
 * Pulling a number out of a fetched payload.
 *
 * Pure and dependency-free so the parsing rules can be tested against captured
 * fixtures without touching the network — which matters more than usual here,
 * because these extractors run unattended against third-party pages that can be
 * redesigned without warning.
 *
 * Every function returns a discriminated result rather than throwing or
 * returning NaN, so the caller must deal with failure explicitly.
 */

export type ExtractResult =
  | { ok: true; value: number }
  | { ok: false; reason: string };

/**
 * Read a dot/bracket path out of parsed JSON.
 *
 * Supports `a.b`, `a[0].b` and `a.0.b`. Returns undefined for any missing
 * segment rather than throwing on a null hop.
 */
export function readPath(root: unknown, path: string): unknown {
  const segments = path
    .replace(/\[(\d+)\]/g, ".$1")
    .split(".")
    .filter(Boolean);

  let current: unknown = root;
  for (const segment of segments) {
    if (current == null) return undefined;
    if (Array.isArray(current)) {
      const index = Number(segment);
      if (!Number.isInteger(index)) return undefined;
      current = current[index];
      continue;
    }
    if (typeof current !== "object") return undefined;
    current = (current as Record<string, unknown>)[segment];
  }
  return current;
}

/**
 * Coerce a extracted scalar to a finite number.
 *
 * Accepts numeric strings with surrounding percent signs, currency symbols,
 * thousands separators and whitespace, because publishers format inconsistently.
 * Rejects booleans and anything that leaves no digits.
 */
export function toNumber(raw: unknown): ExtractResult {
  if (typeof raw === "number") {
    return Number.isFinite(raw)
      ? { ok: true, value: raw }
      : { ok: false, reason: `not a finite number: ${raw}` };
  }

  if (typeof raw !== "string") {
    return {
      ok: false,
      reason: `expected number or string, got ${typeof raw}`,
    };
  }

  const cleaned = raw.replace(/[\s,$%]/g, "");
  if (!/^[+-]?\d*\.?\d+(?:[eE][+-]?\d+)?$/.test(cleaned)) {
    return {
      ok: false,
      reason: `not numeric: ${JSON.stringify(raw.slice(0, 40))}`,
    };
  }

  const value = Number(cleaned);
  return Number.isFinite(value)
    ? { ok: true, value }
    : { ok: false, reason: `not a finite number: ${raw}` };
}

/** Apply an extractor spec to a payload. */
export function extract(spec: ExtractorSpec, payload: string): ExtractResult {
  switch (spec.kind) {
    case "json":
      return extractJson(spec.path, payload);
    case "json-max":
      return extractJsonMax(spec.path, spec.field, payload);
    case "csv-max":
      return extractCsvMax(spec.field, payload);
    case "regex":
      return extractRegex(spec.pattern, spec.flags, payload);
    case "regex-max":
      return extractRegexMax(spec.pattern, spec.flags, payload);
  }
}

function parseJson(
  payload: string
): { ok: true; data: unknown } | ExtractResult {
  try {
    return { ok: true, data: JSON.parse(payload) };
  } catch {
    // A publisher serving an HTML error page instead of JSON is the common case.
    const preview = payload.trimStart().slice(0, 40);
    return {
      ok: false,
      reason: `response is not JSON (starts with ${JSON.stringify(preview)})`,
    };
  }
}

function extractJson(path: string, payload: string): ExtractResult {
  const parsed = parseJson(payload);
  if (!("data" in parsed)) return parsed;

  const raw = readPath(parsed.data, path);
  if (raw === undefined)
    return { ok: false, reason: `path not found: ${path}` };
  return toNumber(raw);
}

/**
 * Take the maximum of `field` across an array of records — the shape of a
 * leaderboard, where the current state of the art is the best entry rather than
 * the first or last one.
 */
function extractJsonMax(
  path: string,
  field: string,
  payload: string
): ExtractResult {
  const parsed = parseJson(payload);
  if (!("data" in parsed)) return parsed;

  const rows = readPath(parsed.data, path);
  if (!Array.isArray(rows)) {
    return { ok: false, reason: `path ${path} is not an array` };
  }
  if (rows.length === 0) {
    return { ok: false, reason: `path ${path} is an empty array` };
  }

  let best: number | undefined;
  for (const row of rows) {
    const candidate = toNumber(readPath(row, field));
    if (!candidate.ok) continue;
    if (best === undefined || candidate.value > best) best = candidate.value;
  }

  return best === undefined
    ? {
        ok: false,
        reason: `no numeric "${field}" in any of ${rows.length} rows`,
      }
    : { ok: true, value: best };
}

/** Split CSV into rows, honouring quoted fields with commas and newlines. */
export function parseCsv(payload: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;

  for (let i = 0; i < payload.length; i++) {
    const char = payload[i];
    if (quoted) {
      if (char !== '"') cell += char;
      else if (payload[i + 1] === '"') {
        cell += '"';
        i++;
      } else quoted = false;
    } else if (char === '"') quoted = true;
    else if (char === ",") {
      row.push(cell);
      cell = "";
    } else if (char === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else if (char !== "\r") cell += char;
  }

  if (cell !== "" || row.length > 0) rows.push([...row, cell]);
  return rows;
}

/** Best value of a named column; the CSV form of `json-max`. */
function extractCsvMax(field: string, payload: string): ExtractResult {
  const [header = [], ...rows] = parseCsv(payload);
  const column = header.indexOf(field);
  if (column === -1) return { ok: false, reason: `no "${field}" column` };

  let best: number | undefined;
  for (const row of rows) {
    const candidate = toNumber(row[column]);
    if (!candidate.ok) continue;
    if (best === undefined || candidate.value > best) best = candidate.value;
  }

  return best === undefined
    ? {
        ok: false,
        reason: `no numeric "${field}" in any of ${rows.length} rows`,
      }
    : { ok: true, value: best };
}

function extractRegex(
  pattern: string,
  flags: string | undefined,
  payload: string
): ExtractResult {
  let regex: RegExp;
  try {
    regex = new RegExp(pattern, flags);
  } catch (error) {
    return {
      ok: false,
      reason: `invalid pattern: ${error instanceof Error ? error.message : error}`,
    };
  }

  const match = payload.match(regex);
  if (!match) return { ok: false, reason: "pattern did not match" };
  if (match[1] === undefined) {
    return { ok: false, reason: "pattern matched but has no capturing group" };
  }

  return toNumber(match[1]);
}

function extractRegexMax(
  pattern: string,
  flags: string | undefined,
  payload: string
): ExtractResult {
  let regex: RegExp;
  try {
    regex = new RegExp(pattern, `${flags?.replace("g", "") ?? ""}g`);
  } catch (error) {
    return {
      ok: false,
      reason: `invalid pattern: ${error instanceof Error ? error.message : error}`,
    };
  }
  let best: number | undefined;
  let matched = false;
  for (const match of payload.matchAll(regex)) {
    matched = true;
    if (match[1] === undefined)
      return {
        ok: false,
        reason: "pattern matched but has no capturing group",
      };
    const candidate = toNumber(match[1]);
    if (candidate.ok && (best === undefined || candidate.value > best))
      best = candidate.value;
  }
  if (!matched) return { ok: false, reason: "pattern did not match" };
  return best === undefined
    ? { ok: false, reason: "no numeric capture across matches" }
    : { ok: true, value: best };
}
