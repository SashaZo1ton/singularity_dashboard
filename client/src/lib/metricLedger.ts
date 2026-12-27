import { METRIC_EVIDENCE } from "@shared/metricEvidence";
import { MANUAL_ONLY, METRIC_SOURCES } from "@shared/metricSources";
import { SINGULARITY_THRESHOLDS, type MetricId } from "@shared/sri";
import type { MetricProvenance } from "@shared/confidence";

export interface MetricLedgerRow {
  id: MetricId;
  domain: string;
  name: string;
  verifiedAt: string;
  provenance: MetricProvenance;
  source:
    | { kind: "candidate"; label: string; homepage: string; verified: boolean }
    | {
        kind: "manual";
        reason: string;
        reference: { title: string; url: string } | null;
      };
}

/**
 * A transparent source ledger for the SRI modal. Candidate endpoints are never
 * presented as live until their descriptor is explicitly verified.
 */
export function getMetricLedgerRows(): MetricLedgerRow[] {
  return SINGULARITY_THRESHOLDS.flatMap(domain =>
    domain.metrics.map(metric => {
      const candidate = METRIC_SOURCES.find(
        source => source.metricId === metric.id
      );

      return {
        id: metric.id,
        domain: domain.name,
        name: metric.name,
        verifiedAt: metric.verifiedAt,
        provenance: metric.provenance,
        source: candidate
          ? {
              kind: "candidate" as const,
              label: candidate.publisher,
              homepage: candidate.homepage,
              verified: candidate.verified,
            }
          : {
              kind: "manual" as const,
              reason:
                MANUAL_ONLY[metric.id] ??
                "No machine-readable source has been approved for this metric.",
              reference: METRIC_EVIDENCE[metric.id].source,
            },
      };
    })
  );
}
