import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const projectRoot = path.resolve(import.meta.dirname, "..");
const canonicalOrigin = "https://singularity2026.manus.space";

describe("SEO canonical origin", () => {
  it("writes the configured production origin and conservative freshness into crawl directives", () => {
    execFileSync(process.execPath, ["scripts/generate-seo.mjs"], {
      cwd: projectRoot,
      env: { ...process.env, VITE_PUBLIC_SITE_URL: canonicalOrigin },
    });

    const publicDir = path.join(projectRoot, "client", "public");
    expect(readFileSync(path.join(publicDir, "sitemap.xml"), "utf8")).toContain(
      `<loc>${canonicalOrigin}/</loc>`
    );
    expect(readFileSync(path.join(publicDir, "sitemap.xml"), "utf8")).toContain(
      "<changefreq>weekly</changefreq>"
    );
    expect(readFileSync(path.join(publicDir, "robots.txt"), "utf8")).toContain(
      `Sitemap: ${canonicalOrigin}/sitemap.xml`
    );
    expect(readFileSync(path.join(publicDir, "llms.txt"), "utf8")).toContain(
      canonicalOrigin
    );
  });
});
