# ADR-001: Runtime integrations and portability

**Status:** Accepted — 2026-08-16

## Decision

The production deployment continues to use the built-in Manus Forge runtime for LLM, storage and owner notifications. This is the lowest-risk path because the authenticated helpers already exist under `server/_core` and no user secrets are exposed to the browser.

Application code must call the platform helpers only from server routers/services; clients never receive provider credentials. When a non-Manus deployment becomes a requirement, add narrow adapters at the service boundary (`news enrichment`, `JARVIS`, `storage`, `notifications`) rather than replacing UI or tRPC contracts.

## Consequences

The current product remains deployable and secure in Manus. A future adapter migration is an implementation project, not a prerequisite for release: it will preserve user-facing contracts while substituting server-side providers one by one.
