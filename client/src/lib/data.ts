export const SINGULARITY_DATA = {
  countdown: {
    targetDate: "2027-06-15T00:00:00", // Metaculus Strong AGI consensus (Amodei: 2026-2027)
    sri: 84.2, // Singularity Readiness Index (Updated January 22, 2026)
    acceleration: [100, 140, 210, 350, 580, 920, 1450, 2300, 3800, 6100, 9500, 15000]
  },
  ai: {
    mmlu: 95.1, // GPT-5.2 / Claude Opus 4.5
    gpqa: 92.4, // GPT-5.2 High leads (Jan 22)
    reasoning: 100.0, // AIME 2025: 100% for Gemini 3 Pro & GPT-5.2
    coding: 80.9, // SWE-bench Verified (Claude Opus 4.5 leads)
    creativity: 91.0,
    context: 98.0, // 1M tokens (Gemini 3 Pro)
    math: 100.0, // AIME 2025 perfect scores
    multimodal: 96.4, // Claude Opus 4.5
    sotaModel: "Claude Opus 4.5 / Gemini 3 Pro / GPT-5.2 High",
    trainingSpeed: 6, // days per model iteration (accelerating)
    radarData: [
      { subject: 'Reasoning', A: 150, fullMark: 150 },
      { subject: 'Coding', A: 150, fullMark: 150 },
      { subject: 'Creativity', A: 138, fullMark: 150 },
      { subject: 'Context', A: 147, fullMark: 150 },
      { subject: 'Math', A: 150, fullMark: 150 },
      { subject: 'Language', A: 146, fullMark: 150 },
    ]
  },
  compute: {
    flopCost: 230, // $ per PetaFLOP (dropping rapidly)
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
      { year: '2026', power: 120000 }, // Projected based on Blackwell ramp
    ]
  },
  robotics: {
    humanoidsProduced: 35000, // Atlas production + Optimus + 1X + Chinese manufacturers
    costPerUnit: 19000, // $ (decreasing with scale)
    autonomyLevel: 4.6, // 1-5 scale (improving rapidly)
    keyPlayers: ["Boston Dynamics", "Tesla", "Figure", "1X", "UBTECH", "AGIBOT", "Unitree", "Zoomlion"],
    production: 35000,
    cost: 19000,
    autonomy: 92.0,
  },
  nuclear: {
    fusionQ: 4.1, // NIF target gain (Dec 2025)
    plasmaTime: 420, // WEST 7 minutes sustained Q=1.8
    smrProjects: 85, // Active designs (growing)
    reactorsOnline: 442, // Global fission
    fusionInvestment: 9.8, // Billion $ (private investment growing)
  },
  quantum: {
    qubits: 165, // Logical qubits (error corrected focus)
    physicalQubits: 1121, // IBM Condor
    errorRate: 0.0006, // 0.06% (improving with Google Willow)
    volume: 1150, // Quantum Volume (doubling)
    leaders: ["Google", "IBM", "D-Wave", "Atom Computing", "QuEra", "IonQ"],
  },
  details: {
    ai: {
      title: "Artificial Intelligence Evolution",
      description: "January 22, 2026: Claude Opus 4.5 leads coding (80.9% SWE-bench, 1,543 ELO). GPT-5.2 High tops AGI benchmarks (52.9% ARC-AGI v2). Gemini 3 Pro dominates reasoning (91.9% GPQA, 1M context). Three-way race intensifies.",
      history: [
        { year: "2020", event: "GPT-3 Release", metric: "175B Params" },
        { year: "2022", event: "ChatGPT Launch", metric: "RLHF Integration" },
        { year: "2023", event: "GPT-4 / Gemini", metric: "Multimodal SOTA" },
        { year: "2024", event: "Reasoning Models", metric: "o1 / Claude 3.5" },
        { year: "2025", event: "GPT-5.2 / Gemini 3 / Claude Opus 4.5", metric: "All exceed 75% SWE-bench" },
        { year: "2026", event: "Claude Opus 4.5 Leads", metric: "80.9% SWE-bench (Jan 22)" },
      ],
      metrics: [
        { label: "Code Arena Leader", value: "Claude Opus 4.5 (1,543 ELO)" },
        { label: "AGI Benchmark", value: "GPT-5.2 High (52.9% ARC-AGI)" },
        { label: "Context Window", value: "1M tokens (Gemini 3 Pro)" },
      ],
      chartData: {
        labels: ['2020', '2021', '2022', '2023', '2024', '2025', '2026'],
        datasets: [{
          label: 'GPQA Benchmark Score (%)',
          data: [28.5, 35.2, 48.6, 65.4, 79.6, 93.2, 92.4],
          borderColor: '#22d3ee',
          backgroundColor: 'rgba(34, 211, 238, 0.1)',
        }]
      }
    },
    compute: {
      title: "Global Compute Infrastructure",
      description: "January 2026: NVIDIA Blackwell ramp accelerates, $500B Blackwell+Rubin orders booked. Data center GPU market hits $36.88B. 75% of companies investing in agentic AI infrastructure.",
      history: [
        { year: "2020", event: "A100 Launch", metric: "312 TFLOPS" },
        { year: "2022", event: "H100 Release", metric: "4 PFLOPS" },
        { year: "2024", event: "Blackwell B200", metric: "20 PFLOPS" },
        { year: "2025", event: "GB200 NVL72", metric: "1.4 ExaFLOPS/rack" },
        { year: "2026", event: "Blackwell Ramp", metric: "$500B orders booked" },
      ],
      metrics: [
        { label: "Blackwell+Rubin Orders", value: "$500B booked" },
        { label: "Data Center GPU Market", value: "$36.88B (2026)" },
        { label: "Agentic AI Adoption", value: "75% of companies" },
      ],
      chartData: {
        labels: ['2020', '2021', '2022', '2023', '2024', '2025', '2026'],
        datasets: [{
          label: 'Global AI Compute (ExaFLOPs)',
          data: [10, 35, 120, 450, 1800, 4500, 120000],
          borderColor: '#22d3ee',
          backgroundColor: 'rgba(34, 211, 238, 0.5)',
        }]
      }
    },
    robotics: {
      title: "Autonomous Robotics Deployment",
      description: "January 22, 2026: Boston Dynamics Atlas in production (all 2026 units committed). Hyundai 30K/year factory announced. Zoomlion: 1 excavator/6 min with humanoids. Humanoid market: $2.92B → $15.26B by 2030.",
      history: [
        { year: "2021", event: "Tesla Bot Announce", metric: "Concept" },
        { year: "2023", event: "Figure 01 Walk", metric: "Dynamic Gait" },
        { year: "2024", event: "Factory Pilots", metric: "BMW/Mercedes" },
        { year: "2025", event: "Mass Production", metric: "AGIBOT 5000+" },
        { year: "2026", event: "Atlas Production", metric: "Hyundai 30K/year factory" },
      ],
      metrics: [
        { label: "Active Units", value: "35,000+" },
        { label: "Hyundai Factory", value: "30K robots/year capacity" },
        { label: "Market Size 2030", value: "$15.26B projected" },
      ],
      chartData: {
        labels: ['2021', '2022', '2023', '2024', '2025', '2026'],
        datasets: [{
          label: 'Humanoid Units Deployed',
          data: [50, 200, 1500, 8000, 25000, 35000],
          borderColor: '#22d3ee',
          backgroundColor: 'rgba(34, 211, 238, 0.5)',
        }]
      }
    },
    fusion: {
      title: "Nuclear Fusion Progress",
      description: "NIF: 4.1 target gain maintained. Private fusion investment: $9.8B. ITER: spare central solenoid module arrived (Jan 16). Commissioning continues for Q=10 target by 2039.",
      history: [
        { year: "2022", event: "NIF Ignition", metric: "Q > 1.0" },
        { year: "2023", event: "Repeated Ignition", metric: "Q = 1.9" },
        { year: "2024", event: "ITER Assembly", metric: "70% Complete" },
        { year: "2025", event: "NIF 4.1X Gain", metric: "Q = 4.1" },
        { year: "2026", event: "ITER Commissioning", metric: "Spare solenoid arrived" },
      ],
      metrics: [
        { label: "Q-Factor Record", value: "4.1 (NIF)" },
        { label: "Private Investment", value: "$9.8B" },
        { label: "ITER Target", value: "Q=10 by 2039" },
      ],
      chartData: {
        labels: ['2014', '2021', '2022', '2023', '2024', '2025', '2026'],
        datasets: [{
          label: 'Fusion Energy Gain (Q)',
          data: [0.0001, 0.7, 1.35, 1.9, 2.5, 4.1, 4.1],
          borderColor: '#22d3ee',
          backgroundColor: 'rgba(34, 211, 238, 0.1)',
        }]
      }
    }
  }
};
