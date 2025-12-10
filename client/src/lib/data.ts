export const SINGULARITY_DATA = {
  countdown: {
    // Metaculus consensus for "Weak AGI" is around early 2026, Strong AGI ~2027-2028
    // Setting target to a conservative Strong AGI estimate
    targetDate: "2027-06-01T00:00:00", 
    sri: 68.4, // Singularity Readiness Index (Increased based on recent acceleration)
    acceleration: [100, 140, 210, 350, 580, 920, 1450, 2300, 3800, 6100, 9500, 15000] // Exponential growth curve
  },
  aiProgress: {
    mmlu: 90.4, // Claude 3.5 Sonnet / GPT-4o level
    gpqa: 67.2, // Claude 3.5 Sonnet (Diamond)
    reasoning: 96.5, // Internal benchmarks for o1/Sonnet
    multimodal: 92.1, // GPT-4o vision capabilities
    emergent: 78.3, // Agentic behaviors
    sotaSpeed: "14 days/model", // Frequency of major releases/updates
    radarData: [
      { subject: 'Reasoning', A: 145, fullMark: 150 }, // Near human expert
      { subject: 'Coding', A: 148, fullMark: 150 }, // Superhuman
      { subject: 'Creativity', A: 130, fullMark: 150 },
      { subject: 'Context', A: 140, fullMark: 150 }, // 1M+ context windows
      { subject: 'Math', A: 135, fullMark: 150 },
      { subject: 'Language', A: 142, fullMark: 150 },
    ]
  },
  compute: {
    flopCost: 450, // $ per 1e24 FLOPs (Dropping fast)
    globalGpu: {
      nvidia: 92, // Dominant market share
      amd: 5,
      china: 3 // Domestic chips (Huawei Ascend etc)
    },
    clusters: [
      { id: 1, name: "xAI Colossus", heat: 98, desc: "200k H100/H200" },
      { id: 2, name: "Meta Llama", heat: 92, desc: ">100k H100" },
      { id: 3, name: "Google TPU Pod", heat: 88, desc: "v5p Superpod" },
      { id: 4, name: "Microsoft Eagle", heat: 85, desc: "ND H100 v5" },
    ]
  },
  robotics: {
    production: 2500, // Estimated pilot units (Tesla/Figure)
    cost: 25000, // Target price $20k-$30k
    autonomy: 65.2, // Still needs teleop for complex tasks
    operations: ["BMW Factory", "Tesla Line", "Logistics", "Home Care"]
  },
  science: {
    molecules: 120000, // AlphaFold 3 / GNoME scale
    labsIndex: 74.5,
    engineeringSpeed: "25x"
  },
  governance: {
    riskIndex: {
      bio: 55, // Rising concern with accessible bio-models
      cyber: 92, // Critical risk (AI offensive cyber)
      safety: 45 // Safety research lagging behind capabilities
    },
    investments: [
      { country: "USA", amount: 850 }, // Billions (Private + Public)
      { country: "China", amount: 420 },
      { country: "EU", amount: 150 },
      { country: "Middle East", amount: 200 } // Growing fast (UAE/Saudi)
    ]
  }
};
