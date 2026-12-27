#!/usr/bin/env node
/**
 * Guided refresh of the hand-maintained index metrics.
 *
 * Why this exists
 * ---------------
 * Thirteen of the seventeen index metrics have no machine-readable publisher, so
 * they are updated by a human reading a page and typing a number. Doing that by
 * hand-editing `shared/sri.ts` has three failure modes this command removes:
 *
 *   1. A typo ("855" for 85.5) silently moves the countdown and nothing catches
 *      it. Every entry here is checked against the metric's plausible range and
 *      flagged when it moves further than expected.
 *   2. Forgetting to update `verifiedAt`, leaving the dashboard claiming a
 *      freshness it does not have. This writes the date automatically, per
 *      metric, only for the ones you actually touched.
 *   3. No record of where the number came from. Each metric prints its
 *      description and unit before asking, and the diff at the end shows the
 *      before/after so the commit message can say what moved and why.
 *
 * Usage
 * -----
 *   pnpm metrics:update              # walk the stale metrics
 *   pnpm metrics:update --all        # walk every metric
 *   pnpm metrics:update mmlu behavior_1k
 *   pnpm metrics:update --dry-run    # show what would change, write nothing
 *
 * Press Enter to keep a value unchanged. Nothing is written until the summary
 * is confirmed.
 */
import process from "node:process";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import readline from "node:readline/promises";

const { SINGULARITY_THRESHOLDS, METRICS_STALE_AFTER_DAYS } = await import(
  "../shared/sri.ts"
);
const { getMetricSource, getManualReason } = await import(
  "../shared/metricSources.ts"
);
const { applyMetricEdits } = await import("./lib/sriSourceEdit.ts");

const SRI_PATH = path.resolve(import.meta.dirname, "..", "shared", "sri.ts");

const dim = s => `\x1b[2m${s}\x1b[0m`;
const bold = s => `\x1b[1m${s}\x1b[0m`;
const green = s => `\x1b[32m${s}\x1b[0m`;
const red = s => `\x1b[31m${s}\x1b[0m`;
const yellow = s => `\x1b[33m${s}\x1b[0m`;
const cyan = s => `\x1b[36m${s}\x1b[0m`;

const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
const wantAll = args.includes("--all");
const explicitIds = args.filter(a => !a.startsWith("-"));

const today = new Date().toISOString().slice(0, 10);
const allMetrics = SINGULARITY_THRESHOLDS.flatMap(domain =>
  domain.metrics.map(metric => ({ domain, metric }))
);

function ageDays(verifiedAt) {
  return Math.floor(
    (Date.now() - new Date(`${verifiedAt}T00:00:00Z`).getTime()) / 86400000
  );
}

let queue;
if (explicitIds.length > 0) {
  queue = allMetrics.filter(m => explicitIds.includes(m.metric.id));
  const unknown = explicitIds.filter(
    id => !allMetrics.some(m => m.metric.id === id)
  );
  if (unknown.length > 0) {
    console.error(red(`Unknown metric id: ${unknown.join(", ")}`));
    console.error(dim(`Known: ${allMetrics.map(m => m.metric.id).join(", ")}`));
    process.exit(1);
  }
} else if (wantAll) {
  queue = allMetrics;
} else {
  queue = allMetrics.filter(
    m => ageDays(m.metric.verifiedAt) > METRICS_STALE_AFTER_DAYS
  );
}

if (queue.length === 0) {
  console.log(
    green("Every metric is within the freshness window. Nothing to do.")
  );
  console.log(dim("Use --all to review them anyway."));
  process.exit(0);
}

console.log(
  bold(`\nReviewing ${queue.length} metric${queue.length === 1 ? "" : "s"}.`)
);
console.log(
  dim(
    "Enter a new value, or press Enter to keep the current one. Ctrl-C aborts.\n"
  )
);

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

const changes = [];

