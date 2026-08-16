import { useMemo } from "react";
import {
  AreaChart,
  Area,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  ResponsiveContainer,
  Legend,
} from "recharts";
import {
  SCENARIOS,
  SCENARIO_LIST,
  type ScenarioType,
  extrapolateSingularityDateForScenario,
  calculateSRI,
} from "@/lib/sriCalculator";

// Historical SRI data (2020–2026)
const HISTORICAL_POINTS = [
  { date: "2020-01", sri: 15.0 },
  { date: "2020-06", sri: 16.5 },
  { date: "2021-01", sri: 18.0 },
  { date: "2021-06", sri: 20.0 },
  { date: "2022-01", sri: 22.5 },
  { date: "2022-06", sri: 24.0 },
  { date: "2022-12", sri: 25.5 },
  { date: "2023-03", sri: 28.0 },
  { date: "2023-06", sri: 31.0 },
  { date: "2023-12", sri: 33.5 },
  { date: "2024-03", sri: 36.0 },
  { date: "2024-06", sri: 39.0 },
  { date: "2024-09", sri: 42.0 },
  { date: "2024-12", sri: 45.0 },
  { date: "2025-03", sri: 47.5 },
  { date: "2025-06", sri: 49.0 },
  { date: "2025-09", sri: 50.5 },
  { date: "2025-12", sri: 52.0 },
  { date: "2026-01", sri: 52.8 },
  { date: "2026-02", sri: 53.3 },
  // Current value appended dynamically via prop
];

/**
 * Generate forecast points from current date to singularity date for a scenario.
 * Uses logistic growth model.
 */
function generateForecast(
  scenario: ScenarioType,
  currentSRI: number
): { date: string; sri: number }[] {
  const config = SCENARIOS[scenario];
  const singularityDate = extrapolateSingularityDateForScenario(
    scenario,
    currentSRI
  );
  const now = new Date("2026-03-14");
  const points: { date: string; sri: number }[] = [];

  // Generate monthly points from now to singularity
  const current = new Date(now);
  current.setDate(1);

  // Use logistic model parameters
  const t0 = new Date("2020-01-01").getTime();
  const historicalPoints = HISTORICAL_POINTS.map(p => ({
    t: (new Date(p.date + "-01").getTime() - t0) / (1000 * 60 * 60 * 24),
    sri: p.sri,
  }));

  const firstPt = historicalPoints[0];
  const lastPt = historicalPoints[historicalPoints.length - 1];
  const logit = (s: number) =>
    Math.log(
      Math.max(0.001, Math.min(99.999, s)) /
        (100 - Math.max(0.001, Math.min(99.999, s)))
    );

  const kBase =
    (logit(lastPt.sri) - logit(firstPt.sri)) / (lastPt.t - firstPt.t);
  const k = kBase * config.growthMultiplier;
  const t_mid = lastPt.t - logit(lastPt.sri) / k;

  const maxDate = new Date(singularityDate);
  maxDate.setMonth(maxDate.getMonth() + 3);

  while (current <= maxDate) {
    const t = (current.getTime() - t0) / (1000 * 60 * 60 * 24);
    const logisticSRI = 100 / (1 + Math.exp(-k * (t - t_mid)));
    const clampedSRI = Math.min(
      config.targetSRI + 2,
      Math.max(currentSRI, logisticSRI)
    );

    const label = `${current.getFullYear()}-${String(current.getMonth() + 1).padStart(2, "0")}`;
    points.push({ date: label, sri: Math.round(clampedSRI * 10) / 10 });

    current.setMonth(current.getMonth() + 2); // every 2 months for forecast
    if (clampedSRI >= config.targetSRI) break;
  }

  return points;
}

// Format date label for X axis
function formatDateLabel(dateStr: string): string {
  const [year, month] = dateStr.split("-");
  const months = [
    "",
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];
  const m = parseInt(month);
  if (m === 1 || m === 6 || m === 12) return `${months[m]}'${year.slice(2)}`;
  return "";
}

interface SRIHistoryChartProps {
  activeScenario?: ScenarioType;
  compact?: boolean;
  currentSRI?: number;
}

