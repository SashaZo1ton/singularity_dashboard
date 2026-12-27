#!/usr/bin/env node
/**
 * Generates sitemap.xml, robots.txt and llms.txt into client/public/.
 *
 * These were previously hand-written static files, and two of them were
 * invalid: sitemap.xml used `<loc>/</loc>` and robots.txt pointed at
 * `Sitemap: /sitemap.xml`. Both the Sitemaps 0.9 protocol and the robots.txt
 * Sitemap directive require absolute URLs, so search engines rejected the
 * sitemap outright. `lastmod` was also frozen at a date months in the past.
 *
 * Generating them puts the deployed origin and the current date in
 * automatically. Set VITE_PUBLIC_SITE_URL to the real origin before building.
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import process from "node:process";

const SITE_URL = (
  process.env.VITE_PUBLIC_SITE_URL || "https://singularity-index.example.com"
).replace(/\/+$/, "");

const OG_IMAGE =
  process.env.VITE_PUBLIC_OG_IMAGE ||
  "https://files.manuscdn.com/user_upload_by_module/session_file/310419663030501968/ToBrlymNIlaAUZAJ.png";

const outDir = path.resolve(import.meta.dirname, "..", "client", "public");
const today = new Date().toISOString().slice(0, 10);

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
  <url>
    <loc>${SITE_URL}/</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
    <image:image>
      <image:loc>${OG_IMAGE}</image:loc>
      <image:title>Singularity Index Dashboard — HUD Command Center</image:title>
      <image:caption>Real-time Singularity Readiness Index tracking AI, compute, robotics, quantum and fusion progress</image:caption>
    </image:image>
  </url>
</urlset>
`;

const robots = `# Singularity Index — robots.txt
User-agent: *
Allow: /
Disallow: /api/

Sitemap: ${SITE_URL}/sitemap.xml
`;

/**
 * llms.txt — a plain-language summary for LLM crawlers.
 * Added deliberately in an earlier session, then deleted by a cleanup pass that
 * mistook it for an unused file. Regenerated here so it cannot go missing again.
 */
const llms = `# Singularity Index

> A real-time dashboard tracking humanity's measurable progress toward
> technological singularity across five weighted domains, published as the
> Singularity Readiness Index (SRI).

## What the SRI is

The Singularity Readiness Index is a weighted mean of five domain scores:
Artificial Intelligence (30%), Compute Infrastructure (30%), Robotics &
Automation (20%), Quantum Computing (10%) and Nuclear Fusion (10%). Each domain
scores its metrics against an explicit "singularity threshold"; metrics where
lower is better (cost per FLOP, quantum error rate) are scored on a log scale.

A logistic curve is fitted by least squares to each domain's history since 2024.
Their weighted sum gives the date when the index reaches a scenario's target. Three scenarios are offered:
Optimistic (target 85%, 1.5x growth), Base (95%, 1.0x) and Conservative
(99%, 0.65x).

## Important caveats for anyone citing this

- Metric values are maintained by hand. The dashboard displays the date they
  were last verified.
- The history is computed afterwards: today's formula applied to published values
  with their dates. Before 2024 many of the metrics did not exist, so that part
  is a range. The projected date is a trend illustration, not a forecast.
- The news feed additionally tracks a Cybersecurity category. It is reported
  but deliberately excluded from the index, because it has no agreed
  quantitative threshold.

## Features

- Live news aggregation from 30 curated RSS sources across six categories,
  scored for credibility on a four-tier scale
- Automatic breakthrough detection with severity scoring
- SINGULARITY GUIDE voice assistant answering questions about the tracked domains
- Scenario switching with a live countdown

## Source

${SITE_URL}/
`;

await mkdir(outDir, { recursive: true });
await Promise.all([
  writeFile(path.join(outDir, "sitemap.xml"), sitemap),
  writeFile(path.join(outDir, "robots.txt"), robots),
  writeFile(path.join(outDir, "llms.txt"), llms),
]);

console.log(`[seo] wrote sitemap.xml, robots.txt, llms.txt for ${SITE_URL}`);
