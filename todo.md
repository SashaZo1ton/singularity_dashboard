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
- [x] Real `lastRefresh` + last-run summary in the owner panel
- [x] Cybersecurity's exclusion from the index made visible in the feed
- [x] Persist scenario and news filters across reloads
- [x] SRI trend chart, rebuilt against the actual fitted model
- [x] Per-metric `verifiedAt` and plausibility bounds; `pnpm metrics:update`
- [x] Provenance and confidence per metric, decaying on a provenance-dependent
      half-life, propagated into a ± band on the index and a date range on every
      scenario — so automating a metric visibly narrows the band
- [x] The index records itself: one `sri_snapshots` row per scheduled run,
      merged over the reconstruction, so the invented history shrinks unattended
- [x] First paint 283 → 170 kB gzip: dropped six dependencies nothing rendered,
      and gated the lazy modals so chart.js and framer-motion stop loading for
      dialogs nobody opened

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
- [ ] `HISTORICAL_SRI` is still invented, but it now decays in importance rather
      than needing a rewrite: every scheduled run appends a real observation and
      reconstructed points from the observed era are dropped from the fit. This
      closes on its own; nothing to do but let it run.
- [ ] **Refresh the metric values.** All 18 still carry `verifiedAt: 2026-03-14`
      and the badge has been amber since mid-May. There are now two ways in:
      the owner panel (sign in, Owner control, Metrics — writes to the database
      overlay, bounded by each metric's plausible range) or `pnpm metrics:update`
      for a change committed to the source file. Either way the numbers need a
      human who can read the sources; they must not be filled in from memory.
      The confidence model makes the staleness visible rather than silent: the
      ± band widens as values age, so it costs precision instead of hiding. A
      hand-entered value re-dates its metric but keeps its declared provenance:
      the five declared measured stay measured, the rest are not upgraded.

### Product

- [ ] Mobile layout pass — header, feed filters and the key-player ticker are
      repaired; remaining work is polish, not repair
- [ ] News bookmarking / read-later
- [ ] Push notifications for breakthrough alerts
- [x] Owner panel — metric editing and the pipeline actions, gated on the admin
      role. Editing a threshold (the target, not the current value) is still
      source-file only; a target is a definition of the index, not data.

### Infrastructure

- [ ] Add a sign-in link. `getLoginUrl()` exists but nothing on the page leads
      to it, so an owner without a session cannot reach the owner panel
- [ ] Move rate limiting to Redis if the app is ever run on more than one instance
- [ ] Decide whether to stay on Manus Forge for LLM/storage/notifications, or
      put an adapter in front of it
- [ ] Self-host the ambient audio track and OG image; both currently load from
      the Manus CDN and would break if the project moves
- [x] Remove every `any` from project code. Six casts remain in
      `server/_core/sdk.ts`, which is platform-generated
- [ ] Pay down the 9 remaining lint warnings (React hook advisories, two
      `console.log` calls, one unused catch binding in `_core/`)
