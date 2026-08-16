### GPQA Diamond source review — 2026-08-16

- Epoch AI publishes benchmark methodology and a visual hub, but no stable public score endpoint was confirmed in this review.
- The original GPQA repository provides the dataset, not a canonical cross-model leaderboard.
- Decision: keep GPQA Diamond manual-only until a reproducible official results API or versioned data export is confirmed.

### Fusion investment source review — 2026-08-16

- Primary source: https://www.fusionindustryassociation.org/fusion-industry-attracts-record-annual-funding-of-4-48bn-raising-total-to-14-24bn/
- FIA reports $4.48B raised in the 12 months to July 2026 and cumulative private fusion investment of $14.24B since 2021.
- Dashboard update: fusion_investment set to 14.24 $B; HUD label synchronized.
- Methodology clarification: NIF target gain and plasma duration are presented separately; target-chamber gain is not whole-plant net-energy or a commercial threshold.

### Observed SRI baseline — 2026-08-16

- First recorded snapshot: SRI 53.8 ±3.1, data quality 30%, 1 automated metric.
- The historical chart now has an auditable observed baseline; it will gain one upserted observation per active daily update run.

### Quantum Volume source review — 2026-08-16

- Primary source: https://www.quantinuum.com/blog/quantum-volume-milestone
- Quantinuum reported System Model H2 Quantum Volume of 2^23 = 8,388,608 on 2025-05-12.
- Existing SRI value is 1,500 and requires a manual review because QV is a vendor-specific benchmark; do not overwrite without reconciling the dashboard scaling and threshold semantics.
- Manual update applied: quantum_volume 1,500 → 8,388,608; threshold recalibrated to 10,000,000 to retain meaningful progress scaling.
- Source reference added to SRI ledger: Quantinuum System Model H2, reported 2025-05-12.

### Unitree G1 unit-cost source review — 2026-08-16

- Primary source: https://shop.unitree.com/products/unitree-g1
- Official base list price: US$13,500, excluding tax and shipping.
- Applied manual update: humanoid_unit_cost 15,000 → 13,500. This is a Unitree G1 per-model proxy, not a blended fleet-cost series.

### EAST plasma-confinement source review — 2026-08-16

- Primary source: Chinese Academy of Sciences, 2025-01-21: https://english.cas.cn/newsroom/cas_media/202501/t20250121_899052.shtml
- EAST maintained steady-state high-confinement plasma for 1,066 seconds on 2025-01-20. Source describes a plasma-duration record, not a commercial energy-gain measure.

### LLNL NIF target-gain source review — 2026-08-16

- Primary source: LLNL FY2025 NIF Annual Report: https://annual.llnl.gov/fy-2025/national-ignition-facility-2025
- On 2025-04-07, NIF produced 8.6 MJ from 2.08 MJ delivered to the target; record target gain was 4.13. This is target gain, not whole-facility net energy.
