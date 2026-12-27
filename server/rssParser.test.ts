import { describe, it, expect } from "vitest";
import { generateSourceId, parseRSSXML } from "./rssParser";

/**
 * The regex-based feed parser is the most failure-prone code in the pipeline —
 * it consumes 30 third-party feeds in two different formats — and had no tests.
 */

const rss = (items: string) => `<?xml version="1.0"?>
<rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/"
     xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel><title>Example Feed</title>${items}</channel>
</rss>`;

const item = ({
  title = "A quantum computing milestone",
  link = "https://example.com/article-1",
  description = "Researchers report a new logical qubit record.",
  extra = "",
} = {}) => `
  <item>
    <title>${title}</title>
    <link>${link}</link>
    <description>${description}</description>
    <pubDate>Mon, 03 Aug 2026 09:00:00 GMT</pubDate>
    ${extra}
  </item>`;

describe("parseRSSXML — RSS 2.0", () => {
  it("extracts the core fields", () => {
    const [article] = parseRSSXML(rss(item()), "quantum_insider", "quantum");

    expect(article.title).toBe("A quantum computing milestone");
    expect(article.url).toBe("https://example.com/article-1");
    expect(article.summary).toBe(
      "Researchers report a new logical qubit record."
    );
    expect(article.source).toBe("quantum_insider");
    expect(article.category).toBe("quantum");
    expect(article.publishedAt.toISOString()).toBe("2026-08-03T09:00:00.000Z");
  });

  it("reads dc:creator as the author", () => {
    const [article] = parseRSSXML(
      rss(item({ extra: "<dc:creator>Ada Lovelace</dc:creator>" })),
      "science",
      "general"
    );
    expect(article.author).toBe("Ada Lovelace");
  });

  it("reads a media:thumbnail image", () => {
    const [article] = parseRSSXML(
      rss(item({ extra: '<media:thumbnail url="https://cdn.test/a.jpg"/>' })),
      "science",
      "general"
    );
    expect(article.imageUrl).toBe("https://cdn.test/a.jpg");
  });

  it("leaves author and image null when absent", () => {
    const [article] = parseRSSXML(rss(item()), "science", "general");
    expect(article.author).toBeNull();
    expect(article.imageUrl).toBeNull();
  });

  it("unwraps CDATA sections", () => {
    const xml = rss(`
      <item>
        <title><![CDATA[Fusion reactor hits Q > 1]]></title>
        <link><![CDATA[https://example.com/fusion]]></link>
        <description><![CDATA[<p>Net energy gain <b>confirmed</b>.</p>]]></description>
      </item>`);

    const [article] = parseRSSXML(xml, "ans_nuclear", "fusion");
    expect(article.title).toBe("Fusion reactor hits Q > 1");
    expect(article.url).toBe("https://example.com/fusion");
    expect(article.summary).toBe("Net energy gain confirmed.");
  });

  it("decodes HTML entities without double-decoding ampersands", () => {
    const xml = rss(
      item({ title: "Research &amp; development &#8217;26 &lt;update&gt;" })
    );
    const [article] = parseRSSXML(xml, "science", "general");
    expect(article.title).toBe("Research & development '26 <update>");
  });

  it("strips markup from titles and summaries", () => {
    const xml = rss(item({ description: "<p>Plain <em>text</em> only.</p>" }));
    const [article] = parseRSSXML(xml, "science", "general");
    expect(article.summary).toBe("Plain text only.");
  });
});

describe("parseRSSXML — Atom", () => {
  const atom = `<?xml version="1.0" encoding="utf-8"?>
    <feed xmlns="http://www.w3.org/2005/Atom">
      <title>arXiv cs.RO</title>
      <entry>
        <title>Learning dexterous manipulation for a humanoid robot</title>
        <link href="https://arxiv.org/abs/2608.01234"/>
        <id>https://arxiv.org/abs/2608.01234</id>
        <summary>We present a policy for robot manipulation.</summary>
        <published>2026-08-01T00:00:00Z</published>
        <author><name>R. Researcher</name></author>
      </entry>
    </feed>`;

  it("parses entries, href links and author names", () => {
    const [article] = parseRSSXML(atom, "arxiv_robotics", "robotics");

    expect(article.title).toBe(
      "Learning dexterous manipulation for a humanoid robot"
    );
    expect(article.url).toBe("https://arxiv.org/abs/2608.01234");
    expect(article.summary).toBe("We present a policy for robot manipulation.");
    expect(article.author).toBe("R. Researcher");
    expect(article.publishedAt.toISOString()).toBe("2026-08-01T00:00:00.000Z");
  });
});

describe("parseRSSXML — filtering and limits", () => {
  it("drops items that are missing a title or a link", () => {
    const xml = rss(`
      <item><description>No title or link</description></item>
      <item><title>Has title, no link</title></item>
      ${item()}`);

    expect(parseRSSXML(xml, "science", "general")).toHaveLength(1);
  });

  it("applies the noise filter", () => {
    const xml = rss(
      item({
        title: "Best gifts for gamers this year",
        link: "https://x.test/1",
      }) +
        item({
          title: "IBM reports a logical qubit record",
          link: "https://x.test/2",
        })
    );

    const articles = parseRSSXML(xml, "toms_hardware", "compute");
    expect(articles).toHaveLength(1);
    expect(articles[0].title).toContain("logical qubit");
  });

  it("caps a normal feed at 15 items", () => {
    const many = Array.from({ length: 30 }, (_, i) =>
      item({ title: `Article ${i}`, link: `https://x.test/${i}` })
    ).join("");

    expect(parseRSSXML(rss(many), "techcrunch", "ai")).toHaveLength(15);
  });

  it("caps an arXiv feed at 10 items, since it posts hundreds a day", () => {
    const many = Array.from({ length: 30 }, (_, i) =>
      item({ title: `Preprint ${i}`, link: `https://arxiv.org/abs/${i}` })
    ).join("");

    expect(parseRSSXML(rss(many), "arxiv_ai", "ai")).toHaveLength(10);
  });

  it("truncates an overlong summary to the column width", () => {
    const [article] = parseRSSXML(
      rss(item({ description: "x".repeat(2000) })),
      "science",
      "general"
    );
    expect(article.summary!.length).toBe(500);
  });
});

