import { getMetric } from "@shared/sri";

/**
 * Presentation data for the HUD panels.
 *
 * Anything that also feeds the Singularity Readiness Index is read from
 * `@shared/sri` rather than re-typed here — that duplication is what let the
 * dashboard, the index and the JARVIS prompt drift into quoting three different
 * numbers for the same metric. What stays local is genuinely presentational:
 * narrative copy, per-year history for the charts and vendor lists.
 *
 * Rule of thumb: if a number drives the index, it belongs in `@shared/sri`; if
 * it only draws a chart, it belongs here.
 */
export const SINGULARITY_DATA = {
  ai: {
    // Index-backing metrics — single source of truth.
    mmlu: getMetric("ai", "MMLU").current,
    gpqa: getMetric("ai", "GPQA Diamond").current,
    coding: getMetric("ai", "SWE-bench Verified").current,
    multimodal: getMetric("ai", "Multimodal Understanding").current,
    trainingSpeed: getMetric("ai", "Training Speed").current,
    // Display-only benchmarks that carry no weight in the index.
    reasoning: 100.0, // AIME 2025: 100% maintained
    creativity: 93.5,
    context: 99.0, // 2M tokens (Gemini 3.1 Pro), 1M (Claude Opus 4.6)
    math: 100.0, // MATH-500: GPT-5.4 95.1%, perfect AIME maintained
    sotaModel: "GPT-6.3 Astra / Claude Opus 5.6 / Gemini 4",
    radarData: [
      { subject: "Reasoning", A: 150, fullMark: 150 },
      { subject: "Coding", A: 150, fullMark: 150 },
      { subject: "Creativity", A: 143, fullMark: 150 },
      { subject: "Context", A: 149, fullMark: 150 },
      { subject: "Math", A: 150, fullMark: 150 },
      { subject: "Language", A: 149, fullMark: 150 },
    ],
  },
  compute: {
    flopCost: getMetric("compute", "FLOP Cost").current,
    globalCompute: getMetric("compute", "Global AI Compute").current,
    // Display only: NVIDIA's share of the accelerator market, which is a
    // narrower quantity than the index's "GPU Market Maturity" metric.
    nvidiaShare: 84,
    topClusters: [
      { name: "xAI Colossus", size: 200000, type: "H100/H200", heat: 98 },
      { name: "Meta Llama", size: 80000, type: "H100/H200", heat: 95 },
      { name: "Google TPU v6", size: 130000, type: "TPU v6", heat: 93 },
      { name: "Microsoft Eagle", size: 110000, type: "H100/GB200", heat: 89 },
      { name: "OpenAI Stargate", size: 100000, type: "GB200", heat: 87 },
      { name: "Oracle AI Cloud", size: 90000, type: "GB200/H200", heat: 84 },
    ],
    // Epoch AI, cumulative chip sales at year end (2026: end of Q2), in ExaFLOP/s.
    growthCurve: [
      { year: "2022", power: 600 },
      { year: "2023", power: 3200 },
      { year: "2024", power: 13200 },
      { year: "2025", power: 40200 },
      {
        year: "2026",
        power: getMetric("compute", "Global AI Compute").current,
      },
    ],
  },
  robotics: {
    humanoidsProduced: getMetric("robotics", "Humanoid Units Deployed").current,
    costPerUnit: getMetric("robotics", "Unit Cost").current,
    autonomyLevel: getMetric("robotics", "Autonomy Level").current,
    keyPlayers: [
      "Boston Dynamics",
      "Tesla",
      "Figure",
      "1X",
      "UBTECH",
      "AGIBOT",
      "Unitree",
      "Agility",
      "Zoomlion",
    ],
  },
  nuclear: {
    fusionQ: getMetric("fusion", "Fusion Q-Factor").current,
    plasmaTime: getMetric("fusion", "Plasma Confinement").current,
    fusionInvestment: getMetric("fusion", "Commercial Readiness").current,
    // Display-only context, not part of the index.
    smrProjects: 95, // Active designs (ITER module 5 installed Mar 7 2026)
    reactorsOnline: 443, // Global fission reactors online
  },
  quantum: {
    qubits: getMetric("quantum", "Logical Qubits").current,
    errorRate: getMetric("quantum", "Error Rate").current,
    volume: getMetric("quantum", "Quantum Volume").current,
    physicalQubits: 1121, // Display only — IBM Condor record
    leaders: [
      "Google",
      "IBM",
      "D-Wave",
      "Microsoft",
      "QuEra",
      "IonQ",
      "Quantinuum",
    ],
  },
  details: {
    ai: {
      title: "Artificial Intelligence Evolution",
      description:
        "December 2026: GPT-6.2 Astra and GPT-6.3 Astra share the top ARC-AGI-2 score at 95.8% (ARC Prize). Epoch AI measures GPT-6.2 Astra at 96.8% on GPQA Diamond. The highest published SWE-bench Verified score is 96.0%, reported by Anthropic for Claude Opus 5.",
      history: [
        { year: "2020", event: "GPT-3 Release", metric: "175B Params" },
        { year: "2022", event: "ChatGPT Launch", metric: "RLHF Integration" },
        { year: "2023", event: "GPT-4 / Gemini", metric: "Multimodal SOTA" },
        { year: "2024", event: "Reasoning Models", metric: "o1 / Claude 3.5" },
        {
          year: "2025",
          event: "GPT-5.2 / Gemini 3 / Claude Opus 4.5",
          metric: "All exceed 75% SWE-bench",
        },
        {
          year: "2026",
          event: "GPT-6 Astra / Claude Opus 5 / Gemini 4",
          metric: "ARC-AGI-2 95.8%",
        },
      ],
      metrics: [
        {
          label: "Coding Leader",
          value: "Claude Opus 5 (96.0% SWE-bench, self-reported)",
        },
        { label: "ARC-AGI-2 Leader", value: "GPT-6.2 / GPT-6.3 Astra (95.8%)" },
        { label: "GPQA Diamond", value: "GPT-6.2 Astra (96.8%)" },
      ],
      chartData: {
        labels: ["2020", "2021", "2022", "2023", "2024", "2025", "2026"],
        datasets: [
          {
            label: "GPQA Benchmark Score (%)",
            data: [28.5, 35.2, 48.6, 65.4, 79.6, 93.2, 96.8],
            borderColor: "#22d3ee",
            backgroundColor: "rgba(34, 211, 238, 0.1)",
          },
        ],
      },
    },
    compute: {
      title: "Global Compute Infrastructure",
      description:
        "March 14, 2026: NVIDIA Q4 FY2026 actual: $68.13B revenue (+73.2% YoY), Data Center $62.3B (+75% YoY). Full year DC revenue $194B+. NVIDIA GTC 2026 March 16-19. Oracle AI infrastructure buildout gaining traction. AMD Yotta-Scale roadmap advancing.",
      history: [
        { year: "2020", event: "A100 Launch", metric: "312 TFLOPS" },
        { year: "2022", event: "H100 Release", metric: "4 PFLOPS" },
        { year: "2024", event: "Blackwell B200", metric: "20 PFLOPS" },
        { year: "2025", event: "GB200 NVL72", metric: "1.4 ExaFLOPS/rack" },
        {
          year: "2026",
          event: "31.6M H100-equivalents sold (Q2)",
          metric: "NVIDIA Q4: $68.13B actual",
        },
      ],
      metrics: [
        { label: "NVIDIA Q4 Revenue", value: "$68.13B actual (+73.2% YoY)" },
        { label: "Data Center Revenue", value: "$62.3B (+75% YoY)" },
        { label: "NVIDIA GPU Market Share", value: "84%" },
      ],
      chartData: {
        labels: ["2022", "2023", "2024", "2025", "2026 Q2"],
        datasets: [
          {
            label: "Global AI Compute (ExaFLOP/s, FP8)",
            data: [600, 3200, 13200, 40200, 62600],
            borderColor: "#22d3ee",
            backgroundColor: "rgba(34, 211, 238, 0.5)",
          },
        ],
      },
    },
    robotics: {
      title: "Autonomous Robotics Deployment",
      description:
        "March 14, 2026: BofA forecasts 3 billion humanoid robots by 2060 — more than cars. UPS in active talks with Figure AI for logistics deployment. Tesla Optimus production starts Summer 2026. Unitree G1 at $13,500. China dominates Lunar New Year gala with humanoid performances.",
      history: [
        { year: "2021", event: "Tesla Bot Announce", metric: "Concept" },
        { year: "2023", event: "Figure 01 Walk", metric: "Dynamic Gait" },
        { year: "2024", event: "Factory Pilots", metric: "BMW/Mercedes" },
        { year: "2025", event: "Mass Production", metric: "AGIBOT 5000+" },
        {
          year: "2026",
          event: "UPS + Figure AI + Optimus",
          metric: "38,000+ shipped Jan-Sep",
        },
      ],
      metrics: [
        { label: "Shipped since 2025", value: "54,000+" },
        { label: "BofA Forecast", value: "3B robots by 2060" },
        { label: "Unitree G1 Price", value: "$13,500 base" },
      ],
      chartData: {
        labels: ["2021", "2022", "2023", "2024", "2025", "2026"],
        datasets: [
          {
            label: "Humanoid Units Deployed",
            data: [50, 200, 1500, 8000, 25000, 54000],
            borderColor: "#22d3ee",
            backgroundColor: "rgba(34, 211, 238, 0.5)",
          },
        ],
      },
    },
    fusion: {
      title: "Nuclear Fusion Progress",
      description:
        "March 14, 2026: ITER installs vacuum chamber module No. 5 (March 7). Assembly continues with repairs of vacuum vessel joints completed. Superconducting magnets completed. December 2026: the WEST tokamak in France held a plasma for 2,322 seconds. Fusion companies had raised $14.24B in total by July 2026.",
      history: [
        { year: "2022", event: "NIF Ignition", metric: "Q > 1.0" },
        { year: "2023", event: "Repeated Ignition", metric: "Q = 1.9" },
        { year: "2024", event: "ITER Assembly", metric: "70% Complete" },
        { year: "2025", event: "NIF 4.13X Gain", metric: "Q = 4.13" },
        {
          year: "2026",
          event: "ITER Module 5 + Magnets",
          metric: "Assembly advancing",
        },
      ],
      metrics: [
        { label: "Q-Factor Record", value: "4.13 (NIF, target gain)" },
        { label: "ITER Progress", value: "Module 5 installed (Mar 7)" },
        { label: "Cumulative Investment", value: "$14.24B (July 2026)" },
      ],
      chartData: {
        labels: ["2014", "2021", "2022", "2023", "2024", "2025", "2026"],
        datasets: [
          {
            label: "Fusion Energy Gain (Q)",
            data: [0.0001, 0.7, 1.35, 1.9, 2.5, 4.13, 4.13],
            borderColor: "#22d3ee",
            backgroundColor: "rgba(34, 211, 238, 0.1)",
          },
        ],
      },
    },
  },
};