export function SRIHistoryChart({
  activeScenario = "base",
  compact = false,
  currentSRI: propSRI,
}: SRIHistoryChartProps) {
  const calculatedSRI = useMemo(() => calculateSRI(), []);
  const currentSRI = propSRI ?? calculatedSRI;

  // Build combined dataset: historical + forecasts
  const chartData = useMemo(() => {
    // Append current SRI to historical data
    const historicalWithCurrent = [
      ...HISTORICAL_POINTS,
      { date: "2026-03", sri: currentSRI },
    ];

    const forecasts: Record<ScenarioType, { date: string; sri: number }[]> = {
      optimistic: generateForecast("optimistic", currentSRI),
      base: generateForecast("base", currentSRI),
      conservative: generateForecast("conservative", currentSRI),
    };

    // Collect all unique dates
    const allDates = new Set<string>();
    historicalWithCurrent.forEach(p => allDates.add(p.date));
    SCENARIO_LIST.forEach(s => forecasts[s].forEach(p => allDates.add(p.date)));

    const sortedDates = Array.from(allDates).sort();

    // Build map for historical
    const histMap: Record<string, number> = {};
    historicalWithCurrent.forEach(p => {
      histMap[p.date] = p.sri;
    });

    // Build maps for forecasts
    const forecastMaps: Record<ScenarioType, Record<string, number>> = {
      optimistic: {},
      base: {},
      conservative: {},
    };
    SCENARIO_LIST.forEach(s => {
      forecasts[s].forEach(p => {
        forecastMaps[s][p.date] = p.sri;
      });
    });

    // Merge into single array
    return sortedDates.map(date => {
      const isHistorical = date <= "2026-03";
      const row: Record<string, string | number | null> = { date };

      if (isHistorical) {
        row.historical = histMap[date] ?? null;
        row.optimistic = null;
        row.base = null;
        row.conservative = null;
      } else {
        row.historical = null;
        row.optimistic = forecastMaps.optimistic[date] ?? null;
        row.base = forecastMaps.base[date] ?? null;
        row.conservative = forecastMaps.conservative[date] ?? null;
      }

      return row;
    });
  }, [currentSRI, activeScenario]);

  const height = compact ? 100 : 130;

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (!active || !payload?.length) return null;
    const [year, month] = (label as string).split("-");
    const months = [
      "",
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "May",
      "Jun",
      "Jul",
      "Aug",
      "Sep",
      "Oct",
      "Nov",
      "Dec",
    ];
    return (
      <div className="bg-[#050A14]/95 border border-cyan-500/30 rounded px-2 py-1.5 text-[10px] font-mono">
        <div className="text-cyan-400/70 mb-1">
          {months[parseInt(month)]} {year}
        </div>
        {payload.map(
          (entry: any) =>
            entry.value !== null && (
              <div
                key={entry.dataKey}
                style={{ color: entry.color }}
                className="flex gap-2"
              >
                <span className="capitalize">{entry.dataKey}:</span>
                <span className="font-bold">{entry.value}%</span>
              </div>
            )
        )}
      </div>
    );
  };

  const xTickFormatter = (val: string) => formatDateLabel(val);

  return (
    <div className="w-full" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={chartData}
          margin={{ top: 4, right: 8, left: -28, bottom: 0 }}
        >
          <CartesianGrid
            strokeDasharray="2 4"
            stroke="rgba(34,211,238,0.06)"
            vertical={false}
          />
          <XAxis
            dataKey="date"
            tickFormatter={xTickFormatter}
            tick={{
              fill: "rgba(34,211,238,0.45)",
              fontSize: 8,
              fontFamily: "monospace",
            }}
            axisLine={{ stroke: "rgba(34,211,238,0.15)" }}
            tickLine={false}
            interval="preserveStartEnd"
          />
          <YAxis
            domain={[10, 100]}
            tick={{
              fill: "rgba(34,211,238,0.45)",
              fontSize: 8,
              fontFamily: "monospace",
            }}
            axisLine={false}
            tickLine={false}
            tickFormatter={v => `${v}%`}
            ticks={[20, 40, 60, 80, 100]}
          />
          <Tooltip content={<CustomTooltip />} />

          {/* NOW reference line */}
          <ReferenceLine
            x="2026-03"
            stroke="rgba(255,255,255,0.3)"
            strokeDasharray="3 3"
            label={{
              value: "NOW",
              position: "insideTopRight",
              fill: "rgba(255,255,255,0.5)",
              fontSize: 7,
              fontFamily: "monospace",
            }}
          />

          {/* Target SRI lines for active scenario */}
          <ReferenceLine
            y={SCENARIOS[activeScenario].targetSRI}
            stroke={SCENARIOS[activeScenario].color}
            strokeDasharray="4 4"
            strokeOpacity={0.35}
          />

          {/* Historical line */}
          <Line
            type="monotone"
            dataKey="historical"
            stroke="#22d3ee"
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 3, fill: "#22d3ee" }}
            connectNulls={false}
          />

          {/* Forecast lines */}
          <Line
            type="monotone"
            dataKey="optimistic"
            stroke={SCENARIOS.optimistic.color}
            strokeWidth={activeScenario === "optimistic" ? 1.5 : 1}
            strokeDasharray="5 3"
            strokeOpacity={activeScenario === "optimistic" ? 0.9 : 0.4}
            dot={false}
            connectNulls={false}
          />
          <Line
            type="monotone"
            dataKey="base"
            stroke={SCENARIOS.base.color}
            strokeWidth={activeScenario === "base" ? 1.5 : 1}
            strokeDasharray="5 3"
            strokeOpacity={activeScenario === "base" ? 0.9 : 0.4}
            dot={false}
            connectNulls={false}
          />
          <Line
            type="monotone"
            dataKey="conservative"
            stroke={SCENARIOS.conservative.color}
            strokeWidth={activeScenario === "conservative" ? 1.5 : 1}
            strokeDasharray="5 3"
            strokeOpacity={activeScenario === "conservative" ? 0.9 : 0.4}
            dot={false}
            connectNulls={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
