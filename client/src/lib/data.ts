export const SINGULARITY_DATA = {
  countdown: {
    targetDate: "2027-06-15T00:00:00", // Metaculus Strong AGI consensus (Amodei: 2026-2027)
    sri: 85.8, // Singularity Readiness Index (Updated February 8, 2026)
    acceleration: [100, 140, 210, 350, 580, 920, 1450, 2300, 3800, 6100, 9500, 15000]
  },
  ai: {
    mmlu: 95.5, // Claude Opus 4.6 / GPT-5.2 (Feb 2026)
    gpqa: 91.9, // Gemini 3 Pro leads GPQA Diamond
    reasoning: 100.0, // AIME 2025: 100% maintained
    coding: 82.1, // SWE-bench Verified (Claude Sonnet 5 WORLD RECORD, Feb 3)
    creativity: 92.0,
    context: 98.5, // 2M tokens (Gemini 3 Pro), 1M (Claude Opus 4.6)
    math: 100.0, // AIME 2025 perfect scores maintained
    multimodal: 96.8, // Claude Opus 4.6 + Gemini 3 Pro
    sotaModel: "Claude Opus 4.6 / Claude Sonnet 5 / Gemini 3 Pro / GPT-5.2",
    trainingSpeed: 5, // days per model iteration (accelerating)
    radarData: [
      { subject: 'Reasoning', A: 150, fullMark: 150 },
      { subject: 'Coding', A: 150, fullMark: 150 },
      { subject: 'Creativity', A: 140, fullMark: 150 },
      { subject: 'Context', A: 148, fullMark: 150 },
      { subject: 'Math', A: 150, fullMark: 150 },
      { subject: 'Language', A: 147, fullMark: 150 },
    ]
  },
  compute: {
    flopCost: 220, // $ per PetaFLOP (dropping rapidly)
    nvidiaShare: 85, // AI accelerator market (Jan 2026, Motley Fool)
    topClusters: [
      { name: "xAI Colossus", size: 200000, type: "H100/H200", heat: 98 },
      { name: "Meta Llama", size: 150000, type: "H100/H200", heat: 95 },
      { name: "Google TPU v6", size: 120000, type: "TPU v6", heat: 92 },
      { name: "Microsoft Eagle", size: 100000, type: "H100/GB200", heat: 88 },
      { name: "OpenAI Stargate", size: 90000, type: "GB200", heat: 85 },
      { name: "Groq AI Cluster", size: 85000, type: "LPU", heat: 82 },
    ],
    growthCurve: [
      { year: '2020', power: 100 },
      { year: '2021', power: 350 },
      { year: '2022', power: 1200 },
      { year: '2023', power: 4500 },
      { year: '2024', power: 18000 },
      { year: '2025', power: 75000 },
      { year: '2026', power: 130000 }, // Updated: NVIDIA Q4 $65B, 100 zettaflops global
    ]
  },
  robotics: {
    humanoidsProduced: 40000, // Atlas production + Optimus + 1X + Chinese manufacturers (Feb 2026)
    costPerUnit: 18000, // $ (decreasing with scale, range $8K-$250K)
    autonomyLevel: 4.7, // 1-5 scale (improving with NVIDIA Physical AI)
    keyPlayers: ["Boston Dynamics", "Tesla", "Figure", "1X", "UBTECH", "AGIBOT", "Unitree", "Zoomlion", "Agility"],
    production: 40000,
    cost: 18000,
    autonomy: 94.0,
  },
  nuclear: {
    fusionQ: 4.2, // NIF + China EAST progress (Feb 2026)
    plasmaTime: 1066, // EAST tokamak: 17+ minutes (1,066 seconds) - WORLD RECORD
    smrProjects: 88, // Active designs (growing)
    reactorsOnline: 443, // Global fission
    fusionInvestment: 10.2, // Billion $ (private investment: $15.17B cumulative across 77 companies)
  },
  quantum: {
    qubits: 170, // Logical qubits (error corrected, Feb 2026)
    physicalQubits: 1121, // IBM Condor
    errorRate: 0.0001, // 0.01% (99.9% fidelity achieved, Jan 27 surface codes)
    volume: 1200, // Quantum Volume (doubling)
    leaders: ["Google", "IBM", "D-Wave", "Microsoft", "QuEra", "IonQ", "Quantinuum"],
  },
  details: {
    ai: {
      title: "Artificial Intelligence Evolution",
      description: "February 8, 2026: Claude Opus 4.6 released (Feb 5) — 1M context, +144 Elo over GPT-5.2, leads Humanity's Last Exam & BrowseComp. Claude Sonnet 5 (Feb 3) sets SWE-bench WORLD RECORD at 82.1%. Gemini 3 Pro: 91.9% GPQA, 2M context. Kimi K2.5: 1T params, beats GPT-5.2 in agentic tasks.",
      history: [
        { year: "2020", event: "GPT-3 Release", metric: "175B Params" },
        { year: "2022", event: "ChatGPT Launch", metric: "RLHF Integration" },
        { year: "2023", event: "GPT-4 / Gemini", metric: "Multimodal SOTA" },
        { year: "2024", event: "Reasoning Models", metric: "o1 / Claude 3.5" },
        { year: "2025", event: "GPT-5.2 / Gemini 3 / Claude Opus 4.5", metric: "All exceed 75% SWE-bench" },
        { year: "2026", event: "Claude Opus 4.6 + Sonnet 5", metric: "82.1% SWE-bench (Feb 3)" },
      ],
      metrics: [
        { label: "Coding Leader", value: "Claude Sonnet 5 (82.1% SWE-bench)" },
        { label: "Reasoning Leader", value: "Claude Opus 4.6 (+144 Elo)" },
        { label: "Context Window", value: "2M tokens (Gemini 3 Pro)" },
      ],
      chartData: {
        labels: ['2020', '2021', '2022', '2023', '2024', '2025', '2026'],
        datasets: [{
          label: 'GPQA Benchmark Score (%)',
          data: [28.5, 35.2, 48.6, 65.4, 79.6, 93.2, 91.9],
          borderColor: '#22d3ee',
          backgroundColor: 'rgba(34, 211, 238, 0.1)',
        }]
      }
    },
    compute: {
      title: "Global Compute Infrastructure",
      description: "February 2026: Global AI compute reaches 100 zettaflops (AMD CES 2026). NVIDIA Q4 FY2026 revenue expected $65B (+65% YoY). NVIDIA GPU market share: 85%. AMD unveils Yotta-Scale roadmap. Intel re-enters GPU race at scale.",
      history: [
        { year: "2020", event: "A100 Launch", metric: "312 TFLOPS" },
        { year: "2022", event: "H100 Release", metric: "4 PFLOPS" },
        { year: "2024", event: "Blackwell B200", metric: "20 PFLOPS" },
        { year: "2025", event: "GB200 NVL72", metric: "1.4 ExaFLOPS/rack" },
        { year: "2026", event: "100 Zettaflops Global", metric: "NVIDIA Q4: $65B revenue" },
      ],
      metrics: [
        { label: "Global AI Compute", value: "100 Zettaflops" },
        { label: "NVIDIA FY2026 Revenue", value: "$170B forecast" },
        { label: "NVIDIA GPU Market Share", value: "85%" },
      ],
      chartData: {
        labels: ['2020', '2021', '2022', '2023', '2024', '2025', '2026'],
        datasets: [{
          label: 'Global AI Compute (ExaFLOPs)',
          data: [10, 35, 120, 450, 1800, 4500, 130000],
          borderColor: '#22d3ee',
          backgroundColor: 'rgba(34, 211, 238, 0.5)',
        }]
      }
    },
    robotics: {
      title: "Autonomous Robotics Deployment",
      description: "February 2026: Boston Dynamics Atlas in production at Hyundai Metaplant America. Morgan Stanley: China humanoid sales to surge 133% to 28K units. UBTech: 5K industrial humanoids planned for 2026. Market: $425M (2025) → $4.75B by 2032. Cost range: $8K-$250K.",
      history: [
        { year: "2021", event: "Tesla Bot Announce", metric: "Concept" },
        { year: "2023", event: "Figure 01 Walk", metric: "Dynamic Gait" },
        { year: "2024", event: "Factory Pilots", metric: "BMW/Mercedes" },
        { year: "2025", event: "Mass Production", metric: "AGIBOT 5000+" },
        { year: "2026", event: "Atlas at Hyundai", metric: "40K units globally" },
      ],
      metrics: [
        { label: "Active Units", value: "40,000+" },
        { label: "China 2026 Forecast", value: "28K units (+133% YoY)" },
        { label: "Market Size 2032", value: "$4.75B projected" },
      ],
      chartData: {
        labels: ['2021', '2022', '2023', '2024', '2025', '2026'],
        datasets: [{
          label: 'Humanoid Units Deployed',
          data: [50, 200, 1500, 8000, 25000, 40000],
          borderColor: '#22d3ee',
          backgroundColor: 'rgba(34, 211, 238, 0.5)',
        }]
      }
    },
    fusion: {
      title: "Nuclear Fusion Progress",
      description: "February 2026: China EAST tokamak sustains plasma 17+ minutes (1,066s) — WORLD RECORD. Cumulative private fusion investment: $15.17B across 77 companies. nT-Tao (Israel) fires first plasma. UK invests £410M. DOE boosts fusion partnerships.",
      history: [
        { year: "2022", event: "NIF Ignition", metric: "Q > 1.0" },
        { year: "2023", event: "Repeated Ignition", metric: "Q = 1.9" },
        { year: "2024", event: "ITER Assembly", metric: "70% Complete" },
        { year: "2025", event: "NIF 4.1X Gain", metric: "Q = 4.1" },
        { year: "2026", event: "EAST 17min Record", metric: "1,066s plasma (Feb)" },
      ],
      metrics: [
        { label: "Q-Factor Record", value: "4.2 (NIF + EAST)" },
        { label: "Cumulative Investment", value: "$15.17B (77 companies)" },
        { label: "Plasma Record", value: "1,066s (EAST tokamak)" },
      ],
      chartData: {
        labels: ['2014', '2021', '2022', '2023', '2024', '2025', '2026'],
        datasets: [{
          label: 'Fusion Energy Gain (Q)',
          data: [0.0001, 0.7, 1.35, 1.9, 2.5, 4.1, 4.2],
          borderColor: '#22d3ee',
          backgroundColor: 'rgba(34, 211, 238, 0.1)',
        }]
      }
    }
  }
};
