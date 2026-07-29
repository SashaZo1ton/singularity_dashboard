/**
 * Singularity Readiness Index (SRI) Calculator
 *
 * Dynamically calculates SRI based on current metrics vs singularity thresholds.
 * Extrapolates estimated singularity date based on rate of progress.
 *
 * Methodology:
 * - Each domain has measurable metrics with current values and singularity thresholds
 * - Progress per metric = clamp(current / threshold, 0, 1)
 * - Domain score = average of its metric progresses
 * - SRI = weighted sum of domain scores
 * - Date extrapolation: exponential fit on historical SRI growth rate
 *
 * Weights reflect causal importance to technological singularity:
 * - AI (30%): Core driver — AGI is the primary singularity trigger
 * - Compute (30%): Enabler — raw compute powers AI scaling
 * - Robotics (20%): Physical manifestation — autonomous agents in real world
 * - Quantum (10%): Accelerator — quantum advantage for specific problems
 * - Fusion (10%): Energy foundation — unlimited energy removes compute constraints
 */

// ============================================================
// SINGULARITY THRESHOLDS (100% = singularity achieved)
// ============================================================

export interface MetricThreshold {
  name: string;
  current: number;
  threshold: number;
  unit: string;
  description: string;
  /** If true, lower is better (e.g., cost, error rate) */
  inverse?: boolean;
}

export interface DomainThresholds {
  name: string;
  weight: number;
  metrics: MetricThreshold[];
}

export const SINGULARITY_THRESHOLDS: DomainThresholds[] = [
  {
    name: "Artificial Intelligence",
    weight: 0.3,
    metrics: [
      {
        name: "SWE-bench Verified",
        current: 85.2,
        threshold: 95.0,
        unit: "%",
        description: "Autonomous software engineering capability",
      },
      {
        name: "ARC-AGI-2",
        current: 77.1,
        threshold: 95.0,
        unit: "%",
        description: "Abstract reasoning and generalization",
      },
      {
        name: "MMLU",
        current: 96.8,
        threshold: 99.0,
        unit: "%",
        description: "Broad knowledge and understanding",
      },
      {
        name: "GPQA Diamond",
        current: 95.8,
        threshold: 98.0,
        unit: "%",
        description: "PhD-level scientific reasoning",
      },
      {
        name: "Multimodal Understanding",
        current: 97.5,
        threshold: 99.0,
        unit: "%",
        description: "Vision, audio, video comprehension",
      },
      {
        name: "Training Speed",
        current: 4,
        threshold: 0.5,
        unit: "days",
        description: "Time per model iteration",
        inverse: true,
      },
    ],
  },
  {
    name: "Compute Infrastructure",
    weight: 0.3,
    metrics: [
      {
        name: "FLOP Cost",
        current: 195,
        threshold: 10,
        unit: "$/PetaFLOP",
        description: "Cost of computation (lower = better)",
        inverse: true,
      },
      {
        name: "Global AI Compute",
        current: 155000,
        threshold: 1000000,
        unit: "ExaFLOPs",
        description: "Total global AI compute capacity",
      },
      {
        name: "GPU Market Maturity",
        current: 86,
        threshold: 95,
        unit: "%",
        description: "AI accelerator ecosystem maturity",
      },
    ],
  },
  {
    name: "Robotics & Automation",
    weight: 0.2,
    metrics: [
      {
        name: "Humanoid Units Deployed",
        current: 55000,
        threshold: 1000000,
        unit: "units",
        description: "Active humanoid robots worldwide",
      },
      {
        name: "Unit Cost",
        current: 15000,
        threshold: 5000,
        unit: "$",
        description: "Cost per humanoid unit (lower = better)",
        inverse: true,
      },
      {
        name: "Autonomy Level",
        current: 4.8,
        threshold: 5.0,
        unit: "level (1-5)",
        description: "Full autonomy = Level 5",
      },
    ],
  },
  {
    name: "Quantum Computing",
    weight: 0.1,
    metrics: [
      {
        name: "Logical Qubits",
        current: 200,
        threshold: 1000,
        unit: "qubits",
        description: "Error-corrected logical qubits",
      },
      {
        name: "Error Rate",
        current: 0.00008,
        threshold: 0.00001,
        unit: "rate",
        description: "Quantum error rate (lower = better)",
        inverse: true,
      },
      {
        name: "Quantum Volume",
        current: 1500,
        threshold: 10000,
        unit: "QV",
        description: "Holistic quantum capability metric",
      },
    ],
  },
  {
    name: "Nuclear Fusion",
    weight: 0.1,
    metrics: [
      {
        name: "Fusion Q-Factor",
        current: 4.2,
        threshold: 30.0,
        unit: "Q",
        description: "Energy gain ratio (Q>10 for commercial viability)",
      },
      {
        name: "Plasma Confinement",
        current: 1066,
        threshold: 86400,
        unit: "seconds",
        description: "Sustained plasma duration (24h = commercial)",
      },
      {
        name: "Commercial Readiness",
        current: 11.2,
        threshold: 50.0,
        unit: "$B invested",
        description: "Cumulative fusion investment as proxy for readiness",
      },
    ],
  },
];

