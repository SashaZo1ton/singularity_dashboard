import { useMemo } from "react";
import {
  applyMetricOverlay,
  SINGULARITY_THRESHOLDS,
  type DomainThresholds,
  type MetricId,
} from "@shared/sri";
import { trpc } from "@/lib/trpc";

/**
 * The index metrics, with automatically ingested values substituted in.
 *
 * Falls back to the compiled-in, hand-verified numbers whenever the query is
 * loading, has failed, or no source has produced a value — which is the normal
 * state until sources have been probed and marked verified. The dashboard is
 * therefore correct at every point, and simply becomes fresher as ingestion
 * comes online.
 */
export function useLiveThresholds(): {
  thresholds: DomainThresholds[];
  liveCount: number;
} {
  const { data } = trpc.metrics.current.useQuery(undefined, {
    staleTime: 5 * 60 * 1000,
    retry: false,
  });

  return useMemo(() => {
    const overlay = new Map<MetricId, number>(
      (data?.values ?? []).map(v => [v.metricId as MetricId, v.value])
    );

    return {
      thresholds: applyMetricOverlay(overlay, SINGULARITY_THRESHOLDS),
      liveCount: overlay.size,
    };
  }, [data]);
}
