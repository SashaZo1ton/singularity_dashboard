export const SINGULARITY_DATA = {
  countdown: {
    targetDate: "2045-01-01T00:00:00",
    sri: 42.8, // Singularity Readiness Index
    acceleration: [12, 15, 18, 24, 32, 45, 58, 72, 85, 94, 110, 145] // Last 12 months growth
  },
  aiProgress: {
    mmlu: 89.5,
    gpqa: 72.3,
    reasoning: 94.1,
    multimodal: 88.7,
    emergent: 65.2,
    sotaSpeed: "2.4 days/model",
    radarData: [
      { subject: 'Reasoning', A: 120, fullMark: 150 },
      { subject: 'Coding', A: 98, fullMark: 150 },
      { subject: 'Creativity', A: 86, fullMark: 150 },
      { subject: 'Context', A: 99, fullMark: 150 },
      { subject: 'Math', A: 85, fullMark: 150 },
      { subject: 'Language', A: 65, fullMark: 150 },
    ]
  },
  compute: {
    flopCost: 1500, // $ per 1e24 FLOPs
    globalGpu: {
      nvidia: 85,
      amd: 10,
      china: 5
    },
    clusters: [
      { id: 1, name: "US-East-1", heat: 95 },
      { id: 2, name: "EU-West", heat: 65 },
      { id: 3, name: "APAC-1", heat: 80 },
      { id: 4, name: "US-West", heat: 90 },
    ]
  },
  robotics: {
    production: 12500, // units/month
    cost: 18500, // $ per unit
    autonomy: 78.4, // %
    operations: ["Assembly", "Logistics", "Surgery", "Rescue"]
  },
  science: {
    molecules: 1450, // per month
    labsIndex: 62.1,
    engineeringSpeed: "14x"
  },
  governance: {
    riskIndex: {
      bio: 45,
      cyber: 88,
      safety: 62
    },
    investments: [
      { country: "USA", amount: 450 },
      { country: "China", amount: 380 },
      { country: "EU", amount: 120 },
      { country: "Other", amount: 80 }
    ]
  }
};
