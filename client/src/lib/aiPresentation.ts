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
    { name: "GPT-5.4", score: 85.2, bench: "SWE-bench", color: "#00F0FF" },
    {
      name: "GPT-5.6",
      score: getMetric("ai", "ARC-AGI-2").current,
      bench: "ARC-AGI-2",
      color: "#4DFFDF",
    },
    { name: "Claude S5", score: 83.5, bench: "SWE-bench", color: "#7DF9FF" },
  ];
}
