import { describe, it, expect } from "vitest";
import { extract, readPath, toNumber } from "./extract";

/**
 * These extractors run unattended against third-party pages that can be
 * redesigned without notice, so the failure cases matter more than the happy
 * path: a wrong number that looks plausible is the outcome to prevent.
 */

describe("readPath", () => {
  const data = {
    a: { b: { c: 42 } },
    list: [{ score: 1 }, { score: 2 }],
    nullable: null,
  };

  it("reads a dotted path", () => {
    expect(readPath(data, "a.b.c")).toBe(42);
  });

  it("reads bracket array indices", () => {
    expect(readPath(data, "list[1].score")).toBe(2);
  });

  it("reads dotted array indices", () => {
    expect(readPath(data, "list.0.score")).toBe(1);
  });

  it("returns undefined for a missing key rather than throwing", () => {
    expect(readPath(data, "a.nope.c")).toBeUndefined();
  });

  it("returns undefined when hopping through null", () => {
    expect(readPath(data, "nullable.deep")).toBeUndefined();
  });

  it("returns undefined for a non-integer array index", () => {
    expect(readPath(data, "list.x")).toBeUndefined();
  });

  it("returns undefined when indexing into a scalar", () => {
    expect(readPath(data, "a.b.c.d")).toBeUndefined();
  });
});

describe("toNumber", () => {
  it("passes through a finite number", () => {
    expect(toNumber(85.2)).toEqual({ ok: true, value: 85.2 });
  });

  it("parses a plain numeric string", () => {
    expect(toNumber("85.2")).toEqual({ ok: true, value: 85.2 });
  });

  it.each([
    ["85.2%", 85.2],
    ["$195", 195],
    ["155,000", 155000],
    ["  42  ", 42],
    ["8e-5", 0.00008],
    ["-3.5", -3.5],
  ])("normalises %s", (input, expected) => {
    expect(toNumber(input)).toEqual({ ok: true, value: expected });
  });

  it.each([NaN, Infinity, -Infinity])("rejects %s", value => {
    expect(toNumber(value).ok).toBe(false);
  });

  it.each([true, null, undefined, {}, []])(
    "rejects non-scalar %s",
    (value: unknown) => {
      expect(toNumber(value).ok).toBe(false);
    }
  );

  it.each(["", "N/A", "coming soon", "12.3.4", "--5"])(
    "rejects unparseable %s",
    input => {
      expect(toNumber(input).ok).toBe(false);
    }
  );
});

describe("extract — json", () => {
  it("pulls a value at a path", () => {
    const payload = JSON.stringify({ metrics: { swe: 85.2 } });
    expect(extract({ kind: "json", path: "metrics.swe" }, payload)).toEqual({
      ok: true,
      value: 85.2,
    });
  });

  it("reports a missing path", () => {
    const result = extract({ kind: "json", path: "a.b" }, JSON.stringify({}));
    expect(result).toMatchObject({ ok: false });
    expect(result.ok === false && result.reason).toMatch(/path not found/);
  });

  it("reports an HTML error page served instead of JSON", () => {
    const result = extract(
      { kind: "json", path: "a" },
      "<!doctype html><html><body>404</body></html>"
    );
    expect(result).toMatchObject({ ok: false });
    expect(result.ok === false && result.reason).toMatch(/not JSON/);
  });
});

describe("extract — json-max", () => {
  const leaderboard = JSON.stringify({
    results: [
      { name: "model-a", resolved: 71.4 },
      { name: "model-b", resolved: 85.2 },
      { name: "model-c", resolved: 64.0 },
    ],
  });

  it("returns the best entry, not the first or last", () => {
    expect(
      extract(
        { kind: "json-max", path: "results", field: "resolved" },
        leaderboard
      )
    ).toEqual({ ok: true, value: 85.2 });
  });

  it("ignores rows whose field is not numeric", () => {
    const mixed = JSON.stringify({
      results: [{ resolved: "n/a" }, { resolved: 50 }, { notScore: 99 }],
    });
    expect(
      extract({ kind: "json-max", path: "results", field: "resolved" }, mixed)
    ).toEqual({ ok: true, value: 50 });
  });

  it("fails when the path is not an array", () => {
    const result = extract(
      { kind: "json-max", path: "results", field: "resolved" },
      JSON.stringify({ results: { resolved: 5 } })
    );
    expect(result).toMatchObject({ ok: false });
    expect(result.ok === false && result.reason).toMatch(/not an array/);
  });

  it("fails on an empty leaderboard rather than inventing a zero", () => {
    const result = extract(
      { kind: "json-max", path: "results", field: "resolved" },
      JSON.stringify({ results: [] })
    );
    expect(result).toMatchObject({ ok: false });
    expect(result.ok === false && result.reason).toMatch(/empty array/);
  });

  it("fails when no row carries the field", () => {
    const result = extract(
      { kind: "json-max", path: "results", field: "resolved" },
      JSON.stringify({ results: [{ other: 1 }, { other: 2 }] })
    );
    expect(result).toMatchObject({ ok: false });
    expect(result.ok === false && result.reason).toMatch(/no numeric/);
  });
});

