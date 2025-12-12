export const SINGULARITY_DATA = {
  countdown: {
    targetDate: "2027-06-15T00:00:00", // Metaculus Strong AGI consensus
    sri: 72.4, // Singularity Readiness Index (Updated)
    acceleration: [100, 140, 210, 350, 580, 920, 1450, 2300, 3800, 6100, 9500, 15000]
  },
  ai: {
    mmlu: 92.5, // GPT-5 / Claude 4 est.
    gpqa: 74.1,
    reasoning: 98.2,
    coding: 96.5,
    creativity: 88.0,
    context: 95.0,
    math: 94.5,
    multimodal: 93.0,
    sotaModel: "GPT-4o / Claude 3.5",
    trainingSpeed: 12, // days per model iteration
    radarData: [
      { subject: 'Reasoning', A: 145, fullMark: 150 },
      { subject: 'Coding', A: 148, fullMark: 150 },
      { subject: 'Creativity', A: 130, fullMark: 150 },
      { subject: 'Context', A: 140, fullMark: 150 },
      { subject: 'Math', A: 135, fullMark: 150 },
      { subject: 'Language', A: 142, fullMark: 150 },
    ]
  },
  compute: {
    flopCost: 380, // $ per PetaFLOP (dropping)
    nvidiaShare: 94,
    topClusters: [
      { name: "xAI Colossus", size: 200000, type: "H100/H200", heat: 98 },
      { name: "Meta Llama", size: 120000, type: "H100", heat: 92 },
      { name: "Google TPU v6", size: 90000, type: "TPU", heat: 88 },
      { name: "Microsoft Eagle", size: 85000, type: "H100", heat: 85 },
    ],
    growthCurve: [
      { year: '2020', power: 100 },
      { year: '2021', power: 350 },
      { year: '2022', power: 1200 },
      { year: '2023', power: 4500 },
      { year: '2024', power: 18000 },
      { year: '2025', power: 75000 }, // Exponential growth
    ]
  },
  robotics: {
    humanoidsProduced: 12500, // Pilot lines active
    costPerUnit: 28000, // $
    autonomyLevel: 4, // 1-5 scale
    keyPlayers: ["Tesla", "Figure", "Unitree", "Boston Dynamics"],
    production: 12500,
    cost: 28000,
    autonomy: 78.5,
  },
  nuclear: {
    fusionQ: 1.8, // NIF records
    plasmaTime: 1056, // EAST record seconds
    smrProjects: 74, // Active designs
    reactorsOnline: 440, // Global fission
    fusionInvestment: 6.2, // Billion $
  },
  quantum: {
    qubits: 133, // Logical qubits (error corrected focus)
    physicalQubits: 1121, // Condor etc
    errorRate: 0.001, // 0.1%
    volume: 512, // Quantum Volume
    leaders: ["IBM", "Google", "QuEra", "IonQ"],
  },
  details: {
    ai: {
      title: "Artificial Intelligence Evolution",
      description: "Exponential growth in model capabilities and efficiency.",
      history: [
        { year: "2020", event: "GPT-3 Release", metric: "175B Params" },
        { year: "2022", event: "ChatGPT Launch", metric: "RLHF Integration" },
        { year: "2023", event: "GPT-4 / Gemini", metric: "Multimodal SOTA" },
        { year: "2024", event: "Reasoning Models", metric: "CoT Scaling" },
        { year: "2025", event: "Agentic Systems", metric: "Autonomous Action" },
      ],
      metrics: [
        { label: "Training Compute", value: "10^26 FLOPs" },
        { label: "Active Users", value: "2.5B+" },
        { label: "Global GDP Impact", value: "$4.2T" },
      ],
      chartData: {
        labels: ['2020', '2021', '2022', '2023', '2024', '2025'],
        datasets: [{
          label: 'MMLU Benchmark Score',
          data: [43.4, 57.6, 75.2, 86.4, 92.5, 95.1],
          borderColor: '#22d3ee',
          backgroundColor: 'rgba(34, 211, 238, 0.1)',
        }]
      }
    },
    compute: {
      title: "Global Compute Infrastructure",
      description: "The physical substrate of the intelligence explosion.",
      history: [
        { year: "2020", event: "A100 Launch", metric: "312 TFLOPS" },
        { year: "2022", event: "H100 Release", metric: "4 PFLOPS" },
        { year: "2024", event: "Blackwell B200", metric: "20 PFLOPS" },
        { year: "2025", event: "Rubin Architecture", metric: "Next-Gen Scale" },
      ],
      metrics: [
        { label: "Total FLOPs", value: "500 Zetta" },
        { label: "Energy Usage", value: "850 TWh" },
        { label: "Chip Density", value: "2nm Node" },
      ],
      chartData: {
        labels: ['2020', '2021', '2022', '2023', '2024', '2025'],
        datasets: [{
          label: 'Global AI Compute (ZettaFLOPs)',
          data: [10, 35, 120, 450, 1800, 7500],
          borderColor: '#22d3ee',
          backgroundColor: 'rgba(34, 211, 238, 0.5)',
        }]
      }
    },
    robotics: {
      title: "Autonomous Robotics Deployment",
      description: "Integration of AI into physical humanoid forms.",
      history: [
        { year: "2021", event: "Tesla Bot Announce", metric: "Concept" },
        { year: "2023", event: "Figure 01 Walk", metric: "Dynamic Gait" },
        { year: "2024", event: "Factory Pilots", metric: "BMW/Mercedes" },
        { year: "2025", event: "Consumer Beta", metric: "Home Helpers" },
      ],
      metrics: [
        { label: "Active Units", value: "12,500" },
        { label: "Cost Reduction", value: "-40% YoY" },
        { label: "Safety Rating", value: "ISO 13482" },
      ],
      chartData: {
        labels: ['2021', '2022', '2023', '2024', '2025'],
        datasets: [{
          label: 'Humanoid Units Deployed',
          data: [50, 200, 1500, 4800, 12500],
          borderColor: '#22d3ee',
          backgroundColor: 'rgba(34, 211, 238, 0.5)',
        }]
      }
    },
    fusion: {
      title: "Nuclear Fusion Progress",
      description: "The path to unlimited clean energy for compute.",
      history: [
        { year: "2022", event: "NIF Ignition", metric: "Q > 1.0" },
        { year: "2023", event: "Repeated Ignition", metric: "Q = 1.9" },
        { year: "2024", event: "ITER Assembly", metric: "Milestone" },
        { year: "2025", event: "Commercial Pilots", metric: "Helion/CFS" },
      ],
      metrics: [
        { label: "Q-Factor Record", value: "1.8" },
        { label: "Plasma Duration", value: "1056s" },
        { label: "Grid Target", value: "2032" },
      ],
      chartData: {
        labels: ['2014', '2021', '2022', '2023', '2024', '2025'],
        datasets: [{
          label: 'Fusion Energy Gain (Q)',
          data: [0.0001, 0.7, 1.35, 1.9, 1.8, 2.1],
          borderColor: '#22d3ee',
          backgroundColor: 'rgba(34, 211, 238, 0.1)',
        }]
      }
    }
  }
};