describe("parseRSSXML — malformed input", () => {
  it("returns nothing for an empty document", () => {
    expect(parseRSSXML("", "science", "general")).toEqual([]);
  });

  it("returns nothing for HTML served instead of a feed", () => {
    expect(
      parseRSSXML(
        "<html><body>404 Not Found</body></html>",
        "science",
        "general"
      )
    ).toEqual([]);
  });

  it("falls back to the current time for an unparseable date", () => {
    const xml = rss(`
      <item>
        <title>Undated item</title>
        <link>https://example.com/undated</link>
        <pubDate>not a date</pubDate>
      </item>`);

    const [article] = parseRSSXML(xml, "science", "general");
    expect(Number.isNaN(article.publishedAt.getTime())).toBe(false);
  });

  it("keeps parsing after a malformed item", () => {
    const xml = rss(
      `<item><title>Broken</title></item>` + item({ title: "Valid item" })
    );
    const articles = parseRSSXML(xml, "science", "general");
    expect(articles).toHaveLength(1);
    expect(articles[0].title).toBe("Valid item");
  });
});

describe("generateSourceId", () => {
  it("is stable for the same URL", () => {
    expect(generateSourceId("https://example.com/a")).toBe(
      generateSourceId("https://example.com/a")
    );
  });

  it("differs across URLs", () => {
    expect(generateSourceId("https://example.com/a")).not.toBe(
      generateSourceId("https://example.com/b")
    );
  });

  it("fits the sourceId column", () => {
    expect(generateSourceId("https://example.com/a")).toHaveLength(32);
  });
});

describe("parseRSSXML — publisher quirks", () => {
  it("decodes numeric and named entities in titles and summaries", () => {
    const xml = rss(`
      <item>
        <title><![CDATA[Nature&#039;s robots &#038; more&#x2026;]]></title>
        <link>https://example.com/e</link>
        <description><![CDATA[Caf&eacute; robots&#8230;]]></description>
      </item>`);
    const [article] = parseRSSXML(xml, "ieee_spectrum", "general");
    expect(article.title).toBe("Nature's robots & more…");
    expect(article.summary).toBe("Café robots…");
  });

  it("closes CDATA that is followed by a line break", () => {
    const xml = rss(item({ description: "<![CDATA[<p>Chips.</p>\n]]>\n    " }));
    const [article] = parseRSSXML(xml, "eetimes", "compute");
    expect(article.summary).toBe("Chips.");
  });

  it("strips markup that arrives escaped", () => {
    const xml = rss(
      item({ description: "&lt;p&gt;Qubits &amp;amp; gates&lt;/p&gt;" })
    );
    const [article] = parseRSSXML(xml, "quantum_insider", "quantum");
    expect(article.summary).toBe("Qubits & gates");
  });

  it("removes text the publisher adds to every item", () => {
    const xml = rss(
      item({
        link: "https://x.test/1",
        description:
          "arXiv:2612.11933v1 Announce Type: new \nAbstract: We study robots.",
      }) +
        item({
          link: "https://x.test/2",
          description:
            "The post office uses robots.\nThe post Robots appeared first on EE Times.",
        })
    );
    const [arxiv, wordpress] = parseRSSXML(xml, "eetimes", "compute");
    expect(arxiv.summary).toBe("We study robots.");
    expect(wordpress.summary).toBe("The post office uses robots.");
  });

  it("keeps the newest items when the feed is not in date order", () => {
    const old = Array.from(
      { length: 15 },
      (_, i) => `<item><title>Old ${i}</title><link>https://x.test/${i}</link>
        <pubDate>Mon, 03 Aug 2026 09:00:00 GMT</pubDate></item>`
    ).join("");
    const fresh = `<item><title>Fresh</title><link>https://x.test/f</link>
      <pubDate>Tue, 04 Aug 2026 09:00:00 GMT</pubDate></item>`;
    const articles = parseRSSXML(
      rss(old + fresh),
      "world_nuclear_news",
      "fusion"
    );
    expect(articles).toHaveLength(15);
    expect(articles[0].title).toBe("Fresh");
  });

  it("reads a CDATA date and never dates an article in the future", () => {
    const xml = rss(`
      <item><title>A</title><link>https://x.test/a</link>
        <pubDate><![CDATA[Mon, 03 Aug 2026 09:00:00 GMT]]></pubDate></item>
      <item><title>B</title><link>https://x.test/b</link>
        <pubDate>Mon, 03 Aug 2099 09:00:00 GMT</pubDate></item>`);
    const [future, dated] = parseRSSXML(xml, "science", "general");
    expect(future.publishedAt.getTime()).toBeLessThanOrEqual(Date.now());
    expect(dated.publishedAt.toISOString()).toBe("2026-08-03T09:00:00.000Z");
  });
});
