import { useMemo } from "react";
import {
  buildForecast,
  calculateSRI,
  comparableReadings,
  RECONSTRUCTED_HISTORY,
  RELIABLE_HISTORY_FROM,
  SCENARIOS,
  SCENARIO_LIST,
  type ScenarioType,
  type SRIInputs,
} from "@shared/sri";

/**
 * The index over time: its computed history, the readings recorded since, and
 * where each scenario goes from here.
 *
 * The predecessor of this component plotted three hand-written forecast lines
 * that had no relationship to the model driving the countdown — it was drawn
 * from its own invented arrays. This one renders the same forecast the
 * countdown uses, so the picture and the number cannot disagree.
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
          `${model.endYear}: history rising to ${model.currentSRI}%, shown as a ` +
          `range before 2024, with a projection for each scenario.`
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

        {/* Before 2024 many metrics did not exist, so the past is a range. */}
        <path d={model.rangeArea} fill="#00f0ff" fillOpacity="0.16" />

        {/* History */}
        <path d={model.historyArea} fill="url(#sri-history-fill)" />
        <path
          d={model.historyLine}
          fill="none"
          stroke="#00f0ff"
          strokeWidth="2"
          strokeLinejoin="round"
        />

        {/* Where the computed history ends and this site's own readings begin. */}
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
          label="History, computed from published data"
          solid
        />
        <LegendSwatch color="#00f0ff" label="Before 2024: range" range />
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
            `One logistic curve per domain, fitted to ${model.points} monthly ` +
            `points since January 2024 and added up. R² is for the index.`
          }
        >
          R²={model.r2.toFixed(3)} · {model.points} PTS SINCE 2024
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
  range = false,
}: {
  color: string;
  label: string;
  solid?: boolean;
  dimmed?: boolean;
  /** Drawn as a band rather than a line. */
  range?: boolean;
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
          strokeWidth={range ? 4 : 2}
          strokeOpacity={range ? 0.3 : 1}
          strokeDasharray={solid || range ? undefined : "3 2"}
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

  // Readings recorded with the present set of metrics continue the computed
  // history. Older rows measured something else and are left out.
  const recorded = comparableReadings(inputs?.observed).filter(
    p => p.date < today
  );
  const computed = RECONSTRUCTED_HISTORY.filter(
    p => p.date < (recorded[0]?.date ?? today)
  );
  const time = (date: string) => new Date(`${date}T00:00:00Z`).getTime();

  const points = [
    ...computed.filter(p => p.date >= RELIABLE_HISTORY_FROM),
    ...recorded,
    { date: today, sri: currentSRI },
  ].map(p => ({ t: time(p.date), sri: p.sri }));

  const forecast = buildForecast(inputs?.thresholds, now);

  // Horizon: far enough to show the slowest scenario bending, capped so the
  // conservative curve cannot squash everything else into the left edge.
  const HORIZON_YEARS = 16;
  const tMin = time(RECONSTRUCTED_HISTORY[0].date);
  const tMax = now.getTime() + HORIZON_YEARS * MS_PER_YEAR;

  const xScale = (t: number) =>
    PADDING.left + ((t - tMin) / (tMax - tMin)) * PLOT_W;
  const yScale = (sri: number) =>
    PADDING.top + (1 - Math.min(100, Math.max(0, sri)) / 100) * PLOT_H;

  const historyPoints = points.map(p => `${xScale(p.t)},${yScale(p.sri)}`);
  const historyLine = `M ${historyPoints.join(" L ")}`;
  const historyArea =
    `${historyLine} L ${xScale(points[points.length - 1].t)},` +
    `${yScale(0)} L ${xScale(points[0].t)},${yScale(0)} Z`;

  const early = computed.filter(p => p.date <= RELIABLE_HISTORY_FROM);
  const edge = (p: (typeof early)[number], value: number) =>
    `${xScale(time(p.date))},${yScale(value)}`;
  const rangeArea = `M ${[
    ...early.map(p => edge(p, p.high)),
    ...[...early].reverse().map(p => edge(p, p.low)),
  ].join(" L ")} Z`;

  // The same forecast the countdown solves for its dates.
  const projections = Object.fromEntries(
    SCENARIO_LIST.map(type => {
      const { growthMultiplier } = SCENARIOS[type];
      const points: string[] = [];

      for (let step = 0; step <= 64; step++) {
        const t = now.getTime() + (step / 64) * (tMax - now.getTime());
        const days = (t - now.getTime()) / (24 * 60 * 60 * 1000);
        points.push(
          `${xScale(t)},${yScale(forecast.indexAt(days, growthMultiplier))}`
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
    rangeArea,
    projections,
    todayX: xScale(now.getTime()),
    recordedX: recorded.length === 0 ? null : xScale(time(recorded[0].date)),
    yScale,
    yearTicks,
    startYear,
    endYear,
    r2: forecast.r2,
    points: forecast.points,
  };
}
