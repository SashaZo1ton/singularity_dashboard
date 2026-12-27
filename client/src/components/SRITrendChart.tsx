import { useMemo } from "react";
import {
  buildTrendSeries,
  calculateSRI,
  fitLogisticTrend,
  mergeObservedHistory,
  SCENARIOS,
  SCENARIO_LIST,
  type ScenarioType,
  type SRIInputs,
} from "@shared/sri";

/**
 * The index over time: the observed series, and where each scenario's fitted
 * curve goes from here.
 *
 * The predecessor of this component plotted three hand-written forecast lines
 * that had no relationship to the model driving the countdown — it was drawn
 * from its own invented arrays. This one renders the same logistic fit the
 * projection uses, so the picture and the number cannot disagree.
 *
 * Drawn as inline SVG rather than through a charting library: it is two paths
 * and some ticks, and the alternative pulls 167 kB into a panel that is always
 * on screen.
 */

const WIDTH = 640;
const HEIGHT = 260;
const PADDING = { top: 16, right: 16, bottom: 26, left: 32 };

const PLOT_W = WIDTH - PADDING.left - PADDING.right;
const PLOT_H = HEIGHT - PADDING.top - PADDING.bottom;

const MS_PER_YEAR = 365.25 * 24 * 60 * 60 * 1000;

interface Props {
  activeScenario: ScenarioType;
  /** Live values and recorded history, so the chart matches the countdown. */
  inputs?: SRIInputs;
  className?: string;
}

export function SRITrendChart({
  activeScenario,
  inputs,
  className = "",
}: Props) {
  const model = useMemo(() => buildModel(inputs), [inputs]);

  return (
    <div className={`w-full ${className}`}>
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="w-full h-auto"
        role="img"
        aria-label={
          `Singularity Readiness Index from ${model.startYear} to ` +
          `${model.endYear}: observed history rising to ${model.currentSRI}%, ` +
          `with logistic projections for each scenario.`
        }
      >
        <defs>
          <linearGradient id="sri-history-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#00f0ff" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#00f0ff" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Horizontal gridlines at 25% intervals */}
        {[0, 25, 50, 75, 100].map(value => {
          const y = model.yScale(value);
          return (
            <g key={value}>
              <line
                x1={PADDING.left}
                x2={WIDTH - PADDING.right}
                y1={y}
                y2={y}
                stroke="rgba(0,240,255,0.08)"
                strokeWidth="1"
              />
              <text
                x={PADDING.left - 6}
                y={y + 3}
                textAnchor="end"
                fill="rgba(0,240,255,0.35)"
                fontSize="8"
                fontFamily="Share Tech Mono, monospace"
              >
                {value}
              </text>
            </g>
          );
        })}

        {/* Year ticks */}
        {model.yearTicks.map(tick => (
          <text
            key={tick.year}
            x={tick.x}
            y={HEIGHT - PADDING.bottom + 14}
            textAnchor="middle"
            fill="rgba(0,240,255,0.3)"
            fontSize="8"
            fontFamily="Share Tech Mono, monospace"
          >
            {tick.year}
          </text>
        ))}

        {/* Projections. The active scenario is drawn last and solid so it reads
            on top; the others stay dashed and faint for comparison. */}
        {SCENARIO_LIST.filter(t => t !== activeScenario).map(type => (
          <path
            key={type}
            d={model.projections[type]}
            fill="none"
            stroke={SCENARIOS[type].color}
            strokeOpacity="0.28"
            strokeWidth="1.25"
            strokeDasharray="4 4"
          />
        ))}
        <path
          d={model.projections[activeScenario]}
          fill="none"
          stroke={SCENARIOS[activeScenario].color}
          strokeOpacity="0.85"
          strokeWidth="2"
          strokeDasharray="5 3"
        />

        {/* Observed history */}
        <path d={model.historyArea} fill="url(#sri-history-fill)" />
        <path
          d={model.historyLine}
          fill="none"
          stroke="#00f0ff"
          strokeWidth="2"
          strokeLinejoin="round"
        />

        {/* Where the reconstruction ends and recorded observations begin.
            Drawn only once this deployment has recorded something. */}
        {model.recordedX !== null && (
          <>
            <line
              x1={model.recordedX}
              x2={model.recordedX}
              y1={PADDING.top}
              y2={HEIGHT - PADDING.bottom}
              stroke="rgba(0,240,255,0.2)"
              strokeWidth="1"
              strokeDasharray="1 4"
            />
            <text
              x={model.recordedX + 4}
              y={HEIGHT - PADDING.bottom - 4}
              fill="rgba(0,240,255,0.35)"
              fontSize="7"
              fontFamily="Share Tech Mono, monospace"
            >
              RECORDED
            </text>
          </>
        )}

        {/* "Today" divider — everything right of it is extrapolation */}
        <line
          x1={model.todayX}
          x2={model.todayX}
          y1={PADDING.top}
          y2={HEIGHT - PADDING.bottom}
          stroke="rgba(255,255,255,0.25)"
          strokeWidth="1"
          strokeDasharray="2 3"
        />
        <text
          x={model.todayX + 4}
          y={PADDING.top + 9}
          fill="rgba(255,255,255,0.4)"
          fontSize="7"
          fontFamily="Share Tech Mono, monospace"
        >
          NOW
        </text>

        {/* Current value */}
        <circle
          cx={model.todayX}
          cy={model.yScale(model.currentSRI)}
          r="3.5"
          fill="#00f0ff"
        />
      </svg>

      <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 mt-1">
        <LegendSwatch
          color="#00f0ff"
          label="History (reconstructed + recorded)"
          solid
        />
        {SCENARIO_LIST.map(type => (
          <LegendSwatch
            key={type}
            color={SCENARIOS[type].color}
            label={SCENARIOS[type].label}
            dimmed={type !== activeScenario}
          />
        ))}
        <span
          className="text-[6px] text-cyan-500/30 tracking-[0.1em]"
          style={{ fontFamily: "Share Tech Mono, monospace" }}
          title={
            `Logistic fit over ${model.points} points, ` +
            `${model.recordedCount} of them monthly readings recorded by this ` +
            `deployment, one today's value and the rest reconstructed.`
          }
        >
          R²={model.r2.toFixed(3)} · {model.recordedCount}/{model.points} REC
        </span>
      </div>
    </div>
  );
}