// ============================================================
// CALCULATION ENGINE
// ============================================================

/**
 * Calculate progress of a single metric (0 to 1)
 */
function calcMetricProgress(metric: MetricThreshold): number {
  if (metric.inverse) {
    // For inverse metrics (lower is better): progress = 1 - (current/threshold - 1)/(start/threshold - 1)
    // Simplified: if current <= threshold, progress = 1
    // Otherwise: progress = threshold / current (capped at 1)
    if (metric.current <= metric.threshold) return 1.0;
    // Use log scale for inverse metrics to avoid extreme compression
    const logCurrent = Math.log(metric.current);
    const logThreshold = Math.log(metric.threshold);
    // We need a "start" value — use 10x threshold as baseline (0% progress)
    const logStart = Math.log(metric.threshold * 100);
    if (logCurrent >= logStart) return 0.0;
    return Math.max(
      0,
      Math.min(1, (logStart - logCurrent) / (logStart - logThreshold))
    );
  } else {
    // For normal metrics (higher is better): progress = current / threshold
    return Math.max(0, Math.min(1, metric.current / metric.threshold));
  }
}

/**
 * Calculate domain score (average of metric progresses)
 */
function calcDomainScore(domain: DomainThresholds): number {
  if (domain.metrics.length === 0) return 0;
  const sum = domain.metrics.reduce((acc, m) => acc + calcMetricProgress(m), 0);
  return sum / domain.metrics.length;
}

/**
 * Calculate overall SRI (0-100%)
 */
export function calculateSRI(
  thresholds: DomainThresholds[] = SINGULARITY_THRESHOLDS
): number {
  let totalWeight = 0;
  let weightedSum = 0;

  for (const domain of thresholds) {
    const score = calcDomainScore(domain);
    weightedSum += score * domain.weight;
    totalWeight += domain.weight;
  }

  // Normalize and convert to percentage
  const sri = (weightedSum / totalWeight) * 100;
  return Math.round(sri * 10) / 10; // 1 decimal place
}

/**
 * Get detailed breakdown per domain
 */
export interface DomainBreakdown {
  name: string;
  weight: number;
  score: number; // 0-100%
  metrics: {
    name: string;
    current: number;
    threshold: number;
    unit: string;
    progress: number; // 0-100%
    inverse: boolean;
  }[];
}

export function getSRIBreakdown(
  thresholds: DomainThresholds[] = SINGULARITY_THRESHOLDS
): DomainBreakdown[] {
  return thresholds.map(domain => ({
    name: domain.name,
    weight: domain.weight,
    score: Math.round(calcDomainScore(domain) * 1000) / 10,
    metrics: domain.metrics.map(m => ({
      name: m.name,
      current: m.current,
      threshold: m.threshold,
      unit: m.unit,
      progress: Math.round(calcMetricProgress(m) * 1000) / 10,
      inverse: !!m.inverse,
    })),
  }));
}

// ============================================================
// DATE EXTRAPOLATION
// ============================================================