describe("extract — regex", () => {
  const page = `
    <section><h2>ARC-AGI-2</h2>
    <span class="score">77.1 %</span></section>`;

  it("captures a number from surrounding markup", () => {
    expect(
      extract(
        {
          kind: "regex",
          pattern: "ARC-AGI-2[\\s\\S]{0,80}?([0-9.]+)\\s*%",
          flags: "i",
        },
        page
      )
    ).toEqual({ ok: true, value: 77.1 });
  });

  it("reports a pattern that does not match", () => {
    const result = extract({ kind: "regex", pattern: "NOTHING([0-9]+)" }, page);
    expect(result).toMatchObject({ ok: false });
    expect(result.ok === false && result.reason).toMatch(/did not match/);
  });

  it("reports a pattern with no capturing group", () => {
    const result = extract({ kind: "regex", pattern: "ARC-AGI-2" }, page);
    expect(result).toMatchObject({ ok: false });
    expect(result.ok === false && result.reason).toMatch(/capturing group/);
  });

  it("reports an invalid pattern instead of throwing", () => {
    const result = extract({ kind: "regex", pattern: "([0-9]+" }, page);
    expect(result).toMatchObject({ ok: false });
    expect(result.ok === false && result.reason).toMatch(/invalid pattern/);
  });
});

describe("extract — regex-max", () => {
  const table =
    "|Model A|P|2026|CoT|88.0%|61.4%|—|\n|Model B|P|2026|CoT|97.5%|92.5%|—|";
  const pattern = "\\|(?:[^\\r\\n|]*\\|){5}\\s*([0-9]+(?:\\.[0-9]+)?)%\\s*\\|";
  it("returns the maximum from a specific leaderboard column", () => {
    expect(extract({ kind: "regex-max", pattern }, table)).toEqual({
      ok: true,
      value: 92.5,
    });
  });
});

it("extracts the ARC-AGI-2 cell from the official ARC Prize row markup", () => {
  const row =
    '<span class="text-right tabular-nums text-neutral-300">97.5%</span><span class="text-right tabular-nums text-neutral-300">92.5%</span>';
  const pattern =
    'text-neutral-300">[0-9]{1,3}(?:\\.[0-9]+)?%<\\/span><span[^>]*>[\\s\\S]{0,80}?([0-9]{1,3}(?:\\.[0-9]+)?)%';
  expect(extract({ kind: "regex-max", pattern }, row)).toEqual({
    ok: true,
    value: 92.5,
  });
});

describe("csv-latest-ratio", () => {
  const spec = {
    kind: "csv-latest-ratio" as const,
    where: { Maker: "Nvidia", China: "" },
    latestBy: "Released",
    numerator: "Price",
    denominator: "Ops",
  };
  const header = "Name,Maker,China,Released,Price,Ops\n";

  it("divides the columns of the newest matching row", () => {
    const csv =
      header +
      "Old,Nvidia,,2025-02-15,37000,5000\n" +
      "New,Nvidia,,2026-09-30,75000,17500\n" +
      "Export,Nvidia,True,2026-10-30,1,1\n" +
      "Other,Google,,2026-11-30,1,1\n";
    expect(extract(spec, csv)).toEqual({ ok: true, value: 75000 / 17500 });
  });

  it("skips chips that are unpriced or not out yet", () => {
    const csv =
      header +
      "Out,Nvidia,,2026-09-30,75000,17500\n" +
      "Unpriced,Nvidia,,2026-10-30,,17500\n" +
      "Announced,Nvidia,,2999-01-01,90000,35000\n";
    expect(extract(spec, csv)).toEqual({ ok: true, value: 75000 / 17500 });
  });

  it("fails when a filter column disappears instead of matching every row", () => {
    const csv = "Name,Maker,Released,Price,Ops\nX,Nvidia,2026-09-30,1,1\n";
    expect(extract(spec, csv)).toEqual({
      ok: false,
      reason: 'no "China" column',
    });
  });
});
