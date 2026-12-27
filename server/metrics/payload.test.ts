import { deflateRawSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { getMetricSource } from "@shared/metricSources";
import { extract, parseCsv } from "./extract";
import { ingestSource } from "./ingest";
import { readZipEntry } from "./payload";

/** Minimal archive writer: enough structure for the reader to navigate. */
function makeZip(files: Record<string, string>, method: 0 | 8 = 8): Buffer {
  const locals: Buffer[] = [];
  const directory: Buffer[] = [];
  let offset = 0;

  for (const [name, text] of Object.entries(files)) {
    const body = method === 8 ? deflateRawSync(text) : Buffer.from(text);
    const nameBytes = Buffer.from(name);

    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(method, 8);
    local.writeUInt16LE(nameBytes.length, 26);
    locals.push(local, nameBytes, body);

    const entry = Buffer.alloc(46);
    entry.writeUInt32LE(0x02014b50, 0);
    entry.writeUInt16LE(method, 10);
    entry.writeUInt32LE(body.length, 20);
    entry.writeUInt16LE(nameBytes.length, 28);
    entry.writeUInt32LE(offset, 42);
    directory.push(entry, nameBytes);

    offset += 30 + nameBytes.length + body.length;
  }

  const directoryBytes = Buffer.concat(directory);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(Object.keys(files).length, 10);
  end.writeUInt32LE(directoryBytes.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, directoryBytes, end]);
}

describe("readZipEntry", () => {
  it.each([0, 8] as const)("reads the named entry (method %i)", method => {
    const zip = makeZip({ "a.csv": "first", "b.csv": "second" }, method);
    expect(readZipEntry(zip, "b.csv")).toBe("second");
  });

  it("rejects a missing entry and a body that is not a zip", () => {
    expect(() => readZipEntry(makeZip({ "a.csv": "x" }), "b.csv")).toThrow(
      /no entry/
    );
    expect(() => readZipEntry(Buffer.from("<html>"), "a.csv")).toThrow(
      /not a zip/
    );
  });
});

describe("csv-max", () => {
  it("honours quoted commas, quotes and newlines", () => {
    expect(parseCsv('a,b\r\n"x, ""y""\nz",2\n')).toEqual([
      ["a", "b"],
      ['x, "y"\nz', "2"],
    ]);
  });

  it("takes the best numeric value and reports a missing column", () => {
    const csv = 'name,score\n"a, b",0.5\nc,\nd,0.9\n';
    expect(extract({ kind: "csv-max", field: "score" }, csv)).toEqual({
      ok: true,
      value: 0.9,
    });
    expect(extract({ kind: "csv-max", field: "mean" }, csv).ok).toBe(false);
  });
});

describe("configured sources", () => {
  it("reads GPQA Diamond out of the Epoch AI archive, rounded", async () => {
    const zip = makeZip({
      "gpqa_diamond.csv": "Model version,mean_score\na,0.9684343\nb,0.95\n",
    });
    const outcome = await ingestSource(
      getMetricSource("gpqa_diamond")!,
      undefined,
      async () => ({
        ok: true,
        status: 200,
        text: async () => "",
        arrayBuffer: async () => new Uint8Array(zip).buffer,
      })
    );
    expect(outcome).toMatchObject({ status: "accepted", value: 96.8 });
  });

  it("reads the ranked ARC-AGI-2 leader, not the Kaggle reference score", () => {
    // Trimmed from the live page: the heading and an excluded score come first.
    const html = `<h2>ARC-AGI-2</h2><span>91.3%</span>
      <a aria-label="98.5%. Cost per task: $0.059. 1st place on ARC-AGI-1. When">
      <a aria-label="95.4%. Cost per task: $0.400. 3rd place on ARC-AGI-2. When">
      <a aria-label="95.8%. Cost per task: $0.500. 1st place on ARC-AGI-2. When">`;
    expect(extract(getMetricSource("arc_agi_2")!.extractor, html)).toEqual({
      ok: true,
      value: 95.8,
    });
  });
});
