import { getMetric } from "@shared/sri";

export interface FrontierModelDisplay {
  name: string;
  score: number;
  bench: string;
  color: string;
}

/**
 * HUD display values that must remain synchronized with index-backed metrics.
 * Model labels are context only; benchmark scores are read from shared/sri.
 */
export function getFrontierModels(): FrontierModelDisplay[] {
  return [
    {
      name: "Claude O5",
      score: getMetric("ai", "SWE-bench Verified").current,
      bench: "SWE-bench",
      color: "#00F0FF",
    },
    {
      name: "GPT-6.2",
      score: getMetric("ai", "ARC-AGI-2").current,
      bench: "ARC-AGI-2",
      color: "#4DFFDF",
    },
    {
      name: "GPT-6.2",
      score: getMetric("ai", "GPQA Diamond").current,
      bench: "GPQA",
      color: "#7DF9FF",
    },
  ];
}
