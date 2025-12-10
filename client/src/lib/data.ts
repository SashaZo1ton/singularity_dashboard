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
  }
};
