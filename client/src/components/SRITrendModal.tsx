import { X } from "lucide-react";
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
  METRIC_EVIDENCE,
} from "@shared/metricEvidence";
import { SRITrendChart } from "./SRITrendChart";
import { useAudioEngine } from "@/hooks/useAudioEngine";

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
