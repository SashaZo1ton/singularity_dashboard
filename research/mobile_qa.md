# Mobile visual QA — 2026-08-16

- Viewport 390×844 renders the header, countdown and scenario switcher, but the AI, compute, news, robotics and fusion panels are unreachable in the captured viewport.
- Root cause to inspect: mobile layout retains fixed desktop viewport/overflow behaviour rather than a vertical scrollable flow.
- Priority: high — the product is not usable on a phone until core panels become scrollable and readable.

- Saved-card mutation succeeds: the bookmark button changes to remove state and the counter becomes SAVED · 1.
- In the current dev-browser session the Saved filter click did not visually activate; inspect after a hard reload because HMR may have retained stale event bindings.
- End-to-end verified in the authenticated browser: save counter changes to SAVED · 1; Saved mode renders only the saved card; removing it leaves an empty saved state. The temporary bookmark was removed after the test.
- Owner-panel visual QA passed: AUTO opens Data Update Control with persisted alert policy controls, category chips, and SRI source counts (0 auto / 4 review / 14 manual). No owner settings were changed during the check.
- Mobile layout measured through Chrome DevTools at 390px: document/body/main scrollWidth are all 390px; timer is centered at 25–365px. No horizontal overflow remains.
- Desktop QA (2026-08-16): all five domain panels and the timer render after lazy chunks resolve; the SRI header explicitly displays `STALE · 14 MAR 2026` when inputs are past freshness threshold.
- Feed status may briefly show offline/skeleton during initial tRPC hydration; after the query resolves, current articles render normally. No persistent server error was observed.
- SRI modal QA 2026-08-16: dashboard renders a visible stale-data marker in the header. The SRI figure remains keyboard/click reachable; a first browser interaction initialized audio, so the modal was re-checked after hydration rather than treating the initial click as a layout failure.
- SRI provenance ledger QA 2026-08-16: modal opens from the headline SRI control; the expandable ledger presents all 18 inputs. Candidate sources are explicitly labelled REVIEW rather than live, manual values remain labelled MANUAL, and source links are limited to the four candidate publishers.
- ARC consistency QA 2026-08-16: after the official manual update, the header recalculated SRI to 57.0% (±3.1), the base scenario shifted to ~2034, and the AI panel renders GPT-5.6 at 92.5% for ARC-AGI-2. The prior 77.1% display is no longer present in the live HUD.
