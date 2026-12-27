# Architecture

How the Singularity Index Dashboard is put together, and why.

## System overview

```
┌──────────────────────────────────────────────────────────────────────┐
│                          CLIENT (React 19)                            │
│   Home (HUD)   NewsFeed   VoiceControl   BreakthroughToast            │
│        │           │            │               │                     │
│        └───────────┴────────────┴───────────────┘                     │
│                        tRPC client (superjson)                        │
└───────────────────────────────┬──────────────────────────────────────┘
                                │ HTTP
┌───────────────────────────────┴──────────────────────────────────────┐
│                     SERVER (Express + tRPC)                           │
│                                                                       │
│   helmet → compression → body limit → tRPC → static / Vite            │
│                                                                       │
│   procedures.ts  ── public read ── metered ── admin ──┐               │
│        │                                              │               │
│   ┌────┴─────┐  ┌──────────────┐  ┌───────────┐  ┌───┴──────┐        │
│   │  news    │  │   alerts     │  │  jarvis   │  │ dailyUp. │        │
│   └────┬─────┘  └──────┬───────┘  └─────┬─────┘  └────┬─────┘        │
│        │               │                │             │               │
│  newsParser      breakthroughDetector  LLM x3     scheduler           │
│  rssParser                              │                             │
│  newsClassifier                    jarvisPrompt                       │
│  newsEnricher                           │                             │
└────────┼───────────────┼────────────────┼─────────────┼──────────────┘
         │               │                │             │
    ┌────┴────┐    ┌─────┴────┐    ┌──────┴─────┐  ┌────┴────┐
    │  MySQL  │    │  MySQL   │    │   Forge    │  │  Forge  │
    │ (news)  │    │ (alerts) │    │ LLM/Voice  │  │ notify  │
    └─────────┘    └──────────┘    └────────────┘  └─────────┘

                    shared/  ── sri.ts · newsSources.ts · categories.ts
                    (imported by both runtimes — the source of truth)
```

## The `shared/` layer

The most important structural decision in the codebase. Three modules are imported by both the browser and the server:

- **`sri.ts`** — metric definitions, weights, the index calculation and the projection model.
- **`newsSources.ts`** — the source registry: id, display name, credibility tier, feeds.
- **`categories.ts`** — the domain taxonomy and alert severities.

Each of these previously existed as two or three independent copies that had drifted apart:

| What              | Copies | Symptom                                                                     |
| ----------------- | ------ | --------------------------------------------------------------------------- |
| Metric values     | 3      | Index read 56.2%, `data.ts` said 86.4%, JARVIS told users "~59%"            |
| Source identity   | 3      | Tier lookups missed, so Nature and arXiv were labelled "Tier 3: Tech media" |
| Category taxonomy | 6      | `cybersecurity` present in some unions and missing from others              |

Putting each in one place makes the drift structurally impossible rather than a thing to remember. **If a value is quoted in more than one place, it belongs in `shared/`.**

## Request pipeline

```
request
  → trust proxy          real client IP, for rate limiting
  → helmet               CSP, HSTS, nosniff, frame options
  → compression          gzip for JS and JSON payloads
  → body limit (8 MB)    sized to the largest legitimate payload, a voice clip
  → tRPC
      → createContext    resolves the session cookie to a user (or null)
      → access middleware  public / metered+rate-limited / admin
      → handler
      → errorFormatter   redacts internal errors in production
```

The client matches that posture. `ErrorBoundary` used to render `error.stack`
to whoever hit it, undoing on the client what the `errorFormatter` does on the
server; the trace is now shown only in development and always logged to the
console. Content-Security-Policy lists no third-party image origin: the only
one was an invisible CDN background, since removed. The OG image is still
CDN-hosted, but social crawlers fetch it server-side, outside the policy.

### Access levels

Declared in `server/procedures.ts`:

| Level                   | Applied to                                           | Why                                                |
| ----------------------- | ---------------------------------------------------- | -------------------------------------------------- |
| `publicReadProcedure`   | Feed, stats, alerts, sources, pipeline status        | It is a public dashboard                           |
| `meteredTextProcedure`  | `jarvis.askText`                                     | Anonymous by design, but each call bills the owner |
| `meteredVoiceProcedure` | `jarvis.transcribeVoice`                             | Also takes caller-supplied binary, so stricter     |
| `adminProcedure`        | Crawls, enrichment, deletion, settings, metric edits | Spends money or mutates shared state               |

