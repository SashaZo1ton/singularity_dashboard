import type { MetricId } from "./sri";

/**
 * What each metric of the index was at earlier dates, with where that is
 * published. The history on the chart is computed from this file by the same
 * formula as today's index (see `reconstructIndex` in `./sri`).
 *
 * A record holds from its date until the next one: these metrics are "best so
 * far" figures. Nothing is entered for the time before the first record,
 * because nobody measured it; the formula turns that gap into a range.
 *
 * The last record must equal the metric's `current` (a test enforces it), so
 * whoever updates a value also extends its history.
 *
 * Benchmark records come from Epoch AI, "Capabilities & benchmarking",
 * https://epoch.ai/benchmarks, and chip data from its hardware and chip sales
 * pages, all under CC BY 4.0.
 */
export interface MetricHistory {
  /** Source of every record that does not name its own. */
  source: string;
  /** What a reader should know before trusting these values. */
  note: string;
  /** [date it became true or was published, value, own source], oldest first. */
  records: readonly (readonly [date: string, value: number, source?: string])[];
}

/** The last day the records below were checked against their sources. */
export const HISTORY_CHECKED_ON = "2026-12-27";

export const METRIC_HISTORY: Record<MetricId, MetricHistory> = {
  swe_bench_verified: {
    source: "https://www.swebench.com",
    note: "Records on the official leaderboard until September 2025, then figures the vendors reported themselves, which run higher. The benchmark appeared in October 2023.",
    records: [
      ["2023-10-10", 4.4],
      ["2024-04-02", 22.4],
      ["2024-05-09", 25.6],
      ["2024-06-12", 32.6],
      ["2024-06-17", 37.0],
      ["2024-06-28", 38.4],
      ["2024-07-21", 38.8],
      ["2024-08-20", 40.6],
      ["2024-08-24", 45.2],
      ["2024-09-24", 45.4],
      ["2024-10-22", 49.0],
      ["2024-10-28", 50.0],
      ["2024-10-29", 53.0],
      ["2024-11-08", 54.2],
      ["2024-12-02", 55.0],
      ["2024-12-08", 57.0],
      ["2024-12-13", 58.2],
      ["2024-12-21", 62.2],
      ["2025-01-10", 62.8],
      ["2025-01-17", 64.6],
      ["2025-03-16", 65.4],
      ["2025-04-15", 65.8],
      ["2025-04-30", 70.0],
      ["2025-05-15", 70.4],
      ["2025-05-19", 70.6],
      ["2025-05-22", 73.2],
      ["2025-06-03", 74.4],
      ["2025-06-12", 75.2],
      ["2025-08-04", 76.8],
      ["2025-09-28", 78.8],
      [
        "2025-11-24",
        80.9,
        "https://www.codesota.com/benchmarks/eval-cards/swe-bench-verified",
      ],
      [
        "2026-04-07",
        93.9,
        "https://www.codesota.com/benchmarks/eval-cards/swe-bench-verified",
      ],
      [
        "2026-06-09",
        95.5,
        "https://www.codesota.com/benchmarks/eval-cards/swe-bench-verified",
      ],
      [
        "2026-07-24",
        96.0,
        "https://www.codesota.com/benchmarks/eval-cards/swe-bench-verified",
      ],
    ],
  },
  arc_agi_2: {
    source: "https://epoch.ai/benchmarks",
    note: "Best scores collected by Epoch AI, by model release date. The first ones were measured after the benchmark appeared in 2025.",
    records: [
      ["2024-07-18", 0.0],
      ["2024-09-12", 0.8],
      ["2025-01-20", 1.3],
      ["2025-01-31", 3.0],
      ["2025-04-16", 6.5],
      ["2025-05-22", 8.6],
      ["2025-07-09", 16.0],
      ["2025-10-07", 18.3],
      ["2025-11-18", 31.1],
      ["2025-11-24", 37.6],
      ["2025-12-11", 54.2],
      ["2026-02-05", 69.2],
      ["2026-02-12", 84.6],
      ["2026-04-23", 85.0],
      ["2026-06-09", 89.2],
      ["2026-07-09", 92.5],
      ["2026-09-03", 95.0],
      ["2026-11-17", 95.8],
    ],
  },
  mmlu: {
    source: "https://github.com/hendrycks/test",
    note: "Published by the developers of each model. MMLU itself dates from 2020; GPT-2 was scored later.",
    records: [
      ["2019-02-14", 32.4],
      ["2020-05-28", 43.9],
      ["2021-12-08", 60],
      ["2022-03-15", 70],
      ["2022-10-20", 75.2, "https://arxiv.org/abs/2210.11416"],
      ["2023-03-14", 86.4, "https://github.com/openai/simple-evals"],
      ["2023-12-06", 90.0, "https://arxiv.org/abs/2312.11805"],
      ["2024-09-12", 90.8, "https://github.com/openai/simple-evals"],
      ["2024-12-17", 91.8, "https://github.com/openai/simple-evals"],
      ["2025-04-16", 93.3, "https://github.com/openai/simple-evals"],
    ],
  },
  gpqa_diamond: {
    source: "https://epoch.ai/benchmarks/gpqa-diamond",
    note: "Epoch AI's own runs, by model release date. Guessing scores 25%, so the index gives some credit for nothing here.",
    records: [
      ["2023-03-14", 35.7],
      ["2023-11-06", 42.4],
      ["2024-02-29", 47.2],
      ["2024-05-13", 48.9],
      ["2024-06-20", 54.0],
      ["2024-09-12", 62.4],
      ["2024-12-17", 76.8],
      ["2025-01-31", 77.0],
      ["2025-02-24", 78.5],
      ["2025-03-25", 83.8],
      ["2025-06-05", 84.8],
      ["2025-06-17", 85.3],
      ["2025-07-09", 87.0],
      ["2025-11-13", 87.6],
      ["2025-11-18", 92.6],
      ["2026-02-19", 94.4],
      ["2026-03-05", 94.6],
      ["2026-08-13", 94.8],
      ["2026-09-02", 95.4],
      ["2026-09-03", 95.8],
      ["2026-10-13", 96.4],
      ["2026-11-10", 96.5],
      ["2026-11-12", 96.8],
    ],
  },
  osworld_2: {
    source: "https://epoch.ai/benchmarks",
    note: "Starts in 2026. Nothing earlier was measured.",
    records: [
      ["2026-02-17", 9.3],
      ["2026-04-16", 18.2],
      ["2026-05-28", 20.6],
      ["2026-07-09", 27.3],
      ["2026-07-24", 31.4],
    ],
  },
  remote_labor_index: {
    source: "https://epoch.ai/benchmarks",
    note: "Starts in 2025. Nothing earlier was measured.",
    records: [
      ["2025-06-05", 0.8],
      ["2025-08-07", 1.7],
      ["2025-09-29", 2.1],
      ["2025-11-24", 3.8],
      ["2026-02-05", 4.2],
      ["2026-04-23", 6.2],
      ["2026-05-28", 8.3],
      ["2026-06-09", 15.8],
      ["2026-09-01", 17.9],
      ["2026-09-03", 20.8],
      ["2026-09-22", 21.2],
      ["2026-11-09", 41.3],
    ],
  },
  ai_chip_price: {
    source: "https://epoch.ai/data/ai-chip-sales",
    note: "Epoch AI's present-day price estimates for the V100, A100, H100, B200 and R200. The V100 has no 8-bit rate, so its 16-bit rate is used.",
    records: [
      ["2017-07-01", 92000, "https://epoch.ai/data/machine-learning-hardware"],
      ["2020-11-16", 19231],
      ["2022-09-20", 12633],
      ["2025-02-15", 7400],
      ["2026-09-30", 4286],
    ],
  },
  global_ai_compute: {
    source: "https://epoch.ai/data/ai-chip-sales",
    note: "Epoch AI's chip sales in H100 equivalents at 1,979 TFLOP/s. Before 2022 only Nvidia was counted, and the total is doubled as a rough allowance for the rest; it adds less than 0.1% of the target.",
    records: [
      ["2020-01-01", 132, "https://epoch.ai/data/machine-learning-hardware"],
      ["2021-01-01", 360, "https://epoch.ai/data/machine-learning-hardware"],
      ["2022-01-01", 844, "https://epoch.ai/data/machine-learning-hardware"],
      ["2022-03-31", 976],
      ["2022-06-30", 1118],
      ["2022-09-30", 1265],
      ["2022-12-31", 1445],
      ["2023-03-31", 1677],
      ["2023-06-30", 2164],
      ["2023-09-30", 2948],
      ["2023-12-31", 4010],
      ["2024-03-31", 5652],
      ["2024-06-30", 7702],
      ["2024-09-30", 10299],
      ["2024-12-31", 14131],
      ["2025-03-31", 19232],
      ["2025-06-30", 25058],
      ["2025-09-30", 32433],
      ["2025-12-31", 41172],
      ["2026-03-31", 51063],
      ["2026-06-30", 62600],
    ],
  },
  humanoid_units_deployed: {
    source:
      "https://counterpointresearch.com/en/insights/global-humanoid-robot-shipments-top-16000-units-in-q3-2026-as-service",
    note: "The 2024 figure is an upper limit: the source says fewer than 2,000. Before that nobody published a count.",
    records: [
      [
        "2024-12-31",
        2000,
        "https://www.automation.com/article/humanoid-robot-production-surged-tenfold-2025-commercial-deployments-remain-limited",
      ],
      ["2025-12-31", 16000],
      ["2026-09-30", 54000],
    ],
  },
  humanoid_unit_cost: {
    source:
      "https://theresarobotforthat.com/wp-content/uploads/2026/12/TARFT-Verified-Price-Deployment-Table-2026-12.pdf",
    note: "Unitree H1 in 2023, then the smaller Unitree G1, so part of the 2024 fall is a change of model. The day of the last price cut is not known.",
    records: [
      [
        "2023-12-29",
        90000,
        "https://newatlas.com/robotics/unitree-h1-humanoid-bipedal-robot",
      ],
      [
        "2024-05-13",
        16000,
        "https://www.therobotreport.com/unitree-robotics-unveils-g1-humanoid-for-16k/",
      ],
      ["2026-11-28", 13500],
    ],
  },
  behavior_1k: {
    source: "https://robot-learning-collective.github.io/behavior-1k-2026/",
    note: "Two yearly contests. Nothing earlier was measured on the same hidden test.",
    records: [
      ["2025-11-14", 12.4],
      ["2026-11-14", 48.2],
    ],
  },
  logical_qubits: {
    source: "https://arxiv.org/abs/2602.22211",
    note: "Error-corrected logical qubits. The 12 from 2024 discarded failed runs.",
    records: [
      ["2021-07-15", 1, "https://arxiv.org/abs/2107.07505"],
      ["2024-09-10", 12, "https://arxiv.org/abs/2409.04628"],
      ["2026-02-25", 48],
    ],
  },
  quantum_error_rate: {
    source: "https://arxiv.org/abs/2510.17286",
    note: "Lowest published two-qubit gate error at each date.",
    records: [
      ["2016-08-05", 0.001, "https://doi.org/10.1103/PhysRevLett.117.060504"],
      ["2021-05-12", 0.0006, "https://arxiv.org/abs/2105.05828"],
      ["2024-07-10", 0.0003, "https://arxiv.org/abs/2407.07694"],
      ["2025-10-20", 0.000084],
    ],
  },
  quantum_volume: {
    source: "https://en.wikipedia.org/wiki/Quantum_volume",
    note: "Some steps between these records are left out. They do not change the index: everything before 2025 is under 1% of the target.",
    records: [
      ["2020-01-08", 32],
      ["2020-06-18", 64],
      ["2021-03-01", 512],
      ["2021-12-29", 2048],
      ["2022-09-27", 8192],
      ["2023-06-30", 524288],
      ["2024-04-16", 1048576],
      ["2024-08-01", 2097152],
      ["2025-05-13", 8388608],
      [
        "2025-09-18",
        33554432,
        "https://quantumcomputingreport.com/quantinuum-achieves-quantum-volume-of-2%C2%B2%E2%81%B5-on-system-model-h2/",
      ],
    ],
  },
  fusion_q_factor: {
    source: "https://lmf.llnl.gov/science/achieving-fusion-ignition",
    note: "Target gain of the best National Ignition Facility shot so far.",
    records: [
      ["2021-02-01", 0.09],
      ["2021-08-08", 0.69],
      ["2022-12-05", 1.54],
      ["2023-07-30", 1.89],
      ["2024-02-12", 2.36],
      ["2025-04-07", 4.13],
    ],
  },
  plasma_confinement: {
    source:
      "https://www.cea.fr/english/Pages/News/nuclear-fusion-CEA-WEST-tokamak-sets-new-world-record.aspx",
    note: "Longest high-temperature plasma in a tokamak: Tore Supra, then EAST and WEST.",
    records: [
      [
        "2003-12-04",
        390,
        "https://irfm.cea.fr/en/iter-a-unique-machine/longer-discharge-times/",
      ],
      [
        "2021-12-30",
        1056,
        "https://english.hf.cas.cn/nr/rn/202112/t20211231_295497.html",
      ],
      [
        "2025-01-20",
        1066,
        "https://physicsworld.com/a/chinas-experimental-advanced-superconducting-tokamak-smashes-fusion-confinement-record/",
      ],
      [
        "2025-02-12",
        1337,
        "https://cea.fr/english/Pages/News/nuclear-fusion-west-beats-the-world-record-for-plasma-duration.aspx",
      ],
      ["2026-12-10", 2322],
    ],
  },
  fusion_investment: {
    source:
      "https://world-nuclear-news.org/articles/fusion-industry-raised-usd45-billion-over-past-year-report-says",
    note: "Totals from the Fusion Industry Association's yearly report, first published in 2021.",
    records: [
      [
        "2021-10-28",
        1.87,
        "https://physicsworld.com/a/fusion-industry-predicts-electricity-generation-by-the-2030s/",
      ],
      [
        "2022-07-14",
        4.8,
        "https://world-nuclear-news.org/articles/commercial-fusion-funding-sees-sharp-rise,-industr",
      ],
      [
        "2023-07-13",
        6.21,
        "https://world-nuclear-news.org/Articles/Investment-in-fusion-up-27-year-on-year-says-FIA",
      ],
      [
        "2024-07-17",
        7.1,
        "https://world-nuclear-news.org/articles/funding-and-jobs-growing-fast-in-fusion,-says-key",
      ],
      [
        "2025-07-22",
        9.77,
        "https://energy.unimelb.edu.au/__data/assets/pdf_file/0010/5512726/2025-Global-Fusion-Industry-Report.pdf",
      ],
      ["2026-07-14", 14.24],
    ],
  },
};