for (const { domain, metric } of queue) {
  const age = ageDays(metric.verifiedAt);
  const staleness =
    age > METRICS_STALE_AFTER_DAYS ? yellow(`${age}d old`) : dim(`${age}d old`);

  console.log(`${bold(metric.name)} ${dim(`(${domain.name})`)}  ${staleness}`);
  console.log(dim(`  ${metric.description}`));
  console.log(
    dim(
      `  current ${metric.current} ${metric.unit} · target ${metric.threshold} ${metric.unit}` +
        (metric.inverse ? " · lower is better" : "")
    )
  );

  const autoSource = getMetricSource(metric.id);
  if (autoSource) {
    console.log(cyan(`  check: ${autoSource.homepage}`));
  } else {
    const reason = getManualReason(metric.id);
    if (reason) console.log(dim(`  no automated source — ${reason}`));
  }

  const answer = (
    await rl.question(`  new value [${metric.current}]: `)
  ).trim();

  if (answer === "") {
    console.log(dim("  unchanged\n"));
    continue;
  }

  const value = Number(answer.replace(/[\s,%$]/g, ""));

  if (!Number.isFinite(value)) {
    console.log(red(`  "${answer}" is not a number — skipping.\n`));
    continue;
  }

  if (value < metric.plausibleMin || value > metric.plausibleMax) {
    console.log(
      red(
        `  ${value} is outside the plausible range ` +
          `[${metric.plausibleMin}, ${metric.plausibleMax}] ${metric.unit} — skipping.`
      )
    );
    console.log(
      dim(
        "  If this is genuinely correct, widen the range in shared/sri.ts first.\n"
      )
    );
    continue;
  }

  // A large move is not rejected — the world does occasionally jump — but it is
  // worth a second look before it silently reshapes the index.
  const relative =
    metric.current === 0
      ? 0
      : Math.abs(value - metric.current) / Math.abs(metric.current);
  if (relative > 0.5) {
    const confirm = (
      await rl.question(
        yellow(
          `  that is a ${(relative * 100).toFixed(0)}% change from ${metric.current}. Sure? [y/N]: `
        )
      )
    )
      .trim()
      .toLowerCase();
    if (confirm !== "y" && confirm !== "yes") {
      console.log(dim("  skipped\n"));
      continue;
    }
  }

  changes.push({ metric, from: metric.current, to: value });
  console.log(green(`  ${metric.current} → ${value}\n`));
}

if (changes.length === 0) {
  console.log(dim("No changes."));
  await rl.close();
  process.exit(0);
}

console.log(bold("\nSummary"));
for (const change of changes) {
  console.log(
    `  ${change.metric.name}: ${change.from} → ${green(String(change.to))} ${change.metric.unit}`
  );
}
console.log(dim(`  verifiedAt → ${today} for these ${changes.length} metrics`));

if (dryRun) {
  console.log(yellow("\n--dry-run: nothing written."));
  await rl.close();
  process.exit(0);
}

const confirm = (await rl.question("\nWrite to shared/sri.ts? [y/N]: "))
  .trim()
  .toLowerCase();
await rl.close();

if (confirm !== "y" && confirm !== "yes") {
  console.log(dim("Aborted; nothing written."));
  process.exit(0);
}

const source = await readFile(SRI_PATH, "utf8");

const edited = applyMetricEdits(
  source,
  changes.map(change => ({
    metricId: change.metric.id,
    value: change.to,
    verifiedAt: today,
  }))
);

if (!edited.ok) {
  console.error(red(`\nCould not update shared/sri.ts: ${edited.reason}`));
  console.error(dim("Nothing was written."));
  process.exit(1);
}

await writeFile(SRI_PATH, edited.text);

console.log(green(`\nUpdated ${changes.length} metric(s) in shared/sri.ts.`));
console.log(
  yellow(
    "Record the source of each change in shared/metricEvidence.ts, and set both " +
      "dates to the source's own date. pnpm test fails until they agree."
  )
);
console.log(dim("Next: pnpm verify, then commit with what moved and why."));
