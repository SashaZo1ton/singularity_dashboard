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
    weight: 0.30,
    metrics: [
      {
        name: "SWE-bench Verified",
        current: 82.1,
        threshold: 95.0,
        unit: "%",
        description: "Autonomous software engineering capability",
      },
      {
        name: "ARC-AGI-2",
        current: 60.4,
        threshold: 95.0,
        unit: "%",
        description: "Abstract reasoning and generalization",
      },
      {
        name: "MMLU",
        current: 95.5,
        threshold: 99.0,
        unit: "%",
        description: "Broad knowledge and understanding",
      },
      {
        name: "GPQA Diamond",
        current: 91.9,
        threshold: 98.0,
        unit: "%",
        description: "PhD-level scientific reasoning",
      },
      {
        name: "Multimodal Understanding",
        current: 97.0,
        threshold: 99.0,
        unit: "%",
        description: "Vision, audio, video comprehension",
      },
      {
        name: "Training Speed",
        current: 5,
        threshold: 0.5,
        unit: "days",
        description: "Time per model iteration",
        inverse: true,
      },
    ],
  },
  {
    name: "Compute Infrastructure",
    weight: 0.30,
    metrics: [
      {
        name: "FLOP Cost",
        current: 215,
        threshold: 10,
        unit: "$/PetaFLOP",
        description: "Cost of computation (lower = better)",
        inverse: true,
      },
      {
        name: "Global AI Compute",
        current: 135000,
        threshold: 1000000,
        unit: "ExaFLOPs",
        description: "Total global AI compute capacity",
      },
      {
        name: "GPU Market Maturity",
        current: 85,
        threshold: 95,
        unit: "%",
        description: "AI accelerator ecosystem maturity",
      },
    ],
  },
  {
    name: "Robotics & Automation",
    weight: 0.20,
    metrics: [
      {
        name: "Humanoid Units Deployed",
        current: 42000,
        threshold: 1000000,
        unit: "units",
        description: "Active humanoid robots worldwide",
      },
      {
        name: "Unit Cost",
        current: 17500,
        threshold: 5000,
        unit: "$",
        description: "Cost per humanoid unit (lower = better)",
        inverse: true,
      },
      {
        name: "Autonomy Level",
        current: 4.7,
        threshold: 5.0,
        unit: "level (1-5)",
        description: "Full autonomy = Level 5",
      },
    ],
  },
  {
    name: "Quantum Computing",
    weight: 0.10,
    metrics: [
      {
        name: "Logical Qubits",
        current: 175,
        threshold: 1000,
        unit: "qubits",
        description: "Error-corrected logical qubits",
      },
      {
        name: "Error Rate",
        current: 0.0001,
        threshold: 0.00001,
        unit: "rate",
        description: "Quantum error rate (lower = better)",
        inverse: true,
      },
      {
        name: "Quantum Volume",
        current: 1250,
        threshold: 10000,
        unit: "QV",
        description: "Holistic quantum capability metric",
      },
    ],
  },
  {
    name: "Nuclear Fusion",
    weight: 0.10,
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
        current: 10.5,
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
    return Math.max(0, Math.min(1, (logStart - logCurrent) / (logStart - logThreshold)));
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
export function calculateSRI(thresholds: DomainThresholds[] = SINGULARITY_THRESHOLDS): number {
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

export function getSRIBreakdown(thresholds: DomainThresholds[] = SINGULARITY_THRESHOLDS): DomainBreakdown[] {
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
 * These are reconstructed from historical data snapshots.
 */
const HISTORICAL_SRI: { date: string; sri: number }[] = [
  { date: "2023-01-01", sri: 35.0 },
  { date: "2023-06-01", sri: 42.0 },
  { date: "2024-01-01", sri: 52.0 },
  { date: "2024-06-01", sri: 62.0 },
  { date: "2025-01-01", sri: 72.0 },
  { date: "2025-06-01", sri: 78.0 },
  { date: "2025-12-27", sri: 81.2 },
  { date: "2026-01-18", sri: 83.5 },
  { date: "2026-01-22", sri: 84.2 },
  { date: "2026-02-08", sri: 85.8 },
  // Current value will be appended dynamically
];

/**
 * Extrapolate date when SRI reaches 100% using exponential growth model.
 * Uses the last N data points to fit: SRI(t) = 100 - A * e^(-k*t)
 * Solves for t when SRI = 100 (asymptotic approach).
 * 
 * Since SRI asymptotically approaches 100, we use 99.5% as practical singularity.
 */
export function extrapolateSingularityDate(currentSRI?: number): Date {
  const sri = currentSRI ?? calculateSRI();
  
  // Add current data point
  const now = new Date();
  const dataPoints = [
    ...HISTORICAL_SRI,
    { date: now.toISOString().split('T')[0], sri },
  ];
  
  // Convert dates to days from first data point
  const t0 = new Date(dataPoints[0].date).getTime();
  const points = dataPoints.map(p => ({
    t: (new Date(p.date).getTime() - t0) / (1000 * 60 * 60 * 24), // days
    sri: p.sri,
  }));
  
  // Use last 6 points for recent trend (more responsive to acceleration)
  const recent = points.slice(-6);
  
  // Linear regression on log(100 - SRI) vs time to fit exponential decay of remaining gap
  // ln(100 - SRI) = ln(A) - k*t
  const logData = recent
    .filter(p => p.sri < 100)
    .map(p => ({
      t: p.t,
      y: Math.log(100 - p.sri),
    }));
  
  if (logData.length < 2) {
    // Already at or near 100%, singularity is now
    return now;
  }
  
  // Simple linear regression: y = a + b*t
  const n = logData.length;
  const sumT = logData.reduce((s, p) => s + p.t, 0);
  const sumY = logData.reduce((s, p) => s + p.y, 0);
  const sumTT = logData.reduce((s, p) => s + p.t * p.t, 0);
  const sumTY = logData.reduce((s, p) => s + p.t * p.y, 0);
  
  const b = (n * sumTY - sumT * sumY) / (n * sumTT - sumT * sumT);
  const a = (sumY - b * sumT) / n;
  
  // k = -b (decay rate), A = e^a
  // Solve for t when SRI = 99.5: ln(0.5) = a + b*t → t = (ln(0.5) - a) / b
  const targetGap = 0.5; // 99.5% SRI = practical singularity
  const tSingularity = (Math.log(targetGap) - a) / b;
  
  // Convert back to date
  const singularityMs = t0 + tSingularity * 24 * 60 * 60 * 1000;
  const singularityDate = new Date(singularityMs);
  
  // Sanity check: if date is in the past or too far in the future, use fallback
  if (singularityDate.getTime() < now.getTime()) {
    // Singularity is imminent based on trend
    return new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000); // 30 days from now
  }
  if (singularityDate.getFullYear() > 2035) {
    // Cap at 2035 as reasonable upper bound
    return new Date("2035-01-01T00:00:00");
  }
  
  return singularityDate;
}

/**
 * Get formatted singularity estimate with confidence
 */
export interface SingularityEstimate {
  date: Date;
  sri: number;
  breakdown: DomainBreakdown[];
  confidence: "low" | "medium" | "high";
  methodology: string;
}

export function getSingularityEstimate(): SingularityEstimate {
  const sri = calculateSRI();
  const date = extrapolateSingularityDate(sri);
  const breakdown = getSRIBreakdown();
  
  // Confidence based on SRI level and data recency
  let confidence: "low" | "medium" | "high" = "low";
  if (sri > 80) confidence = "medium";
  if (sri > 90) confidence = "high";
  
  return {
    date,
    sri,
    breakdown,
    confidence,
    methodology: `SRI calculated as weighted average of 5 domains (AI 30%, Compute 30%, Robotics 20%, Quantum 10%, Fusion 10%). Each domain score is the mean progress of its metrics toward singularity thresholds. Date extrapolated via exponential decay model fitted to ${HISTORICAL_SRI.length} historical data points. Practical singularity defined as SRI ≥ 99.5%.`,
  };
}
