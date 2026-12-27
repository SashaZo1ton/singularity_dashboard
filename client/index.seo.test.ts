import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const indexHtml = readFileSync(
  path.resolve(import.meta.dirname, "index.html"),
  "utf8"
);

describe("HTML SEO metadata", () => {
  it("uses the configured canonical origin for crawler-facing URLs", () => {
    expect(indexHtml).toContain(
      '<link rel="canonical" href="%VITE_PUBLIC_SITE_URL%/" />'
    );
    expect(indexHtml).toContain(
      '<meta property="og:url" content="%VITE_PUBLIC_SITE_URL%/" />'
    );
    expect(indexHtml).toContain('"url": "%VITE_PUBLIC_SITE_URL%/"');
  });

  it("loads one intentionally scoped Google Fonts stylesheet", () => {
    expect(indexHtml.match(/fonts\.googleapis\.com\/css2/g)).toHaveLength(1);
  });
});