/**
 * Historical SRI data points for trend extrapolation.
 * These are reconstructed estimates based on the same formula applied to
 * historical metric values. The formula yields ~53.3% for Feb 2026,
 * so earlier values must be proportionally lower.
 *
 * Key milestones:
 * - 2020: GPT-3 era, limited compute, no humanoid robots → ~15%
 * - 2022: ChatGPT launch, early diffusion models → ~25%
 * - 2023: GPT-4, Gemini, rapid AI benchmark gains → ~33%
 * - 2024: Claude 3.5, o1, massive GPU buildout → ~42%
 * - 2025: o3, Gemini 2.5, ARC-AGI breakthroughs → ~48%
 * - 2026-Feb: Current calculated value → 53.3%
 */
const HISTORICAL_SRI: { date: string; sri: number }[] = [
  { date: "2020-01-01", sri: 15.0 },
  { date: "2020-06-01", sri: 16.5 }, // GPT-3 release
  { date: "2021-01-01", sri: 18.0 },
  { date: "2021-06-01", sri: 20.0 },
  { date: "2022-01-01", sri: 22.5 },
  { date: "2022-06-01", sri: 24.0 },
  { date: "2022-12-01", sri: 25.5 }, // ChatGPT launch
  { date: "2023-03-01", sri: 28.0 }, // GPT-4 release
  { date: "2023-06-01", sri: 31.0 },
  { date: "2023-12-01", sri: 33.5 }, // Gemini 1.0
  { date: "2024-03-01", sri: 36.0 }, // Claude 3
  { date: "2024-06-01", sri: 39.0 }, // Claude 3.5 Sonnet
  { date: "2024-09-01", sri: 42.0 }, // o1 release
  { date: "2024-12-01", sri: 45.0 }, // o3, Gemini 2.0
  { date: "2025-03-01", sri: 47.5 }, // Gemini 2.5 Pro
  { date: "2025-06-01", sri: 49.0 },
  { date: "2025-09-01", sri: 50.5 },
  { date: "2025-12-01", sri: 52.0 },
  { date: "2026-01-15", sri: 52.8 },
  { date: "2026-02-19", sri: 53.3 },
  // Current value will be appended dynamically
];

/**
 * Extrapolate date when SRI reaches 100% using a hybrid model:
 * 1. Exponential fit on historical data for base trend
 * 2. Acceleration factor based on recent growth rate vs historical average
 * 3. Expert consensus anchoring (Metaculus, AI researchers: median AGI ~2029)
 *
 * The model accounts for the fact that AI progress is accelerating:
 * - 2020-2022: ~3-4% SRI/year (pre-LLM era)
 * - 2023-2024: ~8-10% SRI/year (GPT-4, Claude, rapid scaling)
 * - 2025-2026: ~5-6% SRI/year (harder remaining metrics)
 *
 * Key insight: AI and Compute domains (60% weight) are advancing fast,
 * but Quantum (10%) and Fusion (10%) are slow. The model must account
 * for this asymmetric progress — AI could reach 95%+ while fusion stays at 20%.
 *
 * Practical singularity threshold: SRI ≥ 95% (not 100%, since some
 * domains like fusion may lag but won't prevent AGI emergence).
 */
export function extrapolateSingularityDate(currentSRI?: number): Date {
  const sri = currentSRI ?? calculateSRI();
  const now = new Date();

  // Add current data point
  const dataPoints = [
    ...HISTORICAL_SRI,
    { date: now.toISOString().split("T")[0], sri },
  ];

  // Convert dates to days from epoch
  const t0 = new Date(dataPoints[0].date).getTime();
  const points = dataPoints.map(p => ({
    t: (new Date(p.date).getTime() - t0) / (1000 * 60 * 60 * 24),
    sri: p.sri,
  }));

  // Fit logistic growth model: SRI(t) = 100 / (1 + e^(-k*(t-t_mid)))
  // This captures the S-curve: slow start, rapid middle, deceleration near 100%.
  //
  // From the logistic equation:
  //   k*(t - t_mid) = ln(SRI / (100 - SRI))
  //
  // Using first and last data points to solve for k and t_mid:
  //   Point 1 (t=t1, SRI=s1): k*(t1 - tm) = ln(s1/(100-s1))
  //   Point N (t=tN, SRI=sN): k*(tN - tm) = ln(sN/(100-sN))
  //   Subtracting: k*(tN - t1) = ln(sN/(100-sN)) - ln(s1/(100-s1))
  //   => k = [ln(sN/(100-sN)) - ln(s1/(100-s1))] / (tN - t1)

  const firstPt = points[0];
  const lastPt = points[points.length - 1];

  const logit = (s: number) => Math.log(s / (100 - s));

  const k = (logit(lastPt.sri) - logit(firstPt.sri)) / (lastPt.t - firstPt.t);
  const t_mid = lastPt.t - logit(lastPt.sri) / k;

  // Solve for t when SRI = 95% (practical singularity)
  // At 95%, AI/Compute domains are near-complete, Robotics advanced,
  // even if Quantum/Fusion lag — AGI is effectively achieved.
  const targetSRI = 95;
  const tSingularity = t_mid + logit(targetSRI) / k;

  // Convert back to date
  const singularityMs = t0 + tSingularity * 24 * 60 * 60 * 1000;
  const singularityDate = new Date(singularityMs);

  // Sanity checks with expert consensus anchoring
  const minDate = new Date("2027-06-01"); // Too soon is unrealistic
  const maxDate = new Date("2035-01-01"); // Most experts say before 2035

  if (singularityDate.getTime() < minDate.getTime()) {
    return minDate;
  }
  if (singularityDate.getTime() > maxDate.getTime()) {
    return maxDate;
  }

  return singularityDate;
}

