import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Check, AlertTriangle, RotateCcw, Loader2 } from "lucide-react";
import {
  SINGULARITY_THRESHOLDS,
  getSRIBreakdown,
  type MetricId,
  type SRIInputs,
} from "@shared/sri";
import { getManualReason } from "@shared/metricSources";
import { trpc } from "@/lib/trpc";
import { parseMetricValue } from "@/lib/parseMetricValue";
import { useAudioEngine } from "@/hooks/useAudioEngine";

/**
 * Owner panel.
 *
 * Edits the numbers the index is built from, and runs the pipeline steps.
 *
 * This is the only editor for metric values. The alternative is editing
 * `shared/sri.ts` (`pnpm metrics:update`) and redeploying.
 *
 * Rendering is gated on `auth.me` reporting the admin role, and the server
 * enforces the same rule independently on every mutation — the gate here is
 * for tidiness, not security.
 */

type Tab = "metrics" | "pipeline";

export function OwnerPanel({
  open,
  onClose,
  inputs,
}: {
  open: boolean;
  onClose: () => void;
  inputs?: SRIInputs;
}) {
  const { playClickSound } = useAudioEngine();
  const [tab, setTab] = useState<Tab>("metrics");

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

            <div className="flex items-start justify-between gap-4 mb-4">
              <div>
                <h2
                  className="text-sm sm:text-base font-bold text-white tracking-[0.15em]"
                  style={{ fontFamily: "Orbitron, sans-serif" }}
                >
                  OWNER CONTROL
                </h2>
                <p className="mt-1 text-[9px] text-cyan-500/40 tracking-[0.1em]">
                  CHANGES HERE MOVE THE PUBLIC INDEX
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  playClickSound();
                  onClose();
                }}
                className="text-cyan-500/50 hover:text-cyan-300 transition-colors flex-shrink-0"
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>

            <div className="flex gap-1 mb-4 border-b border-cyan-500/10 pb-2">
              {(["metrics", "pipeline"] as const).map(key => (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    playClickSound();
                    setTab(key);
                  }}
                  className={`px-3 py-1 text-[9px] tracking-[0.18em] uppercase transition-colors ${
                    tab === key
                      ? "text-cyan-300 border-b border-cyan-400/60"
                      : "text-cyan-500/40 hover:text-cyan-400/70"
                  }`}
                >
                  {key}
                </button>
              ))}
            </div>

            {tab === "metrics" ? (
              <MetricsTab inputs={inputs} />
            ) : (
              <PipelineTab />
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Metrics
// ─────────────────────────────────────────────────────────────────────────────

function MetricsTab({ inputs }: { inputs?: SRIInputs }) {
  const breakdown = getSRIBreakdown(
    inputs?.thresholds ?? SINGULARITY_THRESHOLDS,
    inputs?.live,
    new Date()
  );

  const [editing, setEditing] = useState<MetricId | null>(null);

  return (
    <div className="space-y-4">
      {breakdown.map(domain => (
        <div key={domain.key}>
          <div className="flex items-baseline justify-between mb-1.5">
            <h3 className="text-[10px] tracking-[0.18em] text-cyan-400/70 uppercase">
              {domain.name}
            </h3>
            <span className="text-[9px] text-cyan-500/35">
              {domain.score}% ± {domain.uncertainty}
            </span>
          </div>

          <div className="space-y-1">
            {domain.metrics.map(metric => (
              <MetricRow
                key={metric.id}
                metric={metric}
                editing={editing === metric.id}
                onToggle={() =>
                  setEditing(editing === metric.id ? null : metric.id)
                }
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

type BreakdownMetric = ReturnType<
  typeof getSRIBreakdown
>[number]["metrics"][number];

function MetricRow({
  metric,
  editing,
  onToggle,
}: {
  metric: BreakdownMetric;
  editing: boolean;
  onToggle: () => void;
}) {
  const utils = trpc.useUtils();
  const threshold = SINGULARITY_THRESHOLDS.flatMap(d => d.metrics).find(
    m => m.id === metric.id
  )!;

  const [value, setValue] = useState(String(metric.current));
  const [source, setSource] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);

  const refresh = () => {
    void utils.metrics.current.invalidate();
    void utils.metrics.latest.invalidate();
    void utils.metrics.history.invalidate();
  };

  const setValueMutation = trpc.metrics.setValue.useMutation({
    onSuccess: () => {
      setError(null);
      refresh();
      onToggle();
    },
    onError: e => setError(e.message),
  });

  const clearMutation = trpc.metrics.clearValue.useMutation({
    onSuccess: refresh,
    onError: e => setError(e.message),
  });

  const manualOnly = getManualReason(metric.id);

  return (
    <div className="border border-cyan-500/10 bg-cyan-500/[0.02] px-2.5 py-1.5">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onToggle}
          className="flex-1 min-w-0 text-left group"
        >
          <div className="flex items-baseline gap-2 flex-wrap">
            <span className="text-[11px] text-cyan-100 group-hover:text-white transition-colors">
              {metric.name}
            </span>
            <span className="text-[11px] text-cyan-300 tabular-nums">
              {formatValue(metric.current, metric.unit)}
            </span>
            <ProvenanceBadge metric={metric} />
          </div>
          <div className="text-[9px] text-cyan-500/35 mt-0.5">
            target {formatValue(metric.threshold, metric.unit)} · checked{" "}
            {metric.verifiedAt} · confidence{" "}
            {Math.round(metric.confidence * 100)}%
          </div>
        </button>

        {(metric.manual || metric.automated) && (
          <button
            type="button"
            onClick={() => clearMutation.mutate({ metricId: metric.id })}
            disabled={clearMutation.isPending}
            title="Drop the stored value and fall back to the built-in default"
            className="text-cyan-500/40 hover:text-amber-400 transition-colors flex-shrink-0 disabled:opacity-40"
          >
            {clearMutation.isPending ? (
              <Loader2 size={12} className="animate-spin" />
            ) : (
              <RotateCcw size={12} />
            )}
          </button>
        )}
      </div>

      {editing && (
        <div className="mt-2 pt-2 border-t border-cyan-500/10 space-y-1.5">
          {manualOnly && (
            <p className="text-[9px] text-amber-400/60 leading-relaxed">
              No machine-readable source: {manualOnly}
            </p>
          )}

          <div className="flex gap-1.5 flex-wrap">
            <Field
              label={`value (${threshold.plausibleMin}–${threshold.plausibleMax} ${metric.unit})`}
              value={value}
              onChange={setValue}
              className="w-28"
              inputMode="decimal"
            />
            <Field
              label="publisher"
              value={source}
              onChange={setSource}
              className="w-36"
              placeholder="ARC Prize"
            />
            <Field
              label="source url"
              value={sourceUrl}
              onChange={setSourceUrl}
              className="flex-1 min-w-[12rem]"
              placeholder="https://"
            />
          </div>

          <Field
            label="note (optional)"
            value={note}
            onChange={setNote}
            className="w-full"
          />

          {error && (
            <p className="flex items-start gap-1.5 text-[9px] text-amber-400/80 leading-relaxed">
              <AlertTriangle size={10} className="mt-px flex-shrink-0" />
              {error}
            </p>
          )}

          <button
            type="button"
            disabled={setValueMutation.isPending}
            onClick={() => {
              const parsed = parseMetricValue(value);
              if (parsed === null) {
                setError("Enter a number for the value.");
                return;
              }
              if (source.trim().length < 2) {
                setError("Enter who published the figure.");
                return;
              }
              if (!isHttpsUrl(sourceUrl)) {
                setError("Enter the full https:// URL the figure came from.");
                return;
              }
              setError(null);
              setValueMutation.mutate({
                metricId: metric.id,
                value: parsed,
                source: source.trim(),
                sourceUrl,
                note: note || undefined,
              });
            }}
            className="flex items-center gap-1.5 px-3 py-1 text-[9px] tracking-[0.15em] uppercase border border-cyan-500/30 text-cyan-400/80 hover:border-cyan-400/60 hover:text-cyan-300 hover:bg-cyan-500/5 transition-colors disabled:opacity-40"
          >
            {setValueMutation.isPending ? (
              <Loader2 size={11} className="animate-spin" />
            ) : (
              <Check size={11} />
            )}
            Save
          </button>
        </div>
      )}
    </div>
  );
}

function isHttpsUrl(value: string): boolean {
  return URL.canParse(value) && new URL(value).protocol === "https:";
}

/**
 * Values and their units, spaced the way a reader expects: "85.2%" and "195$"
 * close up, "4 days" and "55000 units" apart.
 */
function formatValue(value: number, unit: string): string {
  const joined = unit.startsWith("%") || unit.startsWith("$");
  return joined ? `${value}${unit}` : `${value} ${unit}`;
}

function ProvenanceBadge({ metric }: { metric: BreakdownMetric }) {
  const [label, tone] = metric.automated
    ? (["live", "text-emerald-400/70 border-emerald-400/25"] as const)
    : metric.manual
      ? (["by hand", "text-cyan-400/70 border-cyan-400/25"] as const)
      : ([metric.provenance, "text-cyan-500/40 border-cyan-500/15"] as const);

  return (
    <span
      className={`px-1 text-[8px] tracking-[0.1em] uppercase border ${tone}`}
    >
      {label}
    </span>
  );
}

function Field({
  label,
  value,
  onChange,
  className = "",
  placeholder,
  inputMode,
}: {
  label: string;
  value: string;
  onChange: (next: string) => void;
  className?: string;
  placeholder?: string;
  inputMode?: "decimal";
}) {
  return (
    <label className={`block ${className}`}>
      <span className="block text-[8px] tracking-[0.12em] uppercase text-cyan-500/35 mb-0.5">
        {label}
      </span>
      <input
        value={value}
        inputMode={inputMode}
        placeholder={placeholder}
        onChange={e => onChange(e.target.value)}
        className="w-full bg-cyan-500/[0.04] border border-cyan-500/20 px-1.5 py-1 text-[10px] text-cyan-100 placeholder:text-cyan-500/25 focus:border-cyan-400/50 focus:outline-none"
      />
    </label>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Pipeline
// ─────────────────────────────────────────────────────────────────────────────

function PipelineTab() {
  const metricsRefresh = trpc.metrics.refresh.useMutation();
  const newsRefresh = trpc.news.refresh.useMutation();
  const alertScan = trpc.alerts.scan.useMutation();
  const runFull = trpc.dailyUpdate.runFull.useMutation();

  return (
    <div className="space-y-1.5">
      <p className="text-[9px] text-cyan-500/40 leading-relaxed mb-3">
        Each of these runs immediately and writes to live data. Metric ingestion
        refuses any source that has not been probed against its live endpoint,
        so it is safe to run but will report zero until sources are verified.
      </p>

      <Action
        label="Ingest metrics"
        hint="Fetch every verified source and apply what passes validation"
        mutation={metricsRefresh}
        onRun={() => metricsRefresh.mutate()}
      />
      <Action
        label="Fetch news"
        hint="Crawl all 30 feeds and store new articles"
        mutation={newsRefresh}
        onRun={() => newsRefresh.mutate()}
      />
      <Action
        label="Scan for breakthroughs"
        hint="Score unanalysed articles and raise alerts"
        mutation={alertScan}
        onRun={() => alertScan.mutate()}
      />
      <Action
        label="Run the full daily update"
        hint="News, breakthrough scan and breakthrough notifications; no report"
        mutation={runFull}
        onRun={() => runFull.mutate({ sendReport: false })}
      />
    </div>
  );
}

interface MutationLike {
  isPending: boolean;
  isSuccess: boolean;
  error: { message: string } | null;
  data?: unknown;
}

function Action({
  label,
  hint,
  mutation,
  onRun,
}: {
  label: string;
  hint: string;
  mutation: MutationLike;
  onRun: () => void;
}) {
  return (
    <div className="border border-cyan-500/10 bg-cyan-500/[0.02] px-2.5 py-2">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[11px] text-cyan-100">{label}</div>
          <div className="text-[9px] text-cyan-500/35 mt-0.5">{hint}</div>
        </div>
        <button
          type="button"
          onClick={onRun}
          disabled={mutation.isPending}
          className="flex items-center gap-1.5 px-3 py-1 text-[9px] tracking-[0.15em] uppercase border border-cyan-500/30 text-cyan-400/80 hover:border-cyan-400/60 hover:text-cyan-300 hover:bg-cyan-500/5 transition-colors disabled:opacity-40 flex-shrink-0"
        >
          {mutation.isPending && <Loader2 size={11} className="animate-spin" />}
          Run
        </button>
      </div>

      {mutation.error && (
        <p className="mt-1.5 flex items-start gap-1.5 text-[9px] text-amber-400/80 leading-relaxed">
          <AlertTriangle size={10} className="mt-px flex-shrink-0" />
          {mutation.error.message}
        </p>
      )}

      {mutation.isSuccess && !mutation.error && (
        <pre className="mt-1.5 text-[9px] text-emerald-400/60 whitespace-pre-wrap break-words">
          {JSON.stringify(mutation.data)}
        </pre>
      )}
    </div>
  );
}

export default OwnerPanel;
