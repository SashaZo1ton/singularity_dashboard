## Frontend desktop audit — 2026-08-16

- Public domain loaded without browser console errors.
- Root is present; semantic headings include H1 and H2.
- All 23 buttons expose text, aria-label, or title.
- No horizontal overflow at the tested 1279px desktop viewport.

## Frontend mobile audit — 2026-08-16

- At 390px, the primary HUD is readable and has no apparent horizontal clipping in the tested first viewport.
- The countdown can render an initial 0:000 placeholder before hydration; it resolves to the correct 8:135 after JavaScript starts. This is a visible but brief content flash.
- Secondary panels and the feed are below the fold by design; the page continues as vertical scroll.
- Public page reached `document.readyState=complete` with 9 JavaScript resources, one CSS resource and no failed image loads.
- The main document currently mounts the SEO H2 before the visual H1; heading order should be inverted for cleaner document semantics.
- Current production build still emits a 593 kB minified vendor chunk (181 kB gzip), over the configured 300 kB warning budget; splitting must preserve React init order.
- CountdownTimer waits for its first interval tick before computing the date, producing an observable 0:000 flash during initial hydration.
- Its hover-only ASK JARVIS control is SVG-only and has no keyboard or touch-equivalent interaction, so the clock is not fully accessible on mobile or by keyboard.
- Reduced-motion support only disables legacy Arc Reactor hover animations; the active countdown rings, iris motion and feed transitions are not covered by the media query.
- Coarse-pointer targets use a 36px minimum, below the common 44px touch-target recommendation.
- The custom volume slider clears its default outline without an explicit visible keyboard focus replacement.
- Keyboard traversal reaches the SRI methodology button first and provides a visible outline. The general button focus path therefore works; the volume slider remains an isolated custom-control concern.

## Backend, data and operations audit — 2026-08-16

- Auth policy, server error redaction, Helmet CSP, compression, 8 MB request ceiling and owner-only mutators are implemented coherently.
- The in-memory IP rate limiter is unsuitable for multi-instance autoscaling; an existing deferred Redis/KV upgrade remains a release-scale risk.
- Auto-refresh is launched inside each server process, executes immediately and then hourly; it fetches 28 feeds, runs LLM enrichment and scans for breakthroughs. With concurrent replicas it can duplicate external calls, cost and notifications.
- Current database state: 10,978 cached articles, one automated metric overlay row, and one observed SRI snapshot. The UI’s low measured-data quality and stale-warning are therefore justified but materially limit the index’s release credibility.
- News refresh, enrichment, cleanup, metric ingestion and manual metric updates are correctly restricted to admin routes.
- JARVIS has bounded text input (1,000 chars), a 4 MB decoded audio cap and route-specific limits. It remains intentionally public and therefore has a defined LLM cost-abuse surface.
- Voice uploads are retained in object storage under a timestamp-only key with no explicit lifecycle deletion in the application. Use randomised names and a retention policy before broad public rollout.
- The per-process scheduler writes observed snapshots and calls external RSS/LLM services; use a singleton scheduler or managed job before deploying multiple replicas.

## Release build and dependency audit — 2026-08-16

- TypeScript, ESLint, Prettier and all 462 tests pass after formatting the audit notes.
- Production build succeeds, but its vendor bundle is 593 kB minified (181 kB gzip) versus a configured 300 kB warning budget.
- `pnpm audit --prod` reports 38 production dependency findings: 16 high, 19 moderate and 3 low. High findings include @trpc/server 11.7.2, express -> path-to-regexp 0.1.12, drizzle-orm 0.44.7, and axios 1.12.2. Dependency remediation is a release blocker before broad public rollout.

## Public deployment and SEO audit — 2026-08-16

- robots.txt is reachable, permits indexing, disallows /api/ and references the canonical sitemap.
- sitemap.xml is reachable, uses singularity2026.manus.space as canonical and includes the social preview image.
- Sitemap changefreq is hourly, which is optimistic for a dashboard with only one automated metric and mostly manual data; consider daily/weekly to align crawler expectation with actual data freshness.
- CI runs dependency installation, typecheck, lint, formatting, tests and build on pushes and pull requests. It does not run a dependency vulnerability audit, smoke-test the deployed URL, or enforce coverage thresholds.
- The current working tree is intentionally modified only by the release audit artifacts: todo.md and research/release-audit-notes.md.
