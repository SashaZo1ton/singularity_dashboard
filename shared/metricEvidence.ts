import type { MetricId } from "./sri";

/**
 * Where each metric's value came from, and whether that evidence is recent.
 *
 * Last full review: 2026-12-27. `sourceDate` must equal the metric's
 * `verifiedAt` in `./sri` (a test enforces it), so a value cannot be re-dated
 * without someone also saying what the new date rests on.
 *
 * `no-fresh-data` is an answer, not a gap. It means the review looked and found
 * nothing published inside the 60-day window that supports the value. Those
 * metrics keep their old date, so the index goes on trusting them less.
 */
export const EVIDENCE_REVIEWED_ON = "2026-12-27";

export interface MetricEvidence {
  status: "confirmed" | "no-fresh-data";
  /** ISO date of the evidence, not the day someone looked at it. */
  sourceDate: string;
  /** Null only when no publisher supports the value at all. */
  source: { title: string; url: string } | null;
  note: string;
  /** A limitation every visitor should see, not only those who open the note. */
  caveat?: string;
}

/**
 * Shown next to the trend, because someone who saw the index before the change
 * will find a lower number now. Remove it once that is old news.
 */
export const INDEX_REVISION_NOTE =
  "Until December 2026 this index read 56.3%. It is lower now because its inputs changed; technology did not move backwards. Three targets that had already been met were raised (56.3% to 52.6%). Then four figures nobody published were replaced with public ones, and a fifth, GPU Market Maturity, was removed (52.6% to 46.4%). The history on the chart has been recalculated with the same inputs from dated public sources, so figures published before that cannot be compared with it.";

