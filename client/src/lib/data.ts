export const SINGULARITY_DATA = {
  countdown: {
    targetDate: "2027-06-15T00:00:00", // Metaculus Strong AGI consensus (Amodei: 2026-2027)
    sri: 83.5, // Singularity Readiness Index (Updated January 18, 2026)
    acceleration: [100, 140, 210, 350, 580, 920, 1450, 2300, 3800, 6100, 9500, 15000]
  },
  ai: {
    mmlu: 95.1, // GPT-5.2 / Claude Opus 4.5
    gpqa: 93.2, // GPT-5.2 Pro record
    reasoning: 100.0, // AIME 2025: 100% for GPT-5.2
    coding: 77.4, // SWE-bench Verified (Gemini 3 Pro leads)
    creativity: 91.0,
    context: 98.0, // 400K tokens (GPT-5.2)
    math: 100.0, // AIME 2025 perfect scores
    multimodal: 96.4, // Claude Opus 4.5 HumanEval
    sotaModel: "Gemini 3 Pro / GPT-5.2 Codex / Claude Opus 4.5",
    trainingSpeed: 6, // days per model iteration (accelerating)
    radarData: [
      { subject: 'Reasoning', A: 150, fullMark: 150 },
      { subject: 'Coding', A: 147, fullMark: 150 },
      { subject: 'Creativity', A: 138, fullMark: 150 },
      { subject: 'Context', A: 147, fullMark: 150 },
      { subject: 'Math', A: 150, fullMark: 150 },
      { subject: 'Language', A: 146, fullMark: 150 },
    ]
  },
  compute: {
    flopCost: 240, // $ per PetaFLOP (dropping rapidly)
    nvidiaShare: 82, // AI accelerator market (Jan 2026)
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
      { year: '2026', power: 100000 }, // 100 zettaflops = 100,000 exaflops
    ]
  },
  robotics: {
    humanoidsProduced: 30000, // Boston Dynamics Atlas + Tesla Optimus Gen 3 + 1X NEO
    costPerUnit: 20000, // $ (1X NEO price point)
    autonomyLevel: 4.5, // 1-5 scale (improving with FSD integration)
    keyPlayers: ["Boston Dynamics", "Tesla", "Figure", "1X", "UBTECH", "AGIBOT", "Unitree"],
    production: 30000,
    cost: 20000,
    autonomy: 90.0,
  },
  nuclear: {
    fusionQ: 4.1, // NIF target gain (Dec 2025)
    plasmaTime: 420, // WEST 7 minutes sustained Q=1.8
    smrProjects: 85, // Active designs (growing)
    reactorsOnline: 442, // Global fission
    fusionInvestment: 9.7, // Billion $ (private investment mid-2025)
  },
  quantum: {
    qubits: 160, // Logical qubits (error corrected focus)
    physicalQubits: 1121, // IBM Condor
    errorRate: 0.0007, // 0.07% (improving)
    volume: 1100, // Quantum Volume (doubling)
    leaders: ["IBM", "Google", "Atom Computing", "QuEra", "IonQ", "Rigetti"],
  },
  details: {
    ai: {
      title: "Artificial Intelligence Evolution",
      description: "January 2026: Gemini 3 Pro leads SWE-bench (77.4%), GPT-5.2 achieves perfect AIME (100%), Claude Opus 4.5 tops HumanEval (96.4%). Three-way race for AI supremacy.",
      history: [
        { year: "2020", event: "GPT-3 Release", metric: "175B Params" },
        { year: "2022", event: "ChatGPT Launch", metric: "RLHF Integration" },
        { year: "2023", event: "GPT-4 / Gemini", metric: "Multimodal SOTA" },
        { year: "2024", event: "Reasoning Models", metric: "o1 / Claude 3.5" },
        { year: "2025", event: "GPT-5.2 / Gemini 3 / Claude Opus 4.5", metric: "All exceed 75% SWE-bench" },
      ],
      metrics: [
        { label: "Training Compute", value: "10^27 FLOPs" },
        { label: "Context Window", value: "400K tokens (GPT-5.2)" },
        { label: "Commercial Breakout", value: "3 models >75% SWE-bench" },
      ],
      chartData: {
        labels: ['2020', '2021', '2022', '2023', '2024', '2025'],
        datasets: [{
          label: 'GPQA Benchmark Score (%)',
          data: [28.5, 35.2, 48.6, 65.4, 79.6, 93.2],
          borderColor: '#22d3ee',
          backgroundColor: 'rgba(34, 211, 238, 0.1)',
        }]
      }
    },
    compute: {
      title: "Global Compute Infrastructure",
      description: "January 2026: Global AI compute reaches 100 zettaflops (100× from 2022). NVIDIA Q4 FY2026: $65B revenue. AMD targets 10 yottaflops by 2031.",
      history: [
        { year: "2020", event: "A100 Launch", metric: "312 TFLOPS" },
        { year: "2022", event: "H100 Release", metric: "4 PFLOPS" },
        { year: "2024", event: "Blackwell B200", metric: "20 PFLOPS" },
        { year: "2025", event: "GB200 NVL72", metric: "1.4 ExaFLOPS/rack" },
        { year: "2026", event: "100 Zettaflops Era", metric: "100× growth from 2022" },
      ],
      metrics: [
        { label: "Global AI Compute", value: "100 zettaflops" },
        { label: "NVIDIA Q4 FY2026", value: "$65B revenue" },
        { label: "Blackwell Backlog", value: "3.6M units" },
      ],
      chartData: {
        labels: ['2020', '2021', '2022', '2023', '2024', '2025', '2026'],
        datasets: [{
          label: 'Global AI Compute (ExaFLOPs)',
          data: [10, 35, 120, 450, 1800, 4500, 100000],
          borderColor: '#22d3ee',
          backgroundColor: 'rgba(34, 211, 238, 0.5)',
        }]
      }
    },
    robotics: {
      title: "Autonomous Robotics Deployment",
      description: "CES 2026: Boston Dynamics Atlas enters production (Hyundai 30K/year factory). Tesla Optimus Gen 3 deployed in Austin. 1X NEO at $20K. 500K+ units by mid-2030s forecast.",
      history: [
        { year: "2021", event: "Tesla Bot Announce", metric: "Concept" },
        { year: "2023", event: "Figure 01 Walk", metric: "Dynamic Gait" },
        { year: "2024", event: "Factory Pilots", metric: "BMW/Mercedes" },
        { year: "2025", event: "Mass Production", metric: "AGIBOT 5000+" },
        { year: "2026", event: "Commercial Breakout", metric: "Atlas production / Optimus Gen 3" },
      ],
      metrics: [
        { label: "Active Units", value: "30,000+" },
        { label: "Hyundai Factory", value: "30K robots/year capacity" },
        { label: "Consumer Price", value: "$20K (1X NEO)" },
      ],
      chartData: {
        labels: ['2021', '2022', '2023', '2024', '2025', '2026'],
        datasets: [{
          label: 'Humanoid Units Deployed',
          data: [50, 200, 1500, 8000, 25000, 30000],
          borderColor: '#22d3ee',
          backgroundColor: 'rgba(34, 211, 238, 0.5)',
        }]
      }
    },
    fusion: {
      title: "Nuclear Fusion Progress",
      description: "NIF: 4.1 target gain (Dec 2025). Private fusion investment: $9.7B. Microsoft-Helion PPA: 50 MWe by 2028. ITER construction continues, JT-60SA coils completed.",
      history: [
        { year: "2022", event: "NIF Ignition", metric: "Q > 1.0" },
        { year: "2023", event: "Repeated Ignition", metric: "Q = 1.9" },
        { year: "2024", event: "ITER Assembly", metric: "70% Complete" },
        { year: "2025", event: "NIF 4.1X Gain", metric: "Q = 4.1" },
        { year: "2026", event: "Commercial PPAs", metric: "Microsoft-Helion 2028" },
      ],
      metrics: [
        { label: "Q-Factor Record", value: "4.1 (NIF)" },
        { label: "Private Investment", value: "$9.7B" },
        { label: "Market Projection", value: "$40T by 2050" },
      ],
      chartData: {
        labels: ['2014', '2021', '2022', '2023', '2024', '2025'],
        datasets: [{
          label: 'Fusion Energy Gain (Q)',
          data: [0.0001, 0.7, 1.35, 1.9, 2.5, 4.1],
          borderColor: '#22d3ee',
          backgroundColor: 'rgba(34, 211, 238, 0.1)',
        }]
      }
    }
  }
};