function LegendSwatch({
  color,
  label,
  solid = false,
  dimmed = false,
}: {
  color: string;
  label: string;
  solid?: boolean;
  dimmed?: boolean;
}) {
  return (
    <span
      className={`flex items-center gap-1 text-[6px] sm:text-[7px] tracking-[0.12em] uppercase ${
        dimmed ? "opacity-40" : ""
      }`}
      style={{ fontFamily: "Share Tech Mono, monospace", color }}
    >
      <svg width="12" height="4" aria-hidden="true">
        <line
          x1="0"
          y1="2"
          x2="12"
          y2="2"
          stroke={color}
          strokeWidth="2"
          strokeDasharray={solid ? undefined : "3 2"}
        />
      </svg>
      {label}
    </span>
  );
}

/** Everything geometric, computed once per input change. */
function buildModel(inputs?: SRIInputs) {
  const now = new Date();
  const today = now.toISOString().slice(0, 10);
  const currentSRI = calculateSRI(inputs?.thresholds);

  // Recorded snapshots supersede the reconstruction where the two overlap, so
  // the drawn line becomes real data as the deployment accumulates history.
  const series = [
    ...mergeObservedHistory(inputs?.observed).filter(p => p.date < today),
    { date: today, sri: currentSRI },
  ];

  const points = series.map(p => ({
    t: new Date(`${p.date}T00:00:00Z`).getTime(),
    sri: p.sri,
  }));

  // Where the reconstruction ends and this deployment's own record begins.
  const firstRecorded = inputs?.observed?.length
    ? Math.min(
        ...inputs.observed.map(p => new Date(`${p.date}T00:00:00Z`).getTime())
      )
    : null;

  // The line draws every recorded day; the fit uses one reading a month.
  const trend = buildTrendSeries(inputs?.observed ?? [], currentSRI, now);
  const fit = fitLogisticTrend(trend.series);

  // Horizon: far enough to show the slowest scenario bending, capped so the
  // conservative curve cannot squash everything else into the left edge.
  const HORIZON_YEARS = 16;
  const tMin = points[0].t;
  const tMax = now.getTime() + HORIZON_YEARS * MS_PER_YEAR;

  const xScale = (t: number) =>
    PADDING.left + ((t - tMin) / (tMax - tMin)) * PLOT_W;
  const yScale = (sri: number) =>
    PADDING.top + (1 - Math.min(100, Math.max(0, sri)) / 100) * PLOT_H;

  const historyPoints = points.map(p => `${xScale(p.t)},${yScale(p.sri)}`);
  const historyLine = `M ${historyPoints.join(" L ")}`;
  const historyArea =
    `${historyLine} L ${xScale(points[points.length - 1].t)},` +
    `${yScale(0)} L ${xScale(tMin)},${yScale(0)} Z`;

  // Project each scenario forward from today using the same anchoring the
  // countdown uses: scale k by the multiplier, re-anchor through today's SRI.
  const projections = Object.fromEntries(
    SCENARIO_LIST.map(type => {
      const k = fit.k * SCENARIOS[type].growthMultiplier;
      const points: string[] = [];

      for (let step = 0; step <= 64; step++) {
        const t = now.getTime() + (step / 64) * (tMax - now.getTime());
        const days = (t - now.getTime()) / (24 * 60 * 60 * 1000);
        points.push(
          `${xScale(t)},${yScale(logisticFrom(currentSRI, k, days))}`
        );
      }

      return [type, `M ${points.join(" L ")}`];
    })
  ) as Record<ScenarioType, string>;

  const startYear = new Date(tMin).getUTCFullYear();
  const endYear = new Date(tMax).getUTCFullYear();
  const yearTicks: { year: number; x: number }[] = [];
  const tickStep = Math.ceil((endYear - startYear) / 7);
  for (let year = startYear; year <= endYear; year += tickStep) {
    yearTicks.push({ year, x: xScale(Date.UTC(year, 0, 1)) });
  }

  return {
    currentSRI,
    historyLine,
    historyArea,
    projections,
    todayX: xScale(now.getTime()),
    recordedX: firstRecorded === null ? null : xScale(firstRecorded),
    recordedCount: trend.recorded,
    yScale,
    yearTicks,
    startYear,
    endYear,
    r2: fit.r2,
    points: fit.points,
  };
}

/**
 * Logistic value `days` after a point where the curve passes through `sri`.
 * Derived from the same equation as the projection, so the drawn curve and the
 * computed date are the same object seen two ways.
 */
function logisticFrom(sri: number, k: number, days: number): number {
  const clamped = Math.min(99.9, Math.max(0.1, sri));
  const logitNow = Math.log(clamped / (100 - clamped));
  return 100 / (1 + Math.exp(-(logitNow + k * days)));
}
