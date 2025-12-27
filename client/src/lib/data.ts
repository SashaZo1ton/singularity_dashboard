export const SINGULARITY_DATA = {
  countdown: {
    targetDate: "2027-06-15T00:00:00", // Metaculus Strong AGI consensus (Amodei: 2026-2027)
    sri: 81.2, // Singularity Readiness Index (Updated December 27, 2025)
    acceleration: [100, 140, 210, 350, 580, 920, 1450, 2300, 3800, 6100, 9500, 15000]
  },
  ai: {
    mmlu: 95.1, // GPT-5.2 / Claude Opus 4.5
    gpqa: 93.2, // GPT-5.2 Pro record
    reasoning: 100.0, // AIME 2025: 100% for top models
    coding: 81.2, // MMMU-Pro (Gemini 3 Flash Dec 17)
    creativity: 91.0,
    context: 98.0, // 1M+ tokens context
    math: 100.0, // AIME 2025 perfect scores
    multimodal: 96.0, // Gemini 3 Pro
    sotaModel: "Gemini 3 Flash / GPT-5.2 Pro / Claude Opus 4.5",
    trainingSpeed: 6, // days per model iteration (accelerating)
    radarData: [
      { subject: 'Reasoning', A: 148, fullMark: 150 },
      { subject: 'Coding', A: 147, fullMark: 150 },
      { subject: 'Creativity', A: 138, fullMark: 150 },
      { subject: 'Context', A: 147, fullMark: 150 },
      { subject: 'Math', A: 150, fullMark: 150 },
      { subject: 'Language', A: 146, fullMark: 150 },
    ]
  },
  compute: {
    flopCost: 260, // $ per PetaFLOP (dropping rapidly)
    nvidiaShare: 80, // AI accelerator market (Dec 2025)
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
      { year: '2026', power: 300000 }, // Projected
    ]
  },
  robotics: {
    humanoidsProduced: 25000, // AGIBOT 5000+ UBTECH hundreds + others
    costPerUnit: 22000, // $ (decreasing)
    autonomyLevel: 4.2, // 1-5 scale (improving)
    keyPlayers: ["Tesla", "Figure", "UBTECH", "AGIBOT", "1X", "Unitree", "Boston Dynamics"],
    production: 25000,
    cost: 22000,
    autonomy: 84.0,
  },
  nuclear: {
    fusionQ: 4.0, // NIF April 2025: 4X power gain
    plasmaTime: 420, // WEST 7 minutes sustained Q=1.8
    smrProjects: 82, // Active designs (growing)
    reactorsOnline: 442, // Global fission
    fusionInvestment: 8.5, // Billion $ (growing rapidly)
  },
  quantum: {
    qubits: 156, // Logical qubits (error corrected focus)
    physicalQubits: 1121, // IBM Condor
    errorRate: 0.0008, // 0.08% (improving)
    volume: 1024, // Quantum Volume (doubling)
    leaders: ["IBM", "Google", "QuEra", "IonQ", "Rigetti", "IQM"],
  },
  details: {
    ai: {
      title: "Artificial Intelligence Evolution",
      description: "Gemini 3 Flash (Dec 17): 81.2% MMMU-Pro, 78% SWE-bench, 1500+ Elo. Google regains AI leadership. Agentic AI Foundation launched.",
      history: [
        { year: "2020", event: "GPT-3 Release", metric: "175B Params" },
        { year: "2022", event: "ChatGPT Launch", metric: "RLHF Integration" },
        { year: "2023", event: "GPT-4 / Gemini", metric: "Multimodal SOTA" },
        { year: "2024", event: "Reasoning Models", metric: "o1 / Claude 3.5" },
        { year: "2025", event: "Gemini 3 Flash (Dec 17)", metric: "81.2% MMMU-Pro, 78% SWE" },
      ],
      metrics: [
        { label: "Training Compute", value: "10^27 FLOPs" },
        { label: "OpenAI Revenue", value: "$12.7B (2025)" },
        { label: "Context Window", value: "1M+ tokens" },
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
      description: "NVIDIA Blackwell sales off the charts, $65B Q1 2026 projection. Groq $20B deal (Dec 26). RTX PRO 5000 72GB available.",
      history: [
        { year: "2020", event: "A100 Launch", metric: "312 TFLOPS" },
        { year: "2022", event: "H100 Release", metric: "4 PFLOPS" },
        { year: "2024", event: "Blackwell B200", metric: "20 PFLOPS" },
        { year: "2025", event: "GB200 NVL72", metric: "1.4 ExaFLOPS/rack" },
      ],
      metrics: [
        { label: "NVIDIA Q1 2026", value: "$65B projected" },
        { label: "Groq Deal", value: "$20B (Dec 26)" },
        { label: "Data Center CapEx", value: "$7T by 2030" },
      ],
      chartData: {
        labels: ['2020', '2021', '2022', '2023', '2024', '2025'],
        datasets: [{
          label: 'Global AI Compute (ExaFLOPs)',
          data: [10, 35, 120, 450, 1800, 4500],
          borderColor: '#22d3ee',
          backgroundColor: 'rgba(34, 211, 238, 0.5)',
        }]
      }
    },
    robotics: {
      title: "Autonomous Robotics Deployment",
      description: "AGIBOT: 5,000th robot deployed. UBTECH: First mass delivery. EQT/1X: 10,000 robots planned.",
      history: [
        { year: "2021", event: "Tesla Bot Announce", metric: "Concept" },
        { year: "2023", event: "Figure 01 Walk", metric: "Dynamic Gait" },
        { year: "2024", event: "Factory Pilots", metric: "BMW/Mercedes" },
        { year: "2025", event: "Mass Production", metric: "AGIBOT 5000+" },
      ],
      metrics: [
        { label: "Active Units", value: "25,000+" },
        { label: "Industrial Robots", value: "4.6M global" },
        { label: "First Robot Olympics", value: "Beijing 2025" },
      ],
      chartData: {
        labels: ['2021', '2022', '2023', '2024', '2025'],
        datasets: [{
          label: 'Humanoid Units Deployed',
          data: [50, 200, 1500, 8000, 25000],
          borderColor: '#22d3ee',
          backgroundColor: 'rgba(34, 211, 238, 0.5)',
        }]
      }
    },
    fusion: {
      title: "Nuclear Fusion Progress",
      description: "NIF: 4X power gain (April 2025). WEST: Q=1.8 for 7 minutes. ITER: Q=10 target by 2039.",
      history: [
        { year: "2022", event: "NIF Ignition", metric: "Q > 1.0" },
        { year: "2023", event: "Repeated Ignition", metric: "Q = 1.9" },
        { year: "2024", event: "ITER Assembly", metric: "70% Complete" },
        { year: "2025", event: "NIF 4X Gain", metric: "Q = 4.0" },
      ],
      metrics: [
        { label: "Q-Factor Record", value: "4.0 (NIF)" },
        { label: "Sustained Q>1", value: "7 min (WEST)" },
        { label: "ITER Target", value: "Q=10 by 2039" },
      ],
      chartData: {
        labels: ['2014', '2021', '2022', '2023', '2024', '2025'],
        datasets: [{
          label: 'Fusion Energy Gain (Q)',
          data: [0.0001, 0.7, 1.35, 1.9, 2.5, 4.0],
          borderColor: '#22d3ee',
          backgroundColor: 'rgba(34, 211, 238, 0.1)',
        }]
      }
    }
  }
};
