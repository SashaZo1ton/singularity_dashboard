import { useMemo } from "react";
import {
  applyMetricOverlay,
  buildLiveMetrics,
  SINGULARITY_THRESHOLDS,
  type MetricId,
  type SRIDataPoint,
  type SRIInputs,
} from "@shared/sri";
import { trpc } from "@/lib/trpc";

/**
 * Everything the index needs that lives outside the bundle: ingested metric
 * values and the deployment's own recorded history.
 *
 * Both queries degrade to nothing. With neither, the dashboard renders from its
 * compiled-in, hand-verified numbers and the reconstructed history — which is
 * the normal state until sources have been probed and the scheduler has run for
 * a while. Nothing on screen is ever blank or wrong while data is missing; it
 * simply gets better as the automation comes online.
 */
export function useSRIInputs(): Required<SRIInputs> & {
  /** Metrics supplied by something other than the compiled-in default. */
  liveCount: number;
  /** Index values this deployment has recorded itself. */
  observedCount: number;
} {
  const { data: metrics } = trpc.metrics.current.useQuery(undefined, {
    staleTime: 5 * 60 * 1000,
    retry: false,
  });

  const { data: history } = trpc.metrics.history.useQuery(
    { limit: 3650 },
    { staleTime: 60 * 60 * 1000, retry: false }
  );

  return useMemo(() => {
    // Built by the same function the server uses, so the client cannot
    // disagree with the recorded snapshot about what is measured.
    const { overlay, live } = buildLiveMetrics(
      (metrics?.values ?? []).map(v => ({
        metricId: v.metricId as MetricId,
        value: v.value,
        fetchedAt: v.fetchedAt,
        entryKind: v.entryKind,
      }))
    );

    const observed: SRIDataPoint[] = history ?? [];

    return {
      thresholds: applyMetricOverlay(overlay, SINGULARITY_THRESHOLDS),
      live,
      observed,
      liveCount: overlay.size,
      observedCount: observed.length,
    };
  }, [metrics, history]);
}
