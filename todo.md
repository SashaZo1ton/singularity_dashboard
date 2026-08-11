# Singularity Dashboard — TODO

## Done

### Product

- [x] HUD dashboard with five domain panels and detail modals
- [x] SRI calculation with logistic projection and three scenarios
- [x] Countdown timer with SVG "eye" geometry
- [x] News feed: 30 curated sources, six categories, filter/sort/relevance threshold
- [x] LLM article enrichment (relevance score, one-line summary)
- [x] Breakthrough detection with severity scoring and owner notifications
- [x] JARVIS voice assistant (Whisper + GPT/Gemini/Claude, wake word)
- [x] Audio engine with synthesised UI sounds and ambient music

### Engineering cleanup (Aug 2026)

- [x] ESLint + strict TypeScript baseline; unused code is now a build error
- [x] Removed 50 unused dependencies and ~9,000 lines of dead code
- [x] Access control on every tRPC route + per-IP rate limiting on metered ones
- [x] Security headers, compression, realistic body limits, error redaction
- [x] Single source of truth for metrics, sources and categories in `shared/`
- [x] Fixed the breakthrough scan queue (articles were never dequeued)
- [x] Fixed source tier lookup (most sources were mislabelled tier 3)
- [x] Least-squares curve fit replacing the two-point solve
- [x] Test suite 92 → 233, all hermetic
- [x] Cut the HTML document from 380 kB to 14 kB
- [x] Valid sitemap/robots/llms.txt generated at build time
- [x] Surface metric staleness and clamped projections in the UI
- [x] Fix the scenario switcher being clipped away on mobile
- [x] CI running the full verify gate on every push
- [x] Automated metric ingestion: fetch, validate, store with provenance, fall
      back on failure; sources gated behind `pnpm metrics:probe`

## Backlog

### Correctness and data

- [ ] **Probe and enable the metric sources.** The ingestion pipeline is built
      and tested, but all four candidate sources ship `verified: false` because
      no endpoint could be reached from the build environment. Run
      `pnpm metrics:probe`, check each extracted number against the publisher's
      page, then set `verified: true`. Until then nothing updates automatically.
- [ ] Only 4 of 18 metrics have a candidate source; the other 14 have no
      machine-readable publisher (see `MANUAL_ONLY`). If any of them acquires
      one, add a descriptor rather than hand-editing the value.
- [ ] Revisit the reconstructed `HISTORICAL_SRI` series. The countdown is now
      labelled as an extrapolation, but the series itself is still invented
      rather than derived.
- [ ] Give `getAutoRefreshStatus` a real `lastRefresh` timestamp; it is hardcoded
      to null and the UI renders an empty field.
- [ ] **Refresh the metric values.** `METRICS_AS_OF` is 2026-03-14; the header
      badge has been amber since mid-May. This is now visible to visitors, which
      makes it the most conspicuous open item.
- [ ] Cybersecurity is tracked in the feed but excluded from the index. Either
      define real metrics for it or make the exclusion explicit in the UI.

### Product

- [ ] Mobile layout pass — the stacked layout works and the switcher clipping is
      fixed; remaining work is polish, not repair
- [ ] Persist user preferences (scenario, mute state, filters)
- [ ] News bookmarking / read-later
- [ ] Interactive SRI history chart (the previous component was removed as dead
      code; rebuild against `shared/sri.ts` if wanted)
- [ ] Push notifications for breakthrough alerts
- [ ] Owner panel for managing sources and thresholds

### Infrastructure

- [ ] Move rate limiting to Redis if the app is ever run on more than one instance
- [ ] Decide whether to stay on Manus Forge for LLM/storage/notifications, or
      put an adapter in front of it
- [ ] Self-host the ambient audio track and OG image; both currently load from
      the Manus CDN and would break if the project moves
- [ ] Pay down the 26 remaining lint warnings (mostly `any` in the platform
      `_core/` layer and a few React Compiler advisories)
