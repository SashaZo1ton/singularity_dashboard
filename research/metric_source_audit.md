# Metric source audit — 2026-08-16

Probe result: all four candidate automated sources remain disabled because extraction was not reliable.

- SWE-bench candidate https://www.swebench.com/verified.json returned HTTP 404.
- ARC Prize official leaderboard https://arcprize.org/leaderboard is dynamic; the existing static-page regex did not match.
- Epoch AI GPQA page https://epoch.ai/benchmarks/gpqa-diamond is dynamic; the existing regex did not match.
- Epoch AI hardware page https://epoch.ai/data/machine-learning-hardware documents the CSV https://epoch.ai/data/ml_hardware.csv. It exposes price and performance columns, but project-specific $/PetaFLOP needs a reviewed derivation before ingestion.

Decision: preserve verified:false for all candidate sources and retain the UI freshness badge rather than ingesting unvalidated values.

## Official-source check — 2026-08-16

- SWE-bench Verified official leaderboard: https://www.swebench.com/verified.html. The human-validated benchmark consists of 500 instances; the rendered page does not expose the candidate `/verified.json` endpoint as a documented public API, so it remains unverified for automated ingestion.
- ARC-AGI-2 official page: https://arcprize.org/arc-agi/2. It documents the 85% target and public/semi-private/private evaluation sets, but no stable public leaderboard value endpoint; it remains manual-only until such an endpoint exists.
- Epoch AI SWE-bench methodology: https://epoch.ai/benchmarks/swe-bench-verified. It describes a 484-sample evaluation variant and versioned methodology, but the page is prose rather than a stable numeric API.
- Epoch AI Machine Learning Hardware: https://epoch.ai/data/machine-learning-hardware. It documents official CSV availability at `https://epoch.ai/data/ml_hardware.csv`, updated 2026-08-13, and its CC BY 4.0 terms. It can support a future explicitly documented cost-per-performance calculation, but must not replace the $/PetaFLOP metric without a defined, reviewable derivation.

### Probe run — 2026-08-16

`pnpm metrics:probe` checked four candidate sources and accepted none: SWE-bench `verified.json` returned HTTP 404; ARC Prize, Epoch AI Benchmarking Hub and Epoch AI Machine Learning Hardware returned HTTP 200 but their current client-rendered pages did not match the configured extractors. No source was allowlisted and no SRI value was changed. This preserves the conservative policy: stale verified values are preferable to unverified scraped values.

### Manual verification — ARC-AGI-2 (2026-08-16)

Official ARC Prize Results page listed GPT-5.6 Sol at 92.5% on ARC-AGI-2 (dated 2026-07-09). The hand-maintained `arc_agi_2` input was updated from 77.1% to 92.5% through `pnpm metrics:update arc_agi_2`; its verification date is now 2026-08-16. The candidate ARC Prize scraper remains unverified because the probe extractor does not yet target the current rendered leaderboard safely.

### SWE-bench review — 2026-08-16

The official leaderboard page confirms the benchmark's methodology but its current row values are rendered client-side and were not reproducibly retrievable by the configured probe or a lightweight static fetch. No SWE-bench value was changed. This avoids replacing a previously reviewed number with a search snippet or an unverified scrape.

### GPQA review — 2026-08-16

Epoch AI Benchmarking Hub confirms the GPQA Diamond methodology and a documented Grok 4 run at 87% (±2%), but the page does not supply a directly comparable current record for the dashboard metric. The existing 95.8% value was not changed without a direct, method-compatible primary record.

### Quantum and fusion source review — 2026-08-16

- ITER states its target is 500 MW fusion output and documents that the magnetic-confinement power record belongs to JET: https://www.iter.org/few-lines
- Los Alamos explains fusion-gain baselines and reports JET at Q=0.67 in its overview: https://www.lanl.gov/media/publications/national-security-science/fusion-from-then-to-now
- Fusion Industry Association announced its 2026 Global Fusion Industry Report and cited nearly USD 4.5B annual private investment: https://www.fusionindustryassociation.org/fia-launches-the-2026-global-fusion-industry-report-in-new-york-city-washington-d-c-and-london/
- No quantum metric was changed: the search returned no single official, comparable cross-vendor logical-qubit, error-rate or quantum-volume series.
