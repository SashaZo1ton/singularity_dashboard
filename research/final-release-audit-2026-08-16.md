# Критический релизный аудит — Singularity Index

**Дата:** 16 августа 2026  
**Вердикт:** продукт условно готов к закрытому beta/review, но не к широкому публичному финальному релизу до закрытия security и operational risks.

## Итоговая оценка

| Направление           | Оценка | Статус        | Вывод                                                                                |
| --------------------- | -----: | ------------- | ------------------------------------------------------------------------------------ |
| HUD-интерфейс и UX    |   7/10 | Условно готов | Адаптивный, целостный, без runtime-ошибок; есть доступностные недочёты.              |
| Backend/API           |   7/10 | Условно готов | Хорошие access boundaries, но scheduler и rate limit не готовы к нескольким replica. |
| Security dependencies |   3/10 | Блокер        | 38 production findings, 16 high.                                                     |
| SRI data quality      |   5/10 | Условно готов | Provenance хорош, но measured coverage и observed history пока минимальны.           |
| SEO и deployment      |   8/10 | Готово        | Домены, robots, sitemap и canonical доступны.                                        |
| Quality gate и CI     |   8/10 | Готово        | TypeScript, lint, format, 462 tests, build и CI проходят.                            |

## Подтверждённые сильные стороны

Публичный интерфейс доступен на `singularity2026.manus.space` и `singularitydash-hadcw8q5.manus.space`. Desktop-проверка не выявила console errors, ошибок критических ресурсов или горизонтального overflow. На ширине 390px HUD остаётся читаемым и прокручивается без clipping.

Backend использует owner-only процедуры для опасных действий, ограничение тела запросов 8 MB, Helmet CSP, compression, redacted internal errors, Zod validation и route-specific limits. SRI прозрачно показывает provenance, manual-only источники, project estimates, reconstructed/recorded history и stale count.

## Блокеры широкого публичного релиза

### Security dependencies

`pnpm audit --prod` reports **38 findings: 16 high, 19 moderate, 3 low**. This is a release blocker.

| Package                                       | Required remediation                                                     |
| --------------------------------------------- | ------------------------------------------------------------------------ |
| `@trpc/server@11.7.2`                         | Upgrade the complete tRPC set to 11.8.0 or newer and rerun access tests. |
| `express@4.21.2` with `path-to-regexp@0.1.12` | Upgrade Express to a version with the patched transitive dependency.     |
| `drizzle-orm@0.44.7`                          | Upgrade Drizzle ORM and Kit to 0.45.2 or newer; validate migrations.     |
| `axios@1.12.2`                                | Upgrade to 1.16.0 or newer; verify external calls.                       |
| `nanoid@5.1.6`                                | Upgrade to 5.1.16 or newer.                                              |

### Data quality

Production DB contains **10,978** cached articles but only **1** automated metric overlay and **1** recorded SRI snapshot. The visible `STALE · 11/18 REVIEW` status is correct, yet insufficient for broad claims of real-time measurement. Increase verified sources and observed history, or position the product as a research index with manual verification.

### Operations

`startAutoRefresh(60)` runs in every Express process and triggers ingestion, snapshots, RSS fetches, LLM enrichment and breakthrough scanning. It duplicates cost and notifications under multiple replicas. Use a singleton managed scheduler plus distributed lock before autoscale.

The current in-memory IP rate limiter must move to Redis/KV before multi-instance deployment. Voice uploads need random object keys and lifecycle deletion policy.

## UX and release plan

| Priority | Finding                                                   | Release action                                                     |
| -------- | --------------------------------------------------------- | ------------------------------------------------------------------ |
| P1       | Countdown flashes `0 : 000` on cold mobile load.          | Initialise countdown time synchronously.                           |
| P1       | ASK JARVIS is hover-only inside SVG.                      | Add touch and keyboard-accessible control.                         |
| P2       | Reduced motion and focus coverage are incomplete.         | Cover active HUD motion; use 44px touch targets and focus-visible. |
| P2       | Sitemap says hourly while most metrics are stale.         | Use daily/weekly until data automation improves.                   |
| P2       | CI lacks dependency audit and deployed-domain smoke test. | Add both before final publish.                                     |
| P3       | Vendor bundle is 593 kB minified / 181 kB gzip.           | Analyse chunks without splitting the React graph.                  |

## Release decision

**Closed beta and demonstrations:** acceptable after dependency remediation.  
**Wide public release:** wait for zero high dependency findings, scheduler/rate-limit hardening, audio retention policy and a documented data-quality plan.

## Evidence

- Public UI: https://singularity2026.manus.space
- Robots: https://singularity2026.manus.space/robots.txt
- Sitemap: https://singularity2026.manus.space/sitemap.xml
- Detailed work log: `research/release-audit-notes.md`

## Remediation update — 16 August 2026

The initial dependency finding has been remediated in the working release candidate. `@trpc/*` was upgraded to 11.18.0, Axios to 1.19.0, Drizzle ORM to 0.45.2, Express to 4.22.2, Nanoid to 5.1.16 and Drizzle Kit to 0.31.10. A follow-up `pnpm audit --prod --audit-level=high` reports **no known vulnerabilities**.

The release gate now includes the same production dependency audit, a smoke test for the primary public domain on `main`, and a reproducible Vitest V8 coverage report. Countdown initialization, ASK JARVIS accessibility, 44px coarse-pointer targets, focus-visible and reduced-motion coverage were also remediated. The remaining release work is operational: singleton scheduling, distributed rate limiting, audio retention and optional bundle optimization.