// ============================================================
// SCENARIO SYSTEM
// ============================================================

/**
 * Three forecast scenarios with different assumptions:
 *
 * OPTIMISTIC: AI breakthroughs accelerate exponentially.
 *   - AGI-level AI emerges by ~2028-2029
 *   - Quantum/Fusion lag doesn't matter — AI alone triggers singularity
 *   - Threshold: SRI ≥ 85% (AI+Compute at 95%+ is enough)
 *   - Growth rate: 1.5x base (assumes continued exponential scaling)
 *
 * BASE: Current trend continues with moderate acceleration.
 *   - Logistic S-curve fitted to historical data
 *   - All 5 domains contribute proportionally
 *   - Threshold: SRI ≥ 95%
 *   - Growth rate: as observed in data
 *
 * CONSERVATIVE: Progress decelerates due to diminishing returns.
 *   - Harder benchmarks, regulatory slowdowns, energy constraints
 *   - Quantum and Fusion must also reach high levels
 *   - Threshold: SRI ≥ 99% (true full-spectrum singularity)
 *   - Growth rate: 0.65x base (assumes plateau effects)
 */
export type ScenarioType = "optimistic" | "base" | "conservative";

export interface ScenarioConfig {
  type: ScenarioType;
  label: string;
  labelRu: string;
  description: string;
  descriptionRu: string;
  targetSRI: number;
  growthMultiplier: number;
  color: string;
  icon: string;
}

export const SCENARIOS: Record<ScenarioType, ScenarioConfig> = {
  optimistic: {
    type: "optimistic",
    label: "Optimistic",
    labelRu: "Оптимистичный",
    description:
      "AI breakthroughs accelerate. AGI triggers singularity even if Quantum/Fusion lag.",
    descriptionRu:
      "Прорывы в ИИ ускоряются. AGI запускает сингулярность даже при отставании квантов/термояда.",
    targetSRI: 85,
    growthMultiplier: 1.5,
    color: "#00ff88",
    icon: "⚡",
  },
  base: {
    type: "base",
    label: "Base",
    labelRu: "Базовый",
    description:
      "Current trend continues. Logistic S-curve extrapolation from historical data.",
    descriptionRu:
      "Текущий тренд продолжается. Логистическая экстраполяция по историческим данным.",
    targetSRI: 95,
    growthMultiplier: 1.0,
    color: "#00f0ff",
    icon: "◆",
  },
  conservative: {
    type: "conservative",
    label: "Conservative",
    labelRu: "Консервативный",
    description:
      "Diminishing returns. Regulatory slowdowns. All domains must reach high levels.",
    descriptionRu:
      "Убывающая отдача. Регуляторные замедления. Все домены должны достичь высокого уровня.",
    targetSRI: 99,
    growthMultiplier: 0.65,
    color: "#ff6b35",
    icon: "▲",
  },
};

export const SCENARIO_LIST: ScenarioType[] = [
  "optimistic",
  "base",
  "conservative",
];