export const METRIC_EVIDENCE: Record<MetricId, MetricEvidence> = {
  swe_bench_verified: {
    status: "confirmed",
    sourceDate: "2026-12-19",
    source: {
      title: "Claude Opus 5 system card, via the CodeSOTA snapshot",
      url: "https://www.codesota.com/benchmarks/eval-cards/swe-bench-verified",
    },
    note: "Vendor-reported in July 2026 and still the highest published score in the December snapshot. The system card's own table was not read directly. Independent runs are far lower (83.47%), and the benchmark's official data file stops in February 2026 at 79.2%. The threshold is the full 100%, raised from 95% in December 2026 because this value had passed it. The benchmark itself is worn out: OpenAI stopped using it in February 2026 after finding broken tests and training contamination, so the last few points say little about skill.",
  },
  arc_agi_2: {
    status: "confirmed",
    sourceDate: "2026-12-27",
    source: {
      title: "ARC Prize leaderboard",
      url: "https://arcprize.org/leaderboard",
    },
    note: "Best semi-private score: GPT-6.2 Astra and GPT-6.3 Astra, both 95.8%. The threshold is 100%, raised from 95% in December 2026 because this score had passed it: ARC Prize kept only tasks that at least two people solved, so a human panel scores 100%.",
  },
  mmlu: {
    status: "no-fresh-data",
    sourceDate: "2025-04-16",
    source: {
      title: "OpenAI simple-evals (o3-high)",
      url: "https://github.com/openai/simple-evals",
    },
    note: "Frontier labs have stopped reporting MMLU. The previous value, 96.8%, matched no published result; 93.3% is the highest one found.",
  },
  gpqa_diamond: {
    status: "confirmed",
    sourceDate: "2026-12-27",
    source: {
      title: "Epoch AI Benchmarking Hub",
      url: "https://epoch.ai/benchmarks/gpqa-diamond",
    },
    note: "Epoch AI's own run of GPT-6.2 Astra. OpenAI reports 97.0% for the same model.",
  },
  osworld_2: {
    status: "no-fresh-data",
    sourceDate: "2026-07-24",
    source: {
      title: "Epoch AI Benchmarking Hub (OSWorld 2.0)",
      url: "https://osworld-v2.xlang.ai/",
    },
    note: "Claude Opus 5 at maximum effort finishes 31.4% of 108 long computer tasks in full. The newest model in Epoch AI's file dates from July 2026, so newer models may already score higher. Replaced Multimodal Understanding in December 2026, a figure nobody published.",
  },
  remote_labor_index: {
    status: "confirmed",
    sourceDate: "2026-11-18",
    source: {
      title: "Remote Labor Index (Scale Labs and CAIS), via Epoch AI",
      url: "https://epoch.ai/benchmarks",
    },
    note: "Claude Fable 5.2 completes 41.3% of freelance projects at professional quality; the next model scores 23.3%. Dated by the newest model in the file. Replaced Training Speed in December 2026, because labs do not disclose iteration time.",
  },
  ai_chip_price: {
    status: "confirmed",
    sourceDate: "2026-12-23",
    source: {
      title: "Epoch AI chip sales data",
      url: "https://epoch.ai/data/ai-chip-sales",
    },
    note: "Nvidia R200 (Vera Rubin): an estimated $75,000 for 17.5 PFLOP/s of 8-bit compute. The $1,000 target pairs two round numbers, a $1,000 computer and 10^15 FLOP/s, which Joseph Carlsmith's 2020 report judged more likely than not enough to match a human brain. Google and Amazon chips can be cheaper per PFLOP/s but are left out because those companies mainly build them for their own clouds. Replaced FLOP Cost in December 2026, whose unit and source could not be established.",
    caveat:
      "The price is Epoch AI's estimate, not an Nvidia list price. The $1,000 target was chosen by this project; nobody has published one.",
  },
  global_ai_compute: {
    status: "confirmed",
    sourceDate: "2026-12-23",
    source: {
      title: "Epoch AI, AI chip sales",
      url: "https://epoch.ai/data/ai-chip-sales",
    },
    note: "31.6 million H100 equivalents sold by the end of Q2 2026, the last quarter with every designer reported, converted at Epoch's 1,979 TFLOP/s (FP8) per H100. This is peak rate, not use.",
  },
  humanoid_units_deployed: {
    status: "confirmed",
    sourceDate: "2026-12-03",
    source: {
      title: "Counterpoint Research, Q3 2026 humanoid shipments",
      url: "https://counterpointresearch.com/en/insights/global-humanoid-robot-shipments-top-16000-units-in-q3-2026-as-service",
    },
    note: "Sum of two Counterpoint figures: about 16,000 installed in 2025 and over 38,000 shipped in January-September 2026. Shipped is not the same as in service, and earlier years are not counted.",
  },
  humanoid_unit_cost: {
    status: "confirmed",
    sourceDate: "2026-12-03",
    source: {
      title: "Verified price table, December 2026 (Unitree store prices)",
      url: "https://theresarobotforthat.com/wp-content/uploads/2026/12/TARFT-Verified-Price-Deployment-Table-2026-12.pdf",
    },
    note: "Unitree G1, the model this dashboard already used as its reference. The smaller Unitree R1 AIR sells for $4,900, which would already meet the threshold.",
  },
  behavior_1k: {
    status: "confirmed",
    sourceDate: "2026-11-14",
    source: {
      title: "BEHAVIOR-1K Challenge 2026 standings",
      url: "https://robot-learning-collective.github.io/behavior-1k-2026/",
    },
    note: "Huawei Noah's team completed 48.2% of tasks in full on the organisers' hidden test, against a previous best of about 12%. Read from a standings page kept by another participant. Replaced Autonomy Level in December 2026, this project's own 1-5 rating.",
    caveat: "Scored in a simulator, not on physical robots.",
  },
  logical_qubits: {
    status: "no-fresh-data",
    sourceDate: "2026-02-25",
    source: {
      title: "Quantinuum Helios, arXiv:2602.22211",
      url: "https://arxiv.org/abs/2602.22211",
    },
    note: "48 error-corrected logical qubits. QuEra and Quantinuum have shown 94 to 96 with error detection only, which is why 96 is not used. The previous value, 200, matches no demonstration found: in November 2026 Quantinuum still listed 100 as a 2027 goal.",
  },
  quantum_error_rate: {
    status: "no-fresh-data",
    sourceDate: "2025-10-20",
    source: {
      title: "Trapped-ion two-qubit gates, arXiv:2510.17286",
      url: "https://arxiv.org/abs/2510.17286",
    },
    note: "Best physical two-qubit gate error found. Quantinuum's October 2026 logical error rate, about 0.000005, is a different quantity and would already meet the threshold.",
  },
  quantum_volume: {
    status: "no-fresh-data",
    sourceDate: "2025-09-18",
    source: {
      title: "Quantinuum H2 reaches quantum volume 2^25",
      url: "https://quantumcomputingreport.com/quantinuum-achieves-quantum-volume-of-2%C2%B2%E2%81%B5-on-system-model-h2/",
    },
    note: "No newer record found. The previous value, 1500, was wrong, and so was the threshold of 10,000 that went with it. The threshold is 1,000,000,000, raised from 10,000,000 in December 2026 because this record had passed that too. No one publishes a target: this one is a judgement, about a year and a half ahead of the record at the tenfold yearly growth Quantinuum set as its goal in 2020.",
  },
  fusion_q_factor: {
    status: "confirmed",
    sourceDate: "2026-11-19",
    source: {
      title: "LLNL, Achieving Fusion Ignition",
      url: "https://lmf.llnl.gov/science/achieving-fusion-ignition",
    },
    note: "Target gain from the April 2025 NIF shot, still the record on a page updated in November 2026. It counts laser energy on target, not energy drawn from the grid.",
  },
  plasma_confinement: {
    status: "confirmed",
    sourceDate: "2026-12-11",
    source: {
      title: "CEA, WEST tokamak sets a new world record",
      url: "https://www.cea.fr/english/Pages/News/nuclear-fusion-CEA-WEST-tokamak-sets-new-world-record.aspx",
    },
    note: "Energy Singularity claimed 11,339 seconds on HH70 on 8 December 2026, in a cooler plasma and without independent review, so it is not used.",
  },
  fusion_investment: {
    status: "no-fresh-data",
    sourceDate: "2026-07-14",
    source: {
      title:
        "Fusion Industry Association annual report, via World Nuclear News",
      url: "https://world-nuclear-news.org/articles/fusion-industry-raised-usd45-billion-over-past-year-report-says",
    },
    note: "An annual figure: $14.24 billion in the July 2026 edition. The next edition is the next chance to refresh it.",
  },
};

/** Metrics whose last review found no recent supporting source. */
export function getMetricsWithoutFreshData(): MetricId[] {
  return (Object.keys(METRIC_EVIDENCE) as MetricId[]).filter(
    id => METRIC_EVIDENCE[id].status === "no-fresh-data"
  );
}
