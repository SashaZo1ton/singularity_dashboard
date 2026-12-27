#!/usr/bin/env node
/**
 * Probe every configured metric source against its live endpoint.
 *
 * Why this exists
 * ---------------
 * Automated ingestion is only trustworthy if someone has confirmed that each
 * URL responds and that the extractor pulls the number a human would read off
 * the page. A scraper that silently returns the wrong value is worse than a
 * stale hand-entered one, because the dashboard's credibility rests entirely on
 * its figures.
 *
 * So sources in `shared/metricSources.ts` ship with `verified: false`, and the
 * ingestion pipeline skips them. This command is how you check one and decide
 * whether to flip that flag.
 *
 * Usage
 * -----
 *   pnpm metrics:probe            # probe every source
 *   pnpm metrics:probe swe_bench_verified
 *
 * For each source it prints the HTTP status, the extracted value, whether that
 * value passes the plausibility rules, and — on failure — enough of the
 * response to see what changed. Nothing is written to the database.
 */
import process from "node:process";

// The descriptors and the extract/validate logic are TypeScript, so run this
// through tsx: `pnpm metrics:probe` does that for you.
const { METRIC_SOURCES } = await import("../shared/metricSources.ts");
const { extract } = await import("../server/metrics/extract.ts");
const { readPayload } = await import("../server/metrics/payload.ts");
const { validateValue, validateSourceShape } = await import(
  "../server/metrics/validate.ts"
);

const FETCH_TIMEOUT_MS = 25_000;
const filter = process.argv.slice(2).filter(a => !a.startsWith("-"));

const sources = filter.length
  ? METRIC_SOURCES.filter(s => filter.includes(s.metricId))
  : METRIC_SOURCES;

if (sources.length === 0) {
  console.error(
    `No source matches ${filter.join(", ")}. Known: ${METRIC_SOURCES.map(s => s.metricId).join(", ")}`
  );
  process.exit(1);
}

const dim = s => `\x1b[2m${s}\x1b[0m`;
const green = s => `\x1b[32m${s}\x1b[0m`;
const red = s => `\x1b[31m${s}\x1b[0m`;
const yellow = s => `\x1b[33m${s}\x1b[0m`;

let passed = 0;
let failed = 0;

for (const source of sources) {
  console.log(`\n${source.metricId}  ${dim(`(${source.publisher})`)}`);
  console.log(dim(`  ${source.url}`));

  const shapeProblems = validateSourceShape(source);
  if (shapeProblems.length > 0) {
    for (const problem of shapeProblems)
      console.log(red(`  config: ${problem}`));
    failed++;
    continue;
  }

  let response;
  let body;
  const startedAt = Date.now();
  try {
    response = await fetch(source.url, {
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      headers: {
        "User-Agent": "SingularityDashboard/2.0 (Metric Probe)",
        Accept: source.format === "json" ? "application/json" : "*/*",
      },
    });
    body = response.ok ? await readPayload(source, response) : "";
  } catch (error) {
    console.log(red(`  fetch failed: ${error.message}`));
    failed++;
    continue;
  }

  const elapsed = Date.now() - startedAt;
  console.log(
    dim(`  HTTP ${response.status} · ${body.length} bytes · ${elapsed}ms`)
  );

  if (!response.ok) {
    console.log(red(`  non-OK response`));
    failed++;
    continue;
  }

  const extracted = extract(source.extractor, body);
  if (!extracted.ok) {
    console.log(red(`  extract failed: ${extracted.reason}`));
    console.log(
      dim(`  first 200 bytes: ${JSON.stringify(body.slice(0, 200))}`)
    );
    failed++;
    continue;
  }

  const validated = validateValue(source, extracted.value);
  if (!validated.ok) {
    console.log(
      yellow(`  extracted ${extracted.value} but rejected: ${validated.reason}`)
    );
    failed++;
    continue;
  }

  console.log(
    green(
      `  extracted ${validated.value}` +
        (source.scale ? ` (raw ${extracted.value} x${source.scale})` : "")
    )
  );
  console.log(
    dim(
      `  Open ${source.homepage} and confirm this matches what a human reads.`
    )
  );
  if (!source.verified) {
    console.log(
      dim(`  If it does, set verified: true for ${source.metricId}.`)
    );
  }
  passed++;
}

console.log(
  `\n${passed} extracted cleanly, ${failed} need attention (of ${sources.length}).`
);
console.log(
  dim(
    "A clean extraction is necessary but not sufficient — check the number against the page before trusting it."
  )
);

process.exit(failed > 0 ? 1 : 0);
