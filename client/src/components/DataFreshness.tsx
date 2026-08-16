import { AlertTriangle, CalendarClock, RadioTower } from "lucide-react";
import { getMetricsFreshness, METRICS_STALE_AFTER_DAYS } from "@shared/sri";
import { trpc } from "@/lib/trpc";

/**
 * "Data as of" badge.
 *
 * The dashboard presents itself as a real-time command centre, but most of the
 * metric values behind the index are entered by hand. Without this badge a
 * visitor has no way to tell a freshly updated index from one that has been
 * sitting for months, and the countdown looks more authoritative than the
 * inputs justify.
 *
 * When automated sources are ingesting values, the badge additionally reports
 * how many metrics are live. That indicator stays hidden while the count is
 * zero, so it appears by itself once sources are verified rather than sitting
 * there reading "0 automated".
 */
export function DataFreshness({ className = "" }: { className?: string }) {
  const { asOf, ageDays, isStale, staleMetrics, totalMetrics } =
    getMetricsFreshness();

  // Cheap and cacheable; failure is silent because this is a decoration on top
  // of a value that is already correct without it.
  const { data } = trpc.metrics.current.useQuery(undefined, {
    staleTime: 5 * 60 * 1000,
    retry: false,
  });

  const automatedCount = data?.values.length ?? 0;
  const newestAutomated = data?.values.reduce<Date | null>((newest, value) => {
    const fetchedAt = new Date(value.fetchedAt);
    return !newest || fetchedAt > newest ? fetchedAt : newest;
  }, null);

  const label = formatDate(asOf);

  const title = [
    isStale
      ? `${staleMetrics.length} of ${totalMetrics} metrics are older than ` +
        `${METRICS_STALE_AFTER_DAYS} days; the oldest (${staleMetrics[0]?.name}) ` +
        `was last checked on ${label}, ${ageDays} days ago. The projected date ` +
        `is extrapolated from these values.`
      : `All ${totalMetrics} metrics verified within the last ` +
        `${METRICS_STALE_AFTER_DAYS} days; oldest is ${label} (${ageDays} days ago).`,
    automatedCount > 0 && newestAutomated
      ? `${automatedCount} metric${automatedCount === 1 ? "" : "s"} update automatically; ` +
        `most recent fetch ${newestAutomated.toLocaleString()}.`
      : "No metrics are updating automatically yet.",
  ].join(" ");

  return (
    <div
      className={`flex items-center gap-1.5 ${className}`}
      title={title}
      aria-label={title}
    >
      <div className="flex items-center gap-1">
        {isStale ? (
          <AlertTriangle size={9} className="text-amber-400/80 flex-shrink-0" />
        ) : (
          <CalendarClock size={9} className="text-cyan-500/40 flex-shrink-0" />
        )}
        <span
          className={`text-[6px] sm:text-[7px] tracking-[0.15em] uppercase whitespace-nowrap ${
            isStale ? "text-amber-400/70" : "text-cyan-500/35"
          }`}
          style={{ fontFamily: "Share Tech Mono, monospace" }}
        >
          {isStale
            ? `Stale · ${staleMetrics.length}/${totalMetrics} review`
            : `Data ${label}`}
        </span>
      </div>

      {automatedCount > 0 && (
        <div className="flex items-center gap-1">
          <span className="text-cyan-500/20 text-[6px]">│</span>
          <RadioTower size={9} className="text-emerald-400/70 flex-shrink-0" />
          <span
            className="text-[6px] sm:text-[7px] tracking-[0.15em] uppercase whitespace-nowrap text-emerald-400/60"
            style={{ fontFamily: "Share Tech Mono, monospace" }}
          >
            {automatedCount} live
          </span>
        </div>
      )}
    </div>
  );
}

function formatDate(iso: string): string {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}