`server/access.test.ts` enumerates the router and fails if a procedure is not classified, so a new route cannot ship public by accident.

### Rate limiting

`server/rateLimit.ts` is a fixed-window counter held in process memory: per IP, or per account for signed-in JARVIS callers, whose budget depends on their plan (`shared/plans.ts`). A restart clears every counter, including the daily free voice allowance. Exact for a single instance; behind N replicas the effective ceiling is N × limit. Redis is the upgrade path if the app is ever scaled out. `trust proxy` must stay configured, or every visitor collapses into one bucket.

`server/rateLimit.test.ts` exercises the limiter itself, not just which routes use it. It was written because `access.test.ts` would have passed unchanged against a limiter that silently stopped counting — and it immediately found one: the first call in a window skipped the budget check, so a limit of `0` returned a remaining allowance of `-1` and admitted the call. No configured budget is `0`, which is the only reason it was unreachable. The check now runs before the bucket is opened.

## Data flow

### News pipeline

```
NEWS_SOURCES (shared)
   → fetchAllNews        30 feeds in parallel, 15s timeout each
   → parseRSSXML         RSS and Atom, entity decoding, per-feed item caps
   → isNoiseArticle      drops consumer/commerce content
   → resolveCategory     trusts a category feed unless detection strongly disagrees
   → upsert by sourceId  md5 of the URL; re-seeing an article does not re-queue it
   → enrichNewArticles   LLM relevance score + one-line summary, batched 5 at a time
   → scanForBreakthroughs  keyword scoring, marks isAnalyzed
   → notifyOwner         for alerts at or above the configured severity
```

Two properties worth preserving:

- **`isAnalyzed` drives the scan queue, not `breakthroughScore`.** An article that legitimately scores zero must still leave the queue, or the scanner loops on the same rows forever and never reaches new articles.
- **The upsert refreshes only title, summary and `fetchedAt`.** Enrichment and breakthrough state are deliberately untouched, so a feed re-listing an old item does not re-spend LLM budget on it.

### Metric ingestion

```
shared/metricSources.ts        descriptor per metric: url, extractor, bounds
   → getVerifiedSources()      unverified descriptors are skipped entirely
   → fetch (20s timeout)
   → extract()                 json path / json-max / csv-max / regex, pure and tested
   → validateValue()           bounds, direction, max relative change
   → metric_values             one row per metric, the current value
   → metric_readings           every attempt, accepted or not
```

Three properties hold this together:

- **Verification is manual and explicit.** A descriptor carries `verified: false`
  until a human has run `pnpm metrics:probe`, seen the extracted number, and
  compared it against the publisher's page. The pipeline refuses unverified
  sources. This exists because the dangerous failure is not a fetch that errors
  but one that succeeds and returns the wrong number.
- **A bad reading never replaces a good one.** Transport failures, unparseable
  payloads and implausible values all leave the stored value untouched, and the
  compiled-in hand-verified number remains the floor beneath that.
- **Rejections are recorded.** `metric_readings` keeps the failures, which is
  how a quietly redesigned page announces itself instead of silently drifting.

`shared/metricEvidence.ts` records the source, its date and any caveat for every
value, and marks the metrics for which the last review found no recent data. A
test keeps those dates equal to `verifiedAt`.

Most metrics have no automated source at all and say so in `MANUAL_ONLY` with
the reason; `metricSources.test.ts` fails if a metric is neither sourced nor
explained, so the gap stays a decision rather than an oversight.

### SRI calculation

Runs entirely client-side so scenario switching is instant:

0. `applyMetricOverlay()` substitutes any automatically ingested values over the compiled-in ones, falling back to the hand-verified numbers wherever ingestion has produced nothing.
1. `calculateSRI()` scores each metric against its threshold, averages per domain, weights across domains.
2. `mergeObservedHistory()` splices this deployment's recorded snapshots onto the reconstructed prefix, dropping reconstructed points from the observed era.
3. `fitLogisticTrend()` fits `SRI(t) = 100/(1 + e^(−k(t − t_mid)))` by least squares on the logit-transformed series, and reports R².
4. `extrapolateSingularityDateForScenario()` scales k by the scenario multiplier, re-anchors the curve through today's actual SRI, and solves for the scenario's target.
5. `calculateSRIUncertainty()` turns per-metric confidence into a ± band, which is projected through the same curve to give each scenario an `earliest`/`latest`.
6. A wide sanity window guards against a degenerate fit. When it binds, the result is flagged `clamped` rather than silently presented as a projection.

`getSingularityEstimate(scenario, now, inputs)` composes all of the above;
`inputs` carries the overlay-applied thresholds, the automated-metric map and the
recorded history, and every field is optional so the bundle alone renders a
correct dashboard.

### Confidence and uncertainty

The index has always been a weighted mean of eighteen numbers, but those numbers
are not equally solid: two are measured by independent benchmark publishers,
eleven are figures the organisations involved report about themselves, and five
are this project's own estimates. Presenting their mean as a single figure claimed a
precision the inputs cannot support.

`shared/confidence.ts` quantifies that:

```
metricConfidence()   base by provenance (measured 1.0 / reported 0.75 / estimated 0.45)
                     × 0.5 ^ (age / half-life), floored at 0.1
metricUncertainty()  (1 − confidence) × 0.2
combineAsMean()      √(Σσᵢ²)/n            — metrics within a domain
combineWeighted()    √(Σ(wᵢσᵢ)²)/Σwᵢ      — domains within the index
```

Two properties are deliberate:

- **Confidence does not move the index.** It produces a band around it. An index
  that drifted because a value went stale would be reporting our ignorance as
  though it were change in the world.
- **A live metric is dated by when it was last confirmed**, not by the
  compiled-in `verifiedAt` it replaced — hence `LiveMetrics` being a
  `Map<MetricId, { verifiedAt, automated }>` rather than a set. A source that
  broke three months ago decays like the stale value it is.

`automated` is the second half of that record, and it carries the distinction
the index's credibility rests on. Both an automated reading and an owner's
manual entry re-date a metric; only the automated one upgrades its provenance to
`measured`. Someone copying a figure out of a published report has not turned
that report into a measurement, and the band stays wider to say so. The
distinction is stored explicitly as `metric_values.entryKind` rather than
inferred from the publisher name, and `buildLiveMetrics()` is the single
function that derives both maps — the server, the JARVIS prompt and the client
all call it, so none of them can disagree about what counts as measured.

### The owner panel

`client/src/components/OwnerPanel.tsx` edits metric values and runs four pipeline steps: metric ingestion, news fetch, breakthrough scan and the full daily update. The remaining owner-only mutations (enrichment, cleanup, tier backfill, alert settings) still have no interface. It is lazy-loaded behind `useMountAfterFirstOpen` and its button only renders when `auth.me` reports the admin role, so a visitor never downloads it.

The part that matters is `metrics.setValue`. Before it, changing a figure meant editing `shared/sri.ts` (`pnpm metrics:update`) and redeploying: automated ingestion refuses a source until it has been probed against a live endpoint, and nothing else wrote to the overlay. Manual entries are bounded by each metric's own `plausibleMin`/`plausibleMax`, require a source URL, and are stored as `manual`.

The role check in the client is cosmetic. Every mutation the panel can reach goes through `adminProcedure`, verified by forcing the client gate open and watching the server return `FORBIDDEN` anyway.

### Recorded history

`HISTORICAL_SRI` is a reconstruction: the index did not exist before this
dashboard, so every point before 2026 estimates what today's formula would have
produced. Fitting a projection to invented data was the weakest part of the
model.

Every scheduled run now calls `recordSRISnapshot()`, which computes the index
from live data and writes one row per day to `sri_snapshots` (re-running a day
overwrites it, so a manual refresh cannot double-count). `metrics.history`
serves those rows publicly, the client merges them over the reconstruction, and
the invented prefix shrinks on its own as the deployment keeps running — with
nobody maintaining it. The trend chart marks where the reconstruction ends and
reports the recorded share of the fit as `N/M REC`.

