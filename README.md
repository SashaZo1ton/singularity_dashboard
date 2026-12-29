# Singularity Index Dashboard

A real-time command center tracking humanity's measurable progress toward technological singularity, presented as a HUD.

## Overview

The dashboard computes a **Singularity Readiness Index (SRI)** — a weighted mean of five domain scores — and projects when it reaches a chosen threshold using a logistic curve per domain, fitted to its history since 2024. Alongside it runs a news pipeline that aggregates 30 curated RSS sources across six categories, scores each article for relevance and credibility, and raises alerts on likely breakthroughs.

Key features:

- **Live news aggregation** from 30 curated sources with LLM relevance scoring and a four-tier credibility rating
- **Breakthrough detection** — keyword scoring with severity levels and owner notifications
- **SINGULARITY GUIDE voice assistant** — ask questions by voice or text; answers are grounded in the dashboard's own figures
- **Scenario modelling** — optimistic / base / conservative projections with a live countdown
- **Index transparency** — click the headline figure for the trend chart, domain breakdown and methodology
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
| Testing  | Vitest (624 tests)                                  |

## Project structure

```
├── client/src/
│   ├── components/       # HUD panels, news feed, countdown, voice, owner panel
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
│   ├── metrics/          # automated metric ingestion (extract/validate/store)
│   └── _core/            # platform integration (auth, LLM, storage, OAuth)
├── shared/
│   ├── sri.ts            # the index: metrics, weights, model  ← source of truth
│   ├── newsSources.ts    # source registry: ids, names, tiers, feeds
│   ├── metricSources.ts  # where each index metric can be fetched from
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

| Command               | Purpose                                             |
| --------------------- | --------------------------------------------------- |
| `pnpm dev`            | Dev server with HMR                                 |
| `pnpm build`          | Generate SEO files, build client and server         |
| `pnpm start`          | Run the production build                            |
| `pnpm check`          | TypeScript, no emit                                 |
| `pnpm lint`           | ESLint                                              |
| `pnpm test`           | Vitest (no network access required)                 |
| `pnpm metrics:probe`  | Check each metric source against its live endpoint  |
| `pnpm metrics:update` | Guided refresh of the hand-maintained metric values |
| `pnpm verify`         | check + lint + format check + test                  |

Run `pnpm verify` before pushing.
See [OPERATIONS.md](./OPERATIONS.md) for the release, data-refresh and incident-response runbook.

## Access model

The dashboard is public; the pipeline behind it is not.

| Level          | Routes                                                                        | Rule                                                                          |
| -------------- | ----------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Public read    | `news.list/stats/sources`, `alerts.list/stats/keywords`, `dailyUpdate.status` | Anonymous, loosely rate limited                                               |
| Metered public | `jarvis.askText`, `jarvis.transcribeVoice`                                    | Anonymous, budget set by plan (`shared/plans.ts`) — each call bills the owner |
| Owner only     | Everything that crawls, enriches, deletes, notifies or changes settings       | Requires the `admin` role                                                     |

Plans are `free` and `paid`. `server/plan.ts` is the only place that decides which one a caller is on; `users.manualPaidAccess` grants the paid plan by hand.

The `admin` role is granted on login to the account matching `OWNER_OPEN_ID`. Owner-only controls are hidden in the UI, but hiding is never the boundary — the server enforces every rule independently.

## The SRI, honestly

| Domain   | Weight | Key metrics                                                       |
| -------- | ------ | ----------------------------------------------------------------- |
| AI       | 30%    | SWE-bench, ARC-AGI-2, MMLU, GPQA, OSWorld 2.0, Remote Labor Index |
| Compute  | 30%    | AI chip price per PFLOP/s, global AI compute                      |
| Robotics | 20%    | Units deployed, unit cost, household robot tasks (simulated)      |
| Quantum  | 10%    | Logical qubits, error rate, quantum volume                        |
| Fusion   | 10%    | Q-factor, plasma confinement, investment                          |

Three caveats the dashboard states in the UI and this README repeats:

- Most metric values are **maintained by hand**. Each carries its own `verifiedAt` date; the header badge turns amber once any metric passes 60 days and names the stalest one.
- The history is **computed afterwards** from dated, published values with today's formula. Before 2024 many of the metrics did not exist, so that part is drawn as a range.
- The projected date is therefore a **trend illustration, not a forecast**.

### Why the index is shown as a band

The seventeen inputs are not equally solid. Five are measured against a public
benchmark; twelve are figures published ad hoc, mostly by the organisations
involved about themselves. Averaging them into one figure to
one decimal place claimed a precision they cannot support.

Each metric therefore carries a **provenance** and a confidence that decays from
its verification date on a provenance-dependent half-life (a leaderboard from six
months ago is probably superseded; an annual investment total probably is not).
Those confidences propagate into a ± band on the index, assuming errors move
together rather than cancel out. The band also includes how much the index would
move if other metrics stood for each domain, which is the larger part. It does
not cover the thresholds, the domain weights or future growth. The band is projected
through the same curves to give every scenario an earliest and latest
date rather than a single day.

Two things this deliberately does **not** do:

- **Confidence never moves the index**, only the band around it. An index that
  drifted because a value went stale would be reporting our ignorance as though
  it were change in the world.
- **A verified automated source is dated by its last successful fetch**, not by
  the `verifiedAt` of the compiled-in value it replaced — so a source that broke
  three months ago decays like the stale value it is, instead of looking fresh
  forever.

The practical consequence: automating a metric narrows the data part of the
band. That is the
mechanism by which this dashboard gets more trustworthy over time, and it needs
no maintenance to happen.

### Inputs changed in December 2026

Four figures nobody published were replaced: multimodal understanding by OSWorld
2.0, training speed by the Remote Labor Index, FLOP cost by the price of
Nvidia's newest chip per PFLOP/s, and autonomy level by BEHAVIOR-1K. GPU market
maturity was removed. The index went from 52.6% to 46.4% for that reason alone,
and the trend window says so. The history was then recomputed with the same
inputs.

Two limits are stated in the UI: the chip price is Epoch AI's estimate and its
$1,000 target was chosen by this project, and BEHAVIOR-1K runs in a simulator.

### Where the history comes from

`shared/metricHistory.ts` lists what each metric was at earlier dates, with a
link for every value. `reconstructIndex()` applies today's formula to them, month
by month from January 2020. The basket stays fixed at today's metrics. One that
had no published value yet counts as anything from zero to its first value,
which gives a range instead of an invented number:

| Start of | Index  | Metrics with a value |
| -------- | ------ | -------------------- |
| 2020     | 2–8%   | 5 of 17              |
| 2022     | 9–15%  | 9 of 17              |
| 2024     | 17–19% | 12 of 17             |
| 2025     | 25–27% | 14 of 17             |
| 2026     | 34–35% | 16 of 17             |

Only the part since January 2024 is drawn as a line and used for the projection.
It replaced a hand-written series that read 15% in 2020 and 34% in 2024.

Every scheduled run also stores what the index actually read in `sri_snapshots`,
and the chart continues the line with those rows. Rows from before
`RECORDED_BASIS_FROM` used other metrics; they stay in the database and are not
drawn. Move that date when a metric or a target changes, and extend
`metricHistory.ts` when a value does (a test fails otherwise).

### How the date is projected

Each domain gets its own logistic curve, fitted to its scores since January 2024.
The curves are added up with the domain weights, and the date is when the sum
reaches the scenario's target. One curve for the whole index would put the base
date around 2034 instead of 2038, because it assumes that slow domains will
speed up to AI's pace. A test on the past could not tell which of the two is more
accurate, so the choice is a judgement.

### Refreshing the hand-maintained values

```bash
pnpm metrics:update            # walk the metrics that have gone stale
pnpm metrics:update --all      # review every metric
pnpm metrics:update mmlu       # just one
pnpm metrics:update --dry-run  # show the diff, write nothing
```

For each metric it prints the description, unit, current value, target and — where one exists — the page to check it against, then asks for a new value. Entries outside the metric's plausible range are refused, and a move over 50% asks for confirmation, because a mistyped figure is otherwise indistinguishable from a real edit until someone notices the countdown jumped. Only the metrics you actually change get their `verifiedAt` re-dated, so a partial refresh cannot claim freshness it does not have.

### Automated metric ingestion

`shared/metricSources.ts` describes where a metric can be fetched from and how
to extract the number; `server/metrics/` fetches, validates and stores it. A
stored value overrides the compiled-in one, so the hand-verified number is
always the fallback.

Two rules govern this, both deliberate:

1. **A source is used only after it has been probed.** Descriptors ship with
   `verified: false` and the pipeline skips them. Run `pnpm metrics:probe`,
   confirm the extracted number matches what a human reads on the publisher's
   page, then set `verified: true`. A scraper that silently returns the wrong
   number is worse than a stale value someone vouched for.
2. **A bad reading never overwrites a good one.** Every value must land inside
   explicit plausibility bounds, respect the metric's direction of travel, and
   not jump further than `maxRelativeChange`. Failures are logged to
   `metric_readings` — a source that starts failing validation is how a quietly
   redesigned page announces itself.

Most metrics cannot be automated at all: humanoid deployment counts and fusion
investment are analyst estimates in prose reports, and per-vendor quantum
figures use incompatible conventions. Those are listed in `MANUAL_ONLY` with the
reason, and `metricSources.test.ts` fails if a metric is neither sourced nor
explained.

The news feed also tracks a **Cybersecurity** category. It is reported but deliberately excluded from the index, because there is no agreed quantitative threshold for it.

## News sources

19 sources across six categories, each carrying a credibility tier (1 = lab announcements and top journals, 4 = unclassified). The registry is `shared/newsSources.ts`; add a source there and the parser, the tier lookup and the UI all pick it up.

## Load speed

The first paint costs **158 kB gzipped** across seven requests. What is _not_ in
that number is the point:

| Kept off the critical path | gzip    | Loaded when                     |
| -------------------------- | ------- | ------------------------------- |
| chart.js                   | 57.4 kB | a domain detail modal is opened |
| framer-motion              | 25.2 kB | either modal is opened          |
| 404 page                   | 0.8 kB  | an unknown route is visited     |
| owner panel                | 4.1 kB  | the owner opens it              |

Three rules keep it that way:

1. **Code splitting only defers what is not rendered.** `React.lazy` starts its
   import when the component is _rendered_, not when it becomes visible. Both
   modals used to be mounted permanently with `open={false}`, so their chunks —
   chart.js among them — were fetched on every page load for dialogs nobody had
   opened. `useMountAfterFirstOpen` latches the mount instead: not rendered
   until first opened, still rendered afterwards so the exit animation survives.
2. **A component nothing renders is still a download.** A `<Toaster>` no
   `toast()` ever reached and a `<TooltipProvider>` wrapping no `<Tooltip>` cost
   every visitor sonner, next-themes and `@radix-ui/react-tooltip`. If a
   provider is mounted in `App.tsx`, something had better use it.
3. **An invisible pixel still costs a round trip.** The page made three
   third-party requests that did nothing: a second Google Fonts stylesheet
   duplicating the first (16 weights across four families, one of them never
   referenced), and a full-bleed CDN background on `body` sitting behind an
   opaque full-viewport layer. Both were render-blocking. Neither was visible.
   Checked by listing what the browser actually requests, not by reading the
   markup.

Also: static assets are served with a one-year immutable cache, HTML with
`no-cache`; the Manus preview runtime is dev-only because it inlines ~367 kB
into the document.

## Deployment notes

- Set `VITE_PUBLIC_SITE_URL` before building. `pnpm seo` uses it to emit `sitemap.xml`, `robots.txt` and `llms.txt` with absolute URLs.
- Static assets are served with a one-year immutable cache; HTML is served `no-cache` so a deploy is picked up immediately.
- The Manus preview runtime is applied in dev only. It inlines ~367 kB into the HTML document, which does not belong in production.

## License

Private — all rights reserved.

## Architecture decisions

See [ADR-001](./docs/ADR-001-runtime-integrations.md) for the production runtime and portability decision.
