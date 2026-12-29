import { describe, it, expect } from "vitest";
import { FILTERABLE_CATEGORIES, NEWS_CATEGORIES } from "./categories";
import {
  canonicalSourceId,
  DEFAULT_TIER,
  getSource,
  getSourceName,
  getSourceTier,
  LEGACY_SOURCE_ALIASES,
  listSources,
  NEWS_SOURCES,
  RETIRED_SOURCES,
  TIER_LABELS,
} from "./newsSources";

describe("source registry integrity", () => {
  it("has unique ids", () => {
    const ids = NEWS_SOURCES.map(s => s.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("uses ids that are safe to store and compare", () => {
    for (const source of NEWS_SOURCES) {
      expect(source.id).toMatch(/^[a-z0-9_]+$/);
      expect(source.id.length).toBeLessThanOrEqual(64);
    }
  });

  it("gives every source a name, a valid tier and at least one feed", () => {
    for (const source of NEWS_SOURCES) {
      expect(source.name.trim()).toBeTruthy();
      expect([1, 2, 3, 4]).toContain(source.tier);
      expect(source.feeds.length).toBeGreaterThan(0);
    }
  });

  it("points every feed at an https URL with a known category", () => {
    for (const source of NEWS_SOURCES) {
      for (const feed of source.feeds) {
        expect(feed.url).toMatch(/^https:\/\//);
        expect(NEWS_CATEGORIES).toContain(feed.category);
      }
    }
  });

  it("has no duplicate feed URLs across sources", () => {
    const urls = NEWS_SOURCES.flatMap(s => s.feeds.map(f => f.url));
    expect(new Set(urls).size).toBe(urls.length);
  });

  it("covers every filterable category with at least one source", () => {
    const covered = new Set(
      NEWS_SOURCES.flatMap(s => s.feeds.map(f => f.category))
    );
    for (const category of FILTERABLE_CATEGORIES) {
      expect(covered).toContain(category);
    }
  });

  it("labels every tier it can assign", () => {
    for (const source of NEWS_SOURCES) {
      expect(TIER_LABELS[source.tier]).toBeTruthy();
    }
    expect(TIER_LABELS[DEFAULT_TIER]).toBeTruthy();
  });
});

describe("tier lookup", () => {
  it("resolves tiers for sources that the old map silently missed", () => {
    // Each of these previously fell through to the default tier because the
    // stored slug and the lookup key disagreed, so the UI labelled Nature and
    // arXiv as "Tier 3: Tech media".
    expect(getSourceTier("nature_physics")).toBe(1);
    expect(getSourceTier("arxiv_ai")).toBe(2);
    expect(getSourceTier("mit_tech_review")).toBe(2);
    expect(getSourceTier("robot_report")).toBe(2);
    expect(getSourceTier("ieee_robotics")).toBe(2);
    expect(getSourceTier("eetimes")).toBe(2);
  });

  it("falls back to the default tier for an unknown source", () => {
    expect(getSourceTier("some_blog_we_never_configured")).toBe(DEFAULT_TIER);
  });
});

describe("canonicalSourceId", () => {
  it("passes through a current id unchanged", () => {
    expect(canonicalSourceId("openai")).toBe("openai");
  });

  it("normalises case and surrounding whitespace", () => {
    expect(canonicalSourceId("  OpenAI  ")).toBe("openai");
  });

  it.each(Object.entries(LEGACY_SOURCE_ALIASES))(
    "maps legacy slug %s onto a registry id",
    (legacy, expected) => {
      expect(canonicalSourceId(legacy)).toBe(expected);
      // Every alias must resolve to a source that actually exists, otherwise
      // the backfill would write a tier-less identifier.
      expect(getSource(expected)).toBeDefined();
    }
  );

  it("leaves an unrecognised source alone rather than guessing", () => {
    expect(canonicalSourceId("brand_new_feed")).toBe("brand_new_feed");
  });
});

describe("getSourceName", () => {
  it("returns the registered display name", () => {
    expect(getSourceName("mit_tech_review")).toBe("MIT Technology Review");
  });

  it("humanises an unknown id instead of showing a raw slug", () => {
    expect(getSourceName("some_new_outlet")).toBe("Some New Outlet");
  });
});

describe("listSources", () => {
  it("summarises every source for the API", () => {
    const listed = listSources();
    expect(listed).toHaveLength(NEWS_SOURCES.length);

    for (const entry of listed) {
      expect(entry.id).toBeTruthy();
      expect(entry.name).toBeTruthy();
      expect(entry.feedCount).toBeGreaterThan(0);
      expect(entry.categories.length).toBeGreaterThan(0);
    }
  });
});

describe("retired sources", () => {
  it("are neither collected nor listed, but keep their name", () => {
    const listed = listSources().map(s => s.id);
    for (const source of RETIRED_SOURCES) {
      expect(source.feeds).toEqual([]);
      expect(listed).not.toContain(source.id);
      expect(getSourceName(source.id)).toBe(source.name);
    }
  });
});
