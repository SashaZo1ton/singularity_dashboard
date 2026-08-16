export const SINGULARITY_DATA = {
  countdown: {
    targetDate: "2027-06-15T00:00:00", // Metaculus Strong AGI consensus (Amodei: 2026-2027)
    sri: 86.4, // Singularity Readiness Index (Updated March 14, 2026)
    acceleration: [
      100, 140, 210, 350, 580, 920, 1450, 2300, 3800, 6100, 9500, 15000,
    ],
  },
  ai: {
    mmlu: 96.8, // GPT-5.4 MMLU-Pro 88.2% → extrapolated MMLU ~96.8% (Mar 2026)
    gpqa: 95.8, // GPT-5.4 Chat leads GPQA Diamond (Mar 2026)
    reasoning: 100.0, // AIME 2025: 100% maintained
    coding: 85.2, // SWE-bench Verified (GPT-5.4 Chat NEW WORLD RECORD, Mar 2026)
    creativity: 93.5,
    context: 99.0, // 2M tokens (Gemini 3.1 Pro), 1M (Claude Opus 4.6)
    math: 100.0, // MATH-500: GPT-5.4 95.1%, perfect AIME maintained
    multimodal: 97.5, // MMMU: Claude Opus 4.6 85.1%, GPT-5.4 81.2%
    sotaModel:
      "GPT-5.4 / Claude Sonnet 5 / Claude Opus 4.6 / Gemini 3.1 Pro / Llama 4 Maverick",
    trainingSpeed: 4, // days per model iteration (accelerating further)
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
    flopCost: 195, // $ per PetaFLOP (dropping — NVIDIA scale + competition)
    nvidiaShare: 84, // AI accelerator market (Mar 2026, slight AMD/custom chip gains)
    topClusters: [
      { name: "xAI Colossus", size: 200000, type: "H100/H200", heat: 98 },
      { name: "Meta Llama", size: 150000, type: "H100/H200", heat: 95 },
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
    humanoidsProduced: 55000, // Tesla Optimus production Summer 2026, Unitree 20K+, Figure AI + UPS deal
    costPerUnit: 15000, // $ (decreasing: Unitree G1 at $13,500 base price)
    autonomyLevel: 4.8, // 1-5 scale (UPS/Figure AI logistics, Toyota Digit, BofA: robots > cars by 2060)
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
    production: 55000,
    cost: 15000,
    autonomy: 96.0,
  },
  nuclear: {
    fusionQ: 4.2, // NIF + China EAST progress (unchanged)
    plasmaTime: 1066, // EAST tokamak: 17+ minutes (1,066 seconds) - WORLD RECORD holds
    smrProjects: 95, // Active designs (growing, ITER module 5 installed Mar 7)
    reactorsOnline: 443, // Global fission
    fusionInvestment: 11.2, // Billion $ (growing: ITER progress + private investment)
  },
  quantum: {
    qubits: 200, // Logical qubits (Quantinuum: dozens of protected logical qubits, Mar 10)
    physicalQubits: 1121, // IBM Condor still holds record
    errorRate: 0.00008, // Improving (Quantinuum protected qubits outperform unprotected)
    volume: 1500, // Quantum Volume (growing — DOE breakthrough Feb 26)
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
        "March 14, 2026: GPT-5.4 Chat released — sets new SWE-bench record at 85.2%, GPQA Diamond 95.8%. Gemini 3.1 Pro achieves 77.1% on ARC-AGI-2 (doubling previous best). Claude Sonnet 5 maintains coding leadership at 83.5%. Llama 4 Maverick enters frontier tier. Morgan Stanley warns massive AI breakthrough coming H1 2026.",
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
          metric: "85.2% SWE-bench, ARC-AGI 77.1%",
        },
      ],
      metrics: [
        { label: "Coding Leader", value: "GPT-5.4 Chat (85.2% SWE-bench)" },
        { label: "ARC-AGI-2 Leader", value: "Gemini 3.1 Pro (77.1%)" },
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
        { label: "Q-Factor Record", value: "4.2 (NIF + EAST)" },
        { label: "ITER Progress", value: "Module 5 installed (Mar 7)" },
        { label: "Cumulative Investment", value: "$11.2B+ (growing)" },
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
