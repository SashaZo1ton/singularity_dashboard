import { AlertTriangle, CalendarClock } from "lucide-react";
import { getMetricsFreshness, METRICS_STALE_AFTER_DAYS } from "@shared/sri";

/**
 * "Data as of" badge.
 *
 * The dashboard presents itself as a real-time command centre, but the metric
 * values behind the index are entered by hand. Without this badge a visitor has
 * no way to tell a freshly updated index from one that has been sitting for
 * months, and the countdown looks more authoritative than the inputs justify.
 *
 * Once the set is older than METRICS_STALE_AFTER_DAYS the badge turns amber.
 */
export function DataFreshness({ className = "" }: { className?: string }) {
  const { asOf, ageDays, isStale } = getMetricsFreshness();

  const label = new Date(`${asOf}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });

  const title = isStale
    ? `Index metrics were last verified on ${label} — ${ageDays} days ago. ` +
      `Values older than ${METRICS_STALE_AFTER_DAYS} days may no longer reflect reality; ` +
      `the projected date is extrapolated from them.`
    : `Index metrics last verified on ${label} (${ageDays} days ago).`;

  return (
    <div
      className={`flex items-center gap-1 ${className}`}
      title={title}
      aria-label={title}
    >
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
        Data {label}
      </span>
    </div>
  );
}
