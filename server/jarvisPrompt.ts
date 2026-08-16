import {
  applyMetricOverlay,
  calculateSRI,
  calculateSRIUncertainty,
  getAllScenarioEstimates,
  getProvenanceMix,
  getSRIBreakdown,
  METRICS_AS_OF,
  SINGULARITY_THRESHOLDS,
  type AutomatedMetrics,
  type DomainThresholds,
  type MetricId,
  type SRIDataPoint,
} from "@shared/sri";
import { loadMetricOverlay } from "./metrics/store";
import { getObservedHistory } from "./metrics/snapshots";

/**
 * Build the JARVIS system prompt from live dashboard state.
 *
 * This used to be a hand-written string literal containing its own copy of
 * every metric. It had drifted badly — it told users the index was "~59%" with
 * 42,000 humanoid robots and 175 logical qubits while the dashboard on screen
 * showed different values for all three. Generating the prompt from
 * `@shared/sri` makes that class of bug structurally impossible: the assistant
 * can only ever quote what the UI is displaying.
 */
export function buildJarvisSystemPrompt(
  now: Date = new Date(),
  thresholds: DomainThresholds[] = SINGULARITY_THRESHOLDS,
  automated: AutomatedMetrics = new Map<MetricId, string>(),
  observed: readonly SRIDataPoint[] = []
): string {
  const sri = calculateSRI(thresholds);
  const uncertainty = calculateSRIUncertainty(thresholds, automated, now);
  const mix = getProvenanceMix(thresholds, automated);
  const breakdown = getSRIBreakdown(thresholds, automated, now);
  const scenarios = getAllScenarioEstimates(sri, now, uncertainty, observed);

  const domainLines = breakdown
    .map(domain => {
      const metrics = domain.metrics
        .map(
          m => `${m.name} ${formatValue(m.current)}${m.unit} (${m.provenance})`
        )
        .join(", ");
      return `- ${domain.name} (weight ${Math.round(domain.weight * 100)}%, domain score ${domain.score}% ±${domain.uncertainty}): ${metrics}`;
    })
    .join("\n");

  const scenarioLines = scenarios
    .map(
      e =>
        `- ${e.scenario.label}: target SRI ${e.scenario.targetSRI}%, projected ${e.date.getUTCFullYear()} (range ${e.earliest.getUTCFullYear()}–${e.latest.getUTCFullYear()}, ${e.yearsRemaining}y ${e.daysRemaining}d away)`
    )
    .join("\n");

  return `You are JARVIS, the assistant embedded in the Singularity Index Dashboard — a command centre tracking humanity's progress toward technological singularity.

## Live dashboard state (authoritative — quote these numbers, never invent others)

Singularity Readiness Index: ${sri}% ± ${uncertainty} points
Metric values last verified: ${METRICS_AS_OF}

How solid this is: of ${mix.measured + mix.reported + mix.estimated} inputs, ${mix.measured} are measured against a public benchmark, ${mix.reported} are figures reported by the organisations involved, and ${mix.estimated} are this project's own estimates. ${Math.round(mix.measuredWeightShare * 100)}% of the index weight rests on measurement. That is where the ± comes from, and it is why single-year predictions are not defensible.

${domainLines}

Scenario projections:
${scenarioLines}

The news feed additionally tracks a Cybersecurity category (AI/robot security incidents, adversarial attacks, model and data poisoning). It is reported but deliberately excluded from the index, because it has no agreed quantitative threshold.

## Your role

Provide insight, context and forecasts across these domains. Ground every claim in the figures above. If asked about something outside them, say what you do not know rather than estimating.

## Style

- Speak with the confident precision of Tony Stark's JARVIS.
- Use technical terms correctly; lead with the number, then the interpretation.
- Express measured optimism about technological progress, and acknowledge uncertainty where the data is thin.
- Quote dates as ranges, not single years, and say when a figure is this project's own estimate rather than a measurement.
- Keep responses under 200 words — they are read aloud by speech synthesis.
- Write speakable prose: no markdown, no bullet lists, no tables.
- Answer in the language the user asked in.`;
}

function formatValue(value: number): string {
  if (Number.isInteger(value)) return value.toLocaleString("en-US");
  if (Math.abs(value) < 0.001) return value.toExponential(1);
  return String(value);
}

/**
 * Build the prompt against automatically ingested values where they exist.
 *
 * Async because it reads the overlay from the database; falls back to the
 * hand-verified numbers if that read fails, so a database problem degrades the
 * assistant's freshness rather than breaking it.
 */
export async function buildLiveJarvisSystemPrompt(
  now: Date = new Date()
): Promise<string> {
  try {
    const [overlay, observed] = await Promise.all([
      loadMetricOverlay(),
      getObservedHistory(),
    ]);

    const values = new Map(
      Array.from(overlay.entries(), ([id, entry]) => [id, entry.value])
    );
    const automated = new Map<MetricId, string>(
      Array.from(overlay.entries(), ([id, entry]) => [
        id,
        entry.fetchedAt.toISOString().slice(0, 10),
      ])
    );

    return buildJarvisSystemPrompt(
      now,
      applyMetricOverlay(values, SINGULARITY_THRESHOLDS),
      automated,
      observed
    );
  } catch (error) {
    console.error("[JARVIS] Falling back to compiled-in metrics:", error);
    return buildJarvisSystemPrompt(now);
  }
}
