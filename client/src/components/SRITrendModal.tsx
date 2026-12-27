import { ChevronDown, ExternalLink, X } from "lucide-react";
import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  getSingularityEstimate,
  SCENARIOS,
  type ScenarioType,
  type SRIInputs,
} from "@shared/sri";
import {
  EVIDENCE_REVIEWED_ON,
  getMetricsWithoutFreshData,
  INDEX_REVISION_NOTE,
  METRIC_EVIDENCE,
} from "@shared/metricEvidence";
import { SRITrendChart } from "./SRITrendChart";
import { useAudioEngine } from "@/hooks/useAudioEngine";
import { getMetricLedgerRows } from "@/lib/metricLedger";

const noFreshData = new Set(getMetricsWithoutFreshData());

/**
 * The index explained: the trend chart, the domain breakdown, and the
 * methodology in plain words.
 *
 * Reached by clicking the headline SRI figure. Presented as a modal rather than
 * a panel so the HUD layout is untouched and none of this costs anything until
 * someone asks for it.
 */
export function SRITrendModal({
  open,
  onClose,
  activeScenario,
  inputs,
}: {
  open: boolean;
  onClose: () => void;
  activeScenario: ScenarioType;
  inputs?: SRIInputs;
}) {
  const { playClickSound } = useAudioEngine();
  const estimate = getSingularityEstimate(activeScenario, new Date(), inputs);
  const [showLedger, setShowLedger] = useState(false);
  const ledgerRows = useMemo(() => getMetricLedgerRows(), []);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[#030810]/85 backdrop-blur-sm"
          onClick={() => {
            playClickSound();
            onClose();
          }}
        >
          <motion.div
            initial={{ scale: 0.96, y: 12 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.96, y: 12 }}
            transition={{ duration: 0.18 }}
            className="hud-panel relative w-full max-w-3xl max-h-[88vh] overflow-y-auto custom-scrollbar p-4 sm:p-6"
            onClick={event => event.stopPropagation()}
          >
            <div className="hud-panel-corners absolute inset-0 pointer-events-none" />

            <div className="flex items-start justify-between gap-4 mb-3">
              <div>
                <h2
                  className="text-sm sm:text-base font-bold text-white tracking-[0.15em]"
                  style={{ fontFamily: "Orbitron, sans-serif" }}
                >
                  SINGULARITY READINESS INDEX
                </h2>
                <p
                  className="text-[7px] sm:text-[8px] text-cyan-500/50 tracking-[0.15em] mt-0.5"
                  style={{ fontFamily: "Share Tech Mono, monospace" }}
                >
                  {estimate.sri} ± {estimate.uncertainty}% · VERIFIED{" "}
                  {estimate.metricsAsOf} ·{" "}
                  {Math.round(estimate.dataQuality * 100)}% MEASURED · FIT{" "}
                  {estimate.fitQuality.toUpperCase()}
                </p>
              </div>
              <button
                onClick={() => {
                  playClickSound();
                  onClose();
                }}
                className="text-cyan-500/50 hover:text-cyan-300 transition-colors flex-shrink-0"
                aria-label="Close"
              >
                <X size={16} />
              </button>
            </div>

            <SRITrendChart
              activeScenario={activeScenario}
              inputs={inputs}
              className="mb-4"
            />

            <p
              className="text-[8px] sm:text-[9px] leading-relaxed text-cyan-300/70 mb-4"
              style={{ fontFamily: "Share Tech Mono, monospace" }}
            >
              The index is roughly between{" "}
              {Math.round(Math.max(0, estimate.sri - estimate.uncertainty))}%
              and{" "}
              {Math.round(Math.min(100, estimate.sri + estimate.uncertainty))}%:
              some values are uncertain, and other reasonable metrics would give
              a different result.
            </p>
            <p
              className="text-[8px] sm:text-[9px] leading-relaxed text-cyan-300/70 mb-4"
              style={{ fontFamily: "Share Tech Mono, monospace" }}
            >
              {INDEX_REVISION_NOTE}
            </p>

            {/* Domain breakdown */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5 mb-4">
              {estimate.breakdown.map(domain => (
                <div key={domain.key} className="flex items-center gap-2">
                  <span
                    className="text-[7px] sm:text-[8px] text-cyan-500/60 w-32 sm:w-36 flex-shrink-0 truncate tracking-[0.08em] uppercase"
                    style={{ fontFamily: "Share Tech Mono, monospace" }}
                    title={`${domain.name} — weight ${Math.round(domain.weight * 100)}%`}
                  >
                    {domain.name}
                  </span>
                  <div className="flex-1 h-1 bg-cyan-500/10 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-[width] duration-500"
                      style={{
                        width: `${domain.score}%`,
                        background: `linear-gradient(90deg, ${SCENARIOS[activeScenario].color}60, ${SCENARIOS[activeScenario].color})`,
                      }}
                    />
                  </div>
                  <span
                    className="text-[7px] sm:text-[8px] text-cyan-300/70 w-14 text-right flex-shrink-0"
                    style={{ fontFamily: "Share Tech Mono, monospace" }}
                  >
                    {domain.score}%
                    <span className="text-cyan-500/30">
                      {" "}
                      ×{Math.round(domain.weight * 100)}
                    </span>
                  </span>
                </div>
              ))}
            </div>

            <section className="border-t border-cyan-500/10 pt-3 mb-4">
              <button
                type="button"
                onClick={() => {
                  playClickSound();
                  setShowLedger(value => !value);
                }}
                aria-expanded={showLedger}
                className="w-full flex items-center justify-between gap-3 text-left text-cyan-400/75 hover:text-cyan-200 transition-colors"
              >
                <span
                  className="text-[8px] sm:text-[9px] tracking-[0.15em] uppercase"
                  style={{ fontFamily: "Share Tech Mono, monospace" }}
                >
                  Metric provenance · {ledgerRows.length} inputs
                </span>
                <ChevronDown
                  size={13}
                  className={`transition-transform ${showLedger ? "rotate-180" : ""}`}
                />
              </button>

              {showLedger && (
                <div className="mt-2 max-h-56 overflow-y-auto custom-scrollbar divide-y divide-cyan-500/10">
                  {ledgerRows.map(row => (
                    <div
                      key={row.id}
                      className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 py-2"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[8px] sm:text-[9px] text-cyan-200 truncate">
                            {row.name}
                          </span>
                          <span className="text-[6px] text-cyan-500/35 uppercase whitespace-nowrap">
                            {row.provenance}
                          </span>
                        </div>
                        <span
                          className="block text-[6px] sm:text-[7px] text-cyan-500/40 truncate"
                          title={row.domain}
                        >
                          {row.domain}
                        </span>
                      </div>
                      <div className="text-right min-w-0">
                        {row.source.kind === "candidate" ? (
                          <a
                            href={row.source.homepage}
                            target="_blank"
                            rel="noreferrer"
                            className={`inline-flex items-center gap-1 text-[7px] sm:text-[8px] ${
                              row.source.verified
                                ? "text-emerald-300/80"
                                : "text-amber-300/75"
                            } hover:text-cyan-100`}
                            title={
                              row.source.verified
                                ? "Verified source"
                                : "Candidate source — not live"
                            }
                          >
                            {row.source.label}{" "}
                            {row.source.verified ? "LIVE" : "REVIEW"}
                            <ExternalLink size={8} />
                          </a>
                        ) : row.source.reference ? (
                          <a
                            href={row.source.reference.url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-[7px] sm:text-[8px] text-cyan-300/75 hover:text-cyan-100"
                            title={`${row.source.reference.title}. ${row.source.reason}`}
                          >
                            <span className="max-w-32 sm:max-w-56 truncate">
                              {row.source.reference.title}
                            </span>{" "}
                            MANUAL
                            <ExternalLink size={8} />
                          </a>
                        ) : (
                          <span
                            className="inline-block max-w-32 truncate text-[7px] sm:text-[8px] text-cyan-500/45"
                            title={row.source.reason}
                          >
                            MANUAL
                          </span>
                        )}
                        <span className="block text-[6px] text-cyan-500/35 font-mono">
                          data from {row.verifiedAt}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Limits a visitor should not have to open the ledger to find */}
            <ul
              className="text-[8px] sm:text-[9px] leading-relaxed text-cyan-300/70 border-t border-cyan-500/10 pt-3 mb-3"
              style={{ fontFamily: "Share Tech Mono, monospace" }}
            >
              {ledgerRows.map(row => {
                const caveat = METRIC_EVIDENCE[row.id].caveat;
                return (
                  caveat && (
                    <li key={row.id}>
                      {row.name}: {caveat}
                    </li>
                  )
                );
              })}
            </ul>

            {/* Methodology, generated from the model rather than written by hand */}
            <p
              className="text-[7px] sm:text-[8px] leading-relaxed text-cyan-500/40 border-t border-cyan-500/10 pt-3"
              style={{ fontFamily: "Share Tech Mono, monospace" }}
            >
              {estimate.methodology}
            </p>

            {/* Metrics the last review could not support with a recent source */}
            <p
              className="text-[7px] sm:text-[8px] leading-relaxed text-amber-400/60 pt-2"
              style={{ fontFamily: "Share Tech Mono, monospace" }}
            >
              No recent data as of {EVIDENCE_REVIEWED_ON}:{" "}
              {estimate.breakdown
                .flatMap(domain => domain.metrics)
                .filter(metric => noFreshData.has(metric.id))
                .map((metric, i) => (
                  <span key={metric.id} title={METRIC_EVIDENCE[metric.id].note}>
                    {i > 0 && ", "}
                    {metric.name}
                  </span>
                ))}
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