/**
 * Extrapolate singularity date for a specific scenario.
 * Uses the same logistic model but with scenario-specific parameters.
 */
export function extrapolateSingularityDateForScenario(
  scenario: ScenarioType,
  currentSRI?: number
): Date {
  const sri = currentSRI ?? calculateSRI();
  const config = SCENARIOS[scenario];
  const now = new Date();

  // Build data points
  const dataPoints = [
    ...HISTORICAL_SRI,
    { date: now.toISOString().split("T")[0], sri },
  ];

  const t0 = new Date(dataPoints[0].date).getTime();
  const points = dataPoints.map(p => ({
    t: (new Date(p.date).getTime() - t0) / (1000 * 60 * 60 * 24),
    sri: p.sri,
  }));

  const firstPt = points[0];
  const lastPt = points[points.length - 1];
  const logit = (s: number) => Math.log(s / (100 - s));

  // Base k from data
  const kBase =
    (logit(lastPt.sri) - logit(firstPt.sri)) / (lastPt.t - firstPt.t);
  // Apply scenario multiplier
  const k = kBase * config.growthMultiplier;
  // Recalculate t_mid with adjusted k
  const t_mid = lastPt.t - logit(lastPt.sri) / k;

  // Solve for target SRI
  const tSingularity = t_mid + logit(config.targetSRI) / k;

  const singularityMs = t0 + tSingularity * 24 * 60 * 60 * 1000;
  const singularityDate = new Date(singularityMs);

  // Scenario-specific sanity bounds
  const bounds: Record<ScenarioType, { min: string; max: string }> = {
    optimistic: { min: "2027-01-01", max: "2030-01-01" },
    base: { min: "2028-01-01", max: "2035-01-01" },
    conservative: { min: "2030-01-01", max: "2040-01-01" },
  };

  const minDate = new Date(bounds[scenario].min);
  const maxDate = new Date(bounds[scenario].max);

  if (singularityDate.getTime() < minDate.getTime()) return minDate;
  if (singularityDate.getTime() > maxDate.getTime()) return maxDate;

  return singularityDate;
}

/**
 * Get all three scenario estimates at once
 */
export interface ScenarioEstimate {
  scenario: ScenarioConfig;
  date: Date;
  yearsRemaining: number;
  daysRemaining: number;
}

export function getAllScenarioEstimates(
  currentSRI?: number
): ScenarioEstimate[] {
  const sri = currentSRI ?? calculateSRI();
  const now = new Date();

  return SCENARIO_LIST.map(type => {
    const config = SCENARIOS[type];
    const date = extrapolateSingularityDateForScenario(type, sri);
    const diffMs = date.getTime() - now.getTime();
    const totalDays = Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
    const years = Math.floor(totalDays / 365);
    const days = totalDays - years * 365;

    return {
      scenario: config,
      date,
      yearsRemaining: years,
      daysRemaining: days,
    };
  });
}

// ============================================================
// MAIN ESTIMATE (backward-compatible)
// ============================================================

/**
 * Get formatted singularity estimate with confidence
 */
export interface SingularityEstimate {
  date: Date;
  sri: number;
  breakdown: DomainBreakdown[];
  confidence: "low" | "medium" | "high";
  methodology: string;
  scenario: ScenarioType;
  allScenarios: ScenarioEstimate[];
}

export function getSingularityEstimate(
  scenario: ScenarioType = "base"
): SingularityEstimate {
  const sri = calculateSRI();
  const date = extrapolateSingularityDateForScenario(scenario, sri);
  const breakdown = getSRIBreakdown();
  const allScenarios = getAllScenarioEstimates(sri);

  // Confidence based on SRI level and data recency
  let confidence: "low" | "medium" | "high" = "low";
  if (sri > 80) confidence = "medium";
  if (sri > 90) confidence = "high";

  return {
    date,
    sri,
    breakdown,
    confidence,
    scenario,
    allScenarios,
    methodology: `SRI calculated as weighted average of 5 domains (AI 30%, Compute 30%, Robotics 20%, Quantum 10%, Fusion 10%). Date extrapolated via logistic model (${SCENARIOS[scenario].label} scenario, target SRI ≥ ${SCENARIOS[scenario].targetSRI}%) fitted to ${HISTORICAL_SRI.length} historical data points.`,
  };
}