### JARVIS

```
wake word / button / spacebar
  → MediaRecorder, ended by a pause in speech → base64
  → jarvis.transcribeVoice: size checked before decoding, then Whisper
    (the recording is never stored)
  → jarvis.askText: LLM (GPT | Gemini | Claude) with a prompt generated from shared/sri.ts
    and recent stories from the news feed; cited stories come back as links
  → owner: jarvis.speak, Google Chirp 3 HD (docs/live-voice.md)
    everyone else, or if that fails: Web Speech API synthesis
```

The system prompt is **generated per request** from the live index rather than written by hand, so the assistant cannot quote figures the screen disagrees with.

## Key design decisions

| Decision                               | Rationale                                                                        |
| -------------------------------------- | -------------------------------------------------------------------------------- |
| tRPC over REST                         | End-to-end types with no codegen step                                            |
| Client-side SRI                        | Scenario switching with no round trip                                            |
| `shared/` for anything quoted twice    | Removes a whole class of drift bugs                                              |
| Regex RSS parsing                      | Six fields from well-formed feeds; a full XML parser is not worth the dependency |
| Public reads, metered AI, admin writes | Keeps the dashboard a public artefact without making the owner's budget public   |
| In-memory rate limiting                | Correct for the single-instance deployment; no infrastructure to run             |
| Lazy-loaded panels and modals          | Charts, motion and voice control stay off the initial payload                    |
| SVG countdown                          | Pixel-exact concentric geometry that CSS cannot express                          |
| Manus runtime in dev only              | It inlines ~367 kB into the HTML document                                        |

## Database schema

Seven tables (`drizzle/schema.ts`):

- **`users`** — OAuth identity, role and manually granted paid access. `OWNER_OPEN_ID` is promoted to `admin` on login.
- **`metric_values`** — current live value per index metric, with provenance. `entryKind` separates an automated reading from an owner's manual entry; only the former upgrades provenance to measured.
- **`metric_readings`** — append-only log of every ingestion attempt and why it was rejected.
- **`sri_snapshots`** — one row per day: the index, its uncertainty band, the measured weight share and how many metrics were automated at the time. Unique on `observedOn`, so a re-run overwrites rather than skewing the fit.
- **`news_articles`** — articles with enrichment and analysis state. Indexed on `isAnalyzed`, `publishedAt`, `(category, publishedAt)` and `llmEnriched`, matching the four hot query paths.
- **`breakthrough_alerts`** — detected breakthroughs with severity and matched keywords.
- **`alert_settings`** — key/value notification preferences.

`breakthrough_alerts.articleId` has no foreign key, so `cleanupOldNews` deletes alerts before articles to avoid orphans.

## Testing

624 tests, all hermetic — no network, no database, no API keys. `vitest.setup.ts` injects fake credentials and removes `DATABASE_URL` so the data layer takes its documented degraded path.

| Area                 | Covered                                                               |
| -------------------- | --------------------------------------------------------------------- |
| `shared/sri`         | Metric scoring, weighting, curve fitting, scenario ordering, clamping |
| `shared/sri`         | History merging, and that recorded snapshots move the projected date  |
| `shared/confidence`  | Provenance ordering, half-life decay, floor, uncertainty propagation  |
| `jarvisPrompt`       | The prompt quotes the live index and discloses its provenance mix     |
| `shared/newsSources` | Registry integrity, tier lookup, legacy id normalisation              |
| `rssParser`          | RSS and Atom fixtures, CDATA, entities, malformed input, item caps    |
| `newsClassifier`     | Noise filter, category detection, feed-category override rules        |
| `access`             | Every route's access level, plus a coverage check against the router  |
| `rateLimit`          | Budget enforcement, window reset, bucket isolation, the sweep         |
| `routers/metrics`    | The manual-entry guard, and who may call it at all                    |
| `jarvis`             | Model routing, validation, provider failure, rate limiting            |
| `dailyUpdate`        | Pipeline orchestration and error tolerance                            |

Run with `pnpm test`, or `pnpm verify` for the full gate.
