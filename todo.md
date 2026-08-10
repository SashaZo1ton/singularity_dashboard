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
- [x] Test suite 92 → 228, all hermetic
- [x] Cut the HTML document from 380 kB to 14 kB
- [x] Valid sitemap/robots/llms.txt generated at build time

## Backlog

### Correctness and data

- [ ] Decide the long-term source for metric values — they are hand-maintained
      and `METRICS_AS_OF` is currently March 2026. Either automate ingestion or
      add a visible staleness warning past some age.
- [ ] Revisit the reconstructed `HISTORICAL_SRI` series, or label it in the UI
      as clearly as the code comments do.
- [ ] Give `getAutoRefreshStatus` a real `lastRefresh` timestamp; it is hardcoded
      to null and the UI renders an empty field.
- [ ] Cybersecurity is tracked in the feed but excluded from the index. Either
      define real metrics for it or make the exclusion explicit in the UI.

### Product

- [ ] Mobile layout pass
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
- [ ] CI running `pnpm verify` on every push
- [ ] Pay down the 26 remaining lint warnings (mostly `any` in the platform
      `_core/` layer and a few React Compiler advisories)
