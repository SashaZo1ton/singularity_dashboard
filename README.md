# Singularity Index Dashboard

A real-time command center tracking humanity's measurable progress toward technological singularity, presented as a JARVIS-inspired HUD.

## Overview

The dashboard computes a **Singularity Readiness Index (SRI)** — a weighted mean of five domain scores — and projects when it reaches a chosen threshold using a logistic curve fitted to the historical series. Alongside it runs a news pipeline that aggregates 30 curated RSS sources across six categories, scores each article for relevance and credibility, and raises alerts on likely breakthroughs.

Key features:

- **Live news aggregation** from 30 curated sources with LLM relevance scoring and a four-tier credibility rating
- **Breakthrough detection** — keyword scoring with severity levels and owner notifications
- **JARVIS voice assistant** — ask questions by voice or text; answers are grounded in the dashboard's own figures
- **Scenario modelling** — optimistic / base / conservative projections with a live countdown
- **Interactive HUD panels** for AI, compute, quantum, robotics and fusion

## Tech stack

| Layer    | Technology                                          |
| -------- | --------------------------------------------------- |
| Frontend | React 19, TypeScript 5.9, Tailwind CSS 4            |
| Backend  | Express 4, tRPC 11, Drizzle ORM                     |
| Database | MySQL / TiDB                                        |
| AI / LLM | GPT, Gemini and Claude via Manus Forge              |
| Voice    | Whisper (transcription), Web Speech API (synthesis) |
| Storage  | Manus Forge storage proxy                           |
| Bundler  | Vite 7                                              |
| Testing  | Vitest (228 tests)                                  |

## Project structure

```
├── client/src/
│   ├── components/       # HUD panels, news feed, countdown, voice control
│   ├── hooks/            # useAudioEngine, useSession, useVoiceRecorder, useWakeWord
│   ├── contexts/         # ThemeContext
│   ├── lib/              # data.ts (presentation), trpc client, utils
│   └── pages/            # Home, NotFound
├── server/
│   ├── routers/          # tRPC modules: news, alerts, jarvis, dailyUpdate
│   ├── procedures.ts     # access levels (public / metered / admin)
│   ├── rateLimit.ts      # per-IP budgets for the metered routes
│   ├── newsParser.ts     # feed fetching and persistence
│   ├── rssParser.ts      # RSS/Atom extraction
│   ├── newsClassifier.ts # category detection and noise filtering
│   ├── newsEnricher.ts   # LLM relevance scoring
│   ├── breakthroughDetector.ts
│   ├── jarvisPrompt.ts   # system prompt generated from live metrics
│   └── _core/            # platform integration (auth, LLM, storage, OAuth)
├── shared/
│   ├── sri.ts            # the index: metrics, weights, model  ← source of truth
│   ├── newsSources.ts    # source registry: ids, names, tiers, feeds
│   └── categories.ts     # domain taxonomy
├── drizzle/              # schema and migrations
└── scripts/              # build-time SEO file generation
```

### Two rules worth knowing before editing

1. **Every number the app quotes comes from `shared/sri.ts`.** The HUD panels, the countdown and the JARVIS system prompt all read it. Do not re-type a metric value anywhere else — that duplication is what previously let the dashboard, the index and the assistant disagree with each other.
2. **Every tRPC route declares its access level** via `server/procedures.ts`. `server/access.test.ts` fails if a new route is added without being classified.

## Getting started

### Prerequisites

- Node.js 22+
- pnpm 10+

### Setup

```bash
pnpm install
cp .env.example .env    # then fill in the values
pnpm db:push            # generate and apply migrations
pnpm dev                # http://localhost:3000
```

The app boots without a database or API keys; DB-backed and AI features degrade gracefully so the UI can still be worked on.

### Commands

| Command       | Purpose                                     |
| ------------- | ------------------------------------------- |
| `pnpm dev`    | Dev server with HMR                         |
| `pnpm build`  | Generate SEO files, build client and server |
| `pnpm start`  | Run the production build                    |
| `pnpm check`  | TypeScript, no emit                         |
| `pnpm lint`   | ESLint                                      |
| `pnpm test`   | Vitest (no network access required)         |
| `pnpm verify` | check + lint + format check + test          |

Run `pnpm verify` before pushing.

## Access model

The dashboard is public; the pipeline behind it is not.

| Level          | Routes                                                                        | Rule                                                       |
| -------------- | ----------------------------------------------------------------------------- | ---------------------------------------------------------- |
| Public read    | `news.list/stats/sources`, `alerts.list/stats/keywords`, `dailyUpdate.status` | Anonymous, loosely rate limited                            |
| Metered public | `jarvis.askText`, `jarvis.processVoice`                                       | Anonymous, tight per-IP budget — each call bills the owner |
| Owner only     | Everything that crawls, enriches, deletes, notifies or changes settings       | Requires the `admin` role                                  |

The `admin` role is granted on login to the account matching `OWNER_OPEN_ID`. Owner-only controls are hidden in the UI, but hiding is never the boundary — the server enforces every rule independently.

## The SRI, honestly

| Domain   | Weight | Key metrics                                                  |
| -------- | ------ | ------------------------------------------------------------ |
| AI       | 30%    | SWE-bench, ARC-AGI-2, MMLU, GPQA, multimodal, training speed |
| Compute  | 30%    | Cost per FLOP, global AI compute, accelerator maturity       |
| Robotics | 20%    | Units deployed, unit cost, autonomy level                    |
| Quantum  | 10%    | Logical qubits, error rate, quantum volume                   |
| Fusion   | 10%    | Q-factor, plasma confinement, investment                     |

Three caveats the dashboard states in the UI and this README repeats:

- Metric values are **maintained by hand**. `METRICS_AS_OF` in `shared/sri.ts` records when they were last verified.
- The pre-2026 history is a **reconstruction**, not a record — the index did not exist then. Those points estimate what today's formula would have produced.
- The projected date is therefore a **trend illustration, not a forecast**.

The news feed also tracks a **Cybersecurity** category. It is reported but deliberately excluded from the index, because there is no agreed quantitative threshold for it.

## News sources

30 sources across six categories, each carrying a credibility tier (1 = lab announcements and top journals, 4 = unclassified). The registry is `shared/newsSources.ts`; add a source there and the parser, the tier lookup and the UI all pick it up.

## Deployment notes

- Set `VITE_PUBLIC_SITE_URL` before building. `pnpm seo` uses it to emit `sitemap.xml`, `robots.txt` and `llms.txt` with absolute URLs.
- Static assets are served with a one-year immutable cache; HTML is served `no-cache` so a deploy is picked up immediately.
- The Manus preview runtime is applied in dev only. It inlines ~367 kB into the HTML document, which does not belong in production.

## License

Private — all rights reserved.
