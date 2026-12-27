import { INDEX_REVISION_NOTE } from "@shared/metricEvidence";
import { describe, it, expect } from "vitest";
import { ASSISTANT_NAME } from "../shared/assistant";
import { buildJarvisSystemPrompt } from "./jarvisPrompt";
import { calculateSRI, SINGULARITY_THRESHOLDS } from "@shared/sri";

const NOW = new Date("2026-08-10T00:00:00.000Z");

/**
 * The prompt is the assistant's only source of truth about the dashboard, so
 * these tests pin the properties that matter if it drifts: it must quote the
 * index the UI shows, and it must disclose how much of that index is guesswork.
 * The predecessor of this file did not exist and the prompt was a hand-written
 * literal that had drifted to numbers the dashboard never displayed.
 */
describe("buildJarvisSystemPrompt", () => {
  it("introduces the assistant by its current name only", () => {
    const prompt = buildJarvisSystemPrompt(NOW);
    expect(prompt).toContain(`You are ${ASSISTANT_NAME}`);
    expect(prompt).not.toMatch(/jarvis|stark/i);
  });

  it("quotes the index the dashboard computes", () => {
    expect(buildJarvisSystemPrompt(NOW)).toContain(`${calculateSRI()}%`);
  });

  it("states the index as a band, not a bare figure", () => {
    expect(buildJarvisSystemPrompt(NOW)).toMatch(/±\s*[\d.]+ points/);
  });

  it("discloses the provenance mix and the measured weight share", () => {
    const prompt = buildJarvisSystemPrompt(NOW);
    expect(prompt).toContain("measured against a public benchmark");
    expect(prompt).toContain("this project's own estimates");
    expect(prompt).toMatch(/\d+% of the index weight rests on measurement/);
  });

  it("gives every scenario a date range rather than one year", () => {
    // A single year would claim a precision the inputs cannot support.
    const prompt = buildJarvisSystemPrompt(NOW);
    const ranges = prompt.match(/range \d{4}–\d{4}/g) ?? [];
    expect(ranges.length).toBe(3);
  });

  it("labels every metric with where its value came from", () => {
    const prompt = buildJarvisSystemPrompt(NOW);
    const metricCount = SINGULARITY_THRESHOLDS.reduce(
      (n, d) => n + d.metrics.length,
      0
    );
    const labelled = prompt.match(/\((measured|reported|estimated)\)/g) ?? [];
    expect(labelled.length).toBe(metricCount);
  });

  it("calls a metric measured once an automated source supplies it", () => {
    const reported = SINGULARITY_THRESHOLDS.flatMap(d => d.metrics).find(
      m => m.provenance === "reported" && !m.publisherEstimate
    );
    if (!reported) throw new Error("expected at least one reported metric");

    const countReported = (prompt: string) =>
      (prompt.match(/\(reported\)/g) ?? []).length;

    const before = countReported(buildJarvisSystemPrompt(NOW));
    const after = countReported(
      buildJarvisSystemPrompt(
        NOW,
        SINGULARITY_THRESHOLDS,
        new Map([[reported.id, { verifiedAt: "2026-08-10", automated: true }]])
      )
    );

    expect(after).toBe(before - 1);
  });

  it("knows why the index fell and what limits the new inputs", () => {
    const prompt = buildJarvisSystemPrompt(NOW);
    expect(prompt).toContain(INDEX_REVISION_NOTE);
    expect(prompt).toContain("not an Nvidia list price");
    expect(prompt).toContain("not on physical robots");
  });

  it("instructs the assistant not to invent numbers", () => {
    expect(buildJarvisSystemPrompt(NOW)).toContain("never invent others");
  });

  it("narrows the band as automation covers more of the index", () => {
    const bandOf = (prompt: string) =>
      Number(prompt.match(/± ([\d.]+) points/)?.[1]);

    const allAutomated = new Map(
      SINGULARITY_THRESHOLDS.flatMap(d =>
        d.metrics.map(
          m => [m.id, { verifiedAt: "2026-08-10", automated: true }] as const
        )
      )
    );

    expect(
      bandOf(buildJarvisSystemPrompt(NOW, SINGULARITY_THRESHOLDS, allAutomated))
    ).toBeLessThan(bandOf(buildJarvisSystemPrompt(NOW)));
  });
});
