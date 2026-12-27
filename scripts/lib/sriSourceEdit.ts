/**
 * Rewriting metric values inside `shared/sri.ts`.
 *
 * Kept apart from the interactive command so it can be tested directly. This is
 * code that edits source code: a subtly wrong regex here corrupts the single
 * file every number in the dashboard comes from, and the mistake would only
 * surface later as a wrong figure on a public page.
 */

export interface MetricEdit {
  metricId: string;
  /** New value for `current`. */
  value: number;
  /** ISO date to write into `verifiedAt`. */
  verifiedAt: string;
}

export type EditResult =
  | { ok: true; text: string }
  | { ok: false; reason: string };

/**
 * Apply one edit.
 *
 * Scoped to the block between this metric's `id:` line and the next one, so a
 * value that happens to appear in a neighbouring metric can never be rewritten
 * by accident. Both fields must match, or the edit is refused outright rather
 * than half-applied.
 */
export function applyMetricEdit(text: string, edit: MetricEdit): EditResult {
  const idLine = `        id: "${edit.metricId}",`;
  const start = text.indexOf(idLine);
  if (start === -1) {
    return { ok: false, reason: `metric ${edit.metricId} not found` };
  }

  if (text.indexOf(idLine, start + idLine.length) !== -1) {
    return {
      ok: false,
      reason: `metric ${edit.metricId} appears more than once`,
    };
  }

  const nextId = text.indexOf('        id: "', start + idLine.length);
  const end = nextId === -1 ? text.length : nextId;
  const block = text.slice(start, end);

  const valuePattern = /(\n[ \t]*current:[ \t]*)[^,\n]+(,)/;
  if (!valuePattern.test(block)) {
    return { ok: false, reason: `no 'current' field for ${edit.metricId}` };
  }
  const withValue = block.replace(valuePattern, `$1${edit.value}$2`);

  const datePattern = /(\n[ \t]*verifiedAt:[ \t]*")[^"]*(")/;
  if (!datePattern.test(withValue)) {
    return { ok: false, reason: `no 'verifiedAt' field for ${edit.metricId}` };
  }
  const withDate = withValue.replace(datePattern, `$1${edit.verifiedAt}$2`);
  return { ok: true, text: text.slice(0, start) + withDate + text.slice(end) };
}

/**
 * Apply several edits, all or nothing.
 *
 * A partial rewrite of this file is worse than no rewrite: it leaves some
 * metrics re-dated and others not, with no record of which.
 */
export function applyMetricEdits(
  text: string,
  edits: readonly MetricEdit[]
): EditResult {
  let current = text;

  for (const edit of edits) {
    const result = applyMetricEdit(current, edit);
    if (!result.ok) return result;
    current = result.text;
  }

  return { ok: true, text: current };
}
