export const SINGULARITY_DATA = {
  countdown: {
    targetDate: "2027-06-15T00:00:00", // Metaculus Strong AGI consensus (Amodei: 2026-2027)
    sri: 86.4, // Singularity Readiness Index (Updated February 19, 2026)
    acceleration: [100, 140, 210, 350, 580, 920, 1450, 2300, 3800, 6100, 9500, 15000]
  },
  ai: {
    mmlu: 95.5, // Claude Opus 4.6 (Feb 2026)
    gpqa: 91.9, // Gemini 3 Pro leads GPQA Diamond
    reasoning: 100.0, // AIME 2025: 100% maintained
    coding: 82.1, // SWE-bench Verified (Claude Sonnet 5 WORLD RECORD)
    creativity: 92.5,
    context: 98.5, // 2M tokens (Gemini 3 Pro), 1M (Claude Opus 4.6 + Sonnet 4.6)
    math: 100.0, // AIME 2025 perfect scores maintained
    multimodal: 97.0, // Claude Opus 4.6 + Sonnet 4.6 + Gemini 3 Pro
    sotaModel: "Claude Opus 4.6 / Sonnet 4.6 / Sonnet 5 / Gemini 3 Pro / GPT-5.2",
    trainingSpeed: 5, // days per model iteration (accelerating)
    radarData: [
      { subject: 'Reasoning', A: 150, fullMark: 150 },
      { subject: 'Coding', A: 150, fullMark: 150 },
      { subject: 'Creativity', A: 141, fullMark: 150 },
      { subject: 'Context', A: 148, fullMark: 150 },
      { subject: 'Math', A: 150, fullMark: 150 },
      { subject: 'Language', A: 148, fullMark: 150 },
    ]
  },
  compute: {
    flopCost: 215, // $ per PetaFLOP (dropping rapidly)
    nvidiaShare: 85, // AI accelerator market (Feb 2026)
    topClusters: [
      { name: "xAI Colossus", size: 200000, type: "H100/H200", heat: 98 },
      { name: "Meta Llama", size: 150000, type: "H100/H200", heat: 95 },
      { name: "Google TPU v6", size: 120000, type: "TPU v6", heat: 92 },
      { name: "Microsoft Eagle", size: 100000, type: "H100/GB200", heat: 88 },
      { name: "OpenAI Stargate", size: 95000, type: "GB200", heat: 86 },
      { name: "Groq AI Cluster", size: 85000, type: "LPU", heat: 82 },
    ],
    growthCurve: [
      { year: '2020', power: 100 },
      { year: '2021', power: 350 },
      { year: '2022', power: 1200 },
      { year: '2023', power: 4500 },
      { year: '2024', power: 18000 },
      { year: '2025', power: 75000 },
      { year: '2026', power: 135000 }, // NVIDIA Q4 $65.8B expected, 100 zettaflops global
    ]
  },
  robotics: {
    humanoidsProduced: 42000, // Atlas + Optimus + Unitree 20K target + Agility + Chinese manufacturers
    costPerUnit: 17500, // $ (decreasing: Unitree mass production driving costs down)
    autonomyLevel: 4.7, // 1-5 scale (Toyota deploying Agility Digit autonomously)
    keyPlayers: ["Boston Dynamics", "Tesla", "Figure", "1X", "UBTECH", "AGIBOT", "Unitree", "Agility", "Zoomlion"],
    production: 42000,
    cost: 17500,
    autonomy: 94.0,
  },
  nuclear: {
    fusionQ: 4.2, // NIF + China EAST progress
    plasmaTime: 1066, // EAST tokamak: 17+ minutes (1,066 seconds) - WORLD RECORD
    smrProjects: 90, // Active designs (growing)
    reactorsOnline: 443, // Global fission
    fusionInvestment: 10.5, // Billion $ (growing: new efficiency breakthroughs attracting capital)
  },
  quantum: {
    qubits: 175, // Logical qubits (Majorana qubit breakthrough Feb 16!)
    physicalQubits: 1121, // IBM Condor
    errorRate: 0.0001, // 0.01% (99.9% fidelity, Majorana qubits improving stability)
    volume: 1250, // Quantum Volume (doubling)
    leaders: ["Google", "IBM", "D-Wave", "Microsoft", "QuEra", "IonQ", "Quantinuum"],
  },
  details: {
    ai: {
      title: "Artificial Intelligence Evolution",
      description: "February 19, 2026: Claude Sonnet 4.6 released (Feb 17) — 1M context, matches Opus on OfficeQA, preferred over Opus 4.5 59% of the time. ARC-AGI-2: 60.4%. GLM-5 (China): 77.8% SWE-bench, first Chinese frontier model. Claude Sonnet 5 holds SWE-bench record at 82.1%.",
      history: [
        { year: "2020", event: "GPT-3 Release", metric: "175B Params" },
        { year: "2022", event: "ChatGPT Launch", metric: "RLHF Integration" },
        { year: "2023", event: "GPT-4 / Gemini", metric: "Multimodal SOTA" },
        { year: "2024", event: "Reasoning Models", metric: "o1 / Claude 3.5" },
        { year: "2025", event: "GPT-5.2 / Gemini 3 / Claude Opus 4.5", metric: "All exceed 75% SWE-bench" },
        { year: "2026", event: "Claude Sonnet 4.6 + GLM-5", metric: "82.1% SWE-bench, ARC-AGI 60.4%" },
      ],
      metrics: [
        { label: "Coding Leader", value: "Claude Sonnet 5 (82.1% SWE-bench)" },
        { label: "ARC-AGI-2 Leader", value: "Claude Sonnet 4.6 (60.4%)" },
        { label: "Chinese Frontier", value: "GLM-5 (77.8% SWE-bench)" },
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
      description: "February 19, 2026: NVIDIA Q4 FY2026 earnings Feb 25 — expected $65.8B revenue (+67% YoY), data center $59.9B. GPU market share: 85%. Global compute: 100 zettaflops. AMD Yotta-Scale roadmap targeting 10+ yottaflops.",
      history: [
        { year: "2020", event: "A100 Launch", metric: "312 TFLOPS" },
        { year: "2022", event: "H100 Release", metric: "4 PFLOPS" },
        { year: "2024", event: "Blackwell B200", metric: "20 PFLOPS" },
        { year: "2025", event: "GB200 NVL72", metric: "1.4 ExaFLOPS/rack" },
        { year: "2026", event: "100 Zettaflops Global", metric: "NVIDIA Q4: $65.8B expected" },
      ],
      metrics: [
        { label: "NVIDIA Q4 Revenue", value: "$65.8B expected (Feb 25)" },
        { label: "Data Center Revenue", value: "$59.9B (+17% QoQ)" },
        { label: "NVIDIA GPU Market Share", value: "85%" },
      ],
      chartData: {
        labels: ['2020', '2021', '2022', '2023', '2024', '2025', '2026'],
        datasets: [{
          label: 'Global AI Compute (ExaFLOPs)',
          data: [10, 35, 120, 450, 1800, 4500, 135000],
          borderColor: '#22d3ee',
          backgroundColor: 'rgba(34, 211, 238, 0.5)',
        }]
      }
    },
    robotics: {
      title: "Autonomous Robotics Deployment",
      description: "February 19, 2026: Toyota Canada deploys Agility Digit humanoids at Woodstock plant (Feb 18). Unitree targets 20,000 humanoid shipments in 2026 — China tightening grip on global robotics. Boston Dynamics Atlas at Hyundai. Market: $425M → $4.75B by 2032.",
      history: [
        { year: "2021", event: "Tesla Bot Announce", metric: "Concept" },
        { year: "2023", event: "Figure 01 Walk", metric: "Dynamic Gait" },
        { year: "2024", event: "Factory Pilots", metric: "BMW/Mercedes" },
        { year: "2025", event: "Mass Production", metric: "AGIBOT 5000+" },
        { year: "2026", event: "Toyota + Unitree 20K", metric: "42K units globally" },
      ],
      metrics: [
        { label: "Active Units", value: "42,000+" },
        { label: "Unitree 2026 Target", value: "20,000 humanoids" },
        { label: "Toyota Canada", value: "Agility Digit deployed (Feb 18)" },
      ],
      chartData: {
        labels: ['2021', '2022', '2023', '2024', '2025', '2026'],
        datasets: [{
          label: 'Humanoid Units Deployed',
          data: [50, 200, 1500, 8000, 25000, 42000],
          borderColor: '#22d3ee',
          backgroundColor: 'rgba(34, 211, 238, 0.5)',
        }]
      }
    },
    fusion: {
      title: "Nuclear Fusion Progress",
      description: "February 19, 2026: Scientists achieve breakthrough making fusion reactors up to a billion times more efficient by reducing plasma temperature requirements. EAST tokamak 17+ min record holds. Cumulative investment: $15.17B+ across 77+ companies. SMR projects growing to 90.",
      history: [
        { year: "2022", event: "NIF Ignition", metric: "Q > 1.0" },
        { year: "2023", event: "Repeated Ignition", metric: "Q = 1.9" },
        { year: "2024", event: "ITER Assembly", metric: "70% Complete" },
        { year: "2025", event: "NIF 4.1X Gain", metric: "Q = 4.1" },
        { year: "2026", event: "Efficiency Breakthrough", metric: "1B× more efficient (Feb)" },
      ],
      metrics: [
        { label: "Q-Factor Record", value: "4.2 (NIF + EAST)" },
        { label: "Efficiency Breakthrough", value: "Up to 1B× improvement" },
        { label: "Cumulative Investment", value: "$15.17B+ (77+ companies)" },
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
