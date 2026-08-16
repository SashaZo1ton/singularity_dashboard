# Metric source audit — 2026-08-16

Probe result: all four candidate automated sources remain disabled because extraction was not reliable.

- SWE-bench candidate https://www.swebench.com/verified.json returned HTTP 404.
- ARC Prize official leaderboard https://arcprize.org/leaderboard is dynamic; the existing static-page regex did not match.
- Epoch AI GPQA page https://epoch.ai/benchmarks/gpqa-diamond is dynamic; the existing regex did not match.
- Epoch AI hardware page https://epoch.ai/data/machine-learning-hardware documents the CSV https://epoch.ai/data/ml_hardware.csv. It exposes price and performance columns, but project-specific $/PetaFLOP needs a reviewed derivation before ingestion.

Decision: preserve verified:false for all candidate sources and retain the UI freshness badge rather than ingesting unvalidated values.
