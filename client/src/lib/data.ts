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
    sotaModel:
      "GPT-5.4 / Claude Sonnet 5 / Claude Opus 4.6 / Gemini 3.1 Pro / Llama 4 Maverick",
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
    growthCurve: [
      { year: "2020", power: 100 },
      { year: "2021", power: 350 },
      { year: "2022", power: 1200 },
      { year: "2023", power: 4500 },
      { year: "2024", power: 18000 },
      { year: "2025", power: 75000 },
      { year: "2026", power: 155000 }, // NVIDIA Q4 $68.13B actual, DC $62.3B, 120+ zettaflops global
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
        "August 16, 2026: ARC Prize Results lists GPT-5.6 Sol at 92.5% on ARC-AGI-2 (result dated July 9). GPT-5.4 Chat remains at 85.2% on SWE-bench and 95.8% on GPQA Diamond. Frontier-model labels are context; index inputs are shown with verification dates in the SRI ledger.",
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
          event: "GPT-5.4 / Gemini 3.1 / Llama 4",
          metric: "85.2% SWE-bench, ARC-AGI-2 92.5%",
        },
      ],
      metrics: [
        { label: "Coding Leader", value: "GPT-5.4 Chat (85.2% SWE-bench)" },
        {
          label: "ARC-AGI-2 Leader",
          value: "GPT-5.6 Sol (92.5%, ARC Prize Results)",
        },
        { label: "GPQA Diamond", value: "GPT-5.4 Chat (95.8%)" },
      ],
      chartData: {
        labels: ["2020", "2021", "2022", "2023", "2024", "2025", "2026"],
        datasets: [
          {
            label: "GPQA Benchmark Score (%)",
            data: [28.5, 35.2, 48.6, 65.4, 79.6, 93.2, 95.8],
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
          event: "120+ Zettaflops Global",
          metric: "NVIDIA Q4: $68.13B actual",
        },
      ],
      metrics: [
        { label: "NVIDIA Q4 Revenue", value: "$68.13B actual (+73.2% YoY)" },
        { label: "Data Center Revenue", value: "$62.3B (+75% YoY)" },
        { label: "NVIDIA GPU Market Share", value: "84%" },
      ],
      chartData: {
        labels: ["2020", "2021", "2022", "2023", "2024", "2025", "2026"],
        datasets: [
          {
            label: "Global AI Compute (ExaFLOPs)",
            data: [10, 35, 120, 450, 1800, 4500, 155000],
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
          metric: "55K units globally",
        },
      ],
      metrics: [
        { label: "Active Units", value: "55,000+" },
        { label: "BofA Forecast", value: "3B robots by 2060" },
        { label: "Unitree G1 Price", value: "$13,500 base" },
      ],
      chartData: {
        labels: ["2021", "2022", "2023", "2024", "2025", "2026"],
        datasets: [
          {
            label: "Humanoid Units Deployed",
            data: [50, 200, 1500, 8000, 25000, 55000],
            borderColor: "#22d3ee",
            backgroundColor: "rgba(34, 211, 238, 0.5)",
          },
        ],
      },
    },
    fusion: {
      title: "Nuclear Fusion Progress",
      description:
        "March 14, 2026: ITER installs vacuum chamber module No. 5 (March 7). Assembly continues with repairs of vacuum vessel joints completed. Superconducting magnets completed. EAST tokamak 17+ min record holds. Private fusion investment growing past $11B.",
      history: [
        { year: "2022", event: "NIF Ignition", metric: "Q > 1.0" },
        { year: "2023", event: "Repeated Ignition", metric: "Q = 1.9" },
        { year: "2024", event: "ITER Assembly", metric: "70% Complete" },
        { year: "2025", event: "NIF 4.1X Gain", metric: "Q = 4.1" },
        {
          year: "2026",
          event: "ITER Module 5 + Magnets",
          metric: "Assembly advancing",
        },
      ],
      metrics: [
        {
          label: "NIF target gain",
          value: "4.2 (experimental, not plant net energy)",
        },
        { label: "ITER Progress", value: "Module 5 installed (Mar 7)" },
        { label: "Cumulative Investment", value: "$14.24B (FIA 2026)" },
      ],
      chartData: {
        labels: ["2014", "2021", "2022", "2023", "2024", "2025", "2026"],
        datasets: [
          {
            label: "Fusion Energy Gain (Q)",
            data: [0.0001, 0.7, 1.35, 1.9, 2.5, 4.1, 4.2],
            borderColor: "#22d3ee",
            backgroundColor: "rgba(34, 211, 238, 0.1)",
          },
        ],
      },
    },
  },
};
