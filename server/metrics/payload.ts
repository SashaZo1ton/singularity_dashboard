import { inflateRawSync } from "node:zlib";
import type { MetricSource } from "@shared/metricSources";

/**
 * Turning an HTTP response into the text an extractor reads.
 *
 * Shared by the pipeline and `pnpm metrics:probe`, so a source is verified
 * against exactly the code that will later ingest it.
 */

export interface PayloadResponse {
  text: () => Promise<string>;
  arrayBuffer?: () => Promise<ArrayBuffer>;
}

export async function readPayload(
  source: Pick<MetricSource, "format" | "zipEntry">,
  response: PayloadResponse
): Promise<string> {
  if (source.format !== "zip") return response.text();
  if (!source.zipEntry) throw new Error("zip source has no zipEntry");
  if (!response.arrayBuffer) throw new Error("response has no binary body");
  return readZipEntry(
    Buffer.from(await response.arrayBuffer()),
    source.zipEntry
  );
}

const END_OF_DIRECTORY = 0x06054b50;
const DIRECTORY_ENTRY = 0x02014b50;
const LOCAL_HEADER = 0x04034b50;

/** Far above any dataset read here; stops a hostile archive filling memory. */
const MAX_ENTRY_BYTES = 50 * 1024 * 1024;

/**
 * Read one text file out of a zip archive.
 *
 * Covers stored and deflated entries, which is what publishers ship. Throws on
 * anything else; the caller records that as a failed fetch.
 */
export function readZipEntry(zip: Buffer, name: string): string {
  const end = zip.lastIndexOf(
    Buffer.from([0x50, 0x4b, 0x05, 0x06]) // END_OF_DIRECTORY, little-endian
  );
  if (end === -1 || zip.readUInt32LE(end) !== END_OF_DIRECTORY) {
    throw new Error("response is not a zip archive");
  }

  const entryCount = zip.readUInt16LE(end + 10);
  let at = zip.readUInt32LE(end + 16);

  for (let i = 0; i < entryCount; i++) {
    if (zip.readUInt32LE(at) !== DIRECTORY_ENTRY) {
      throw new Error("zip directory is corrupt");
    }
    const method = zip.readUInt16LE(at + 10);
    const compressedSize = zip.readUInt32LE(at + 20);
    const nameLength = zip.readUInt16LE(at + 28);
    const extraLength = zip.readUInt16LE(at + 30);
    const commentLength = zip.readUInt16LE(at + 32);
    const local = zip.readUInt32LE(at + 42);
    const entryName = zip.toString("utf8", at + 46, at + 46 + nameLength);

    if (entryName === name) {
      if (zip.readUInt32LE(local) !== LOCAL_HEADER) {
        throw new Error("zip entry is corrupt");
      }
      // The local header repeats the name and may carry a different extra field.
      const start =
        local +
        30 +
        zip.readUInt16LE(local + 26) +
        zip.readUInt16LE(local + 28);
      const body = zip.subarray(start, start + compressedSize);

      if (method === 0) return body.toString("utf8");
      if (method === 8) {
        return inflateRawSync(body, {
          maxOutputLength: MAX_ENTRY_BYTES,
        }).toString("utf8");
      }
      throw new Error(`unsupported zip compression method ${method}`);
    }

    at += 46 + nameLength + extraLength + commentLength;
  }

  throw new Error(`zip has no entry named ${name}`);
}
