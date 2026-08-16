# Mobile visual QA — 2026-08-16

- Viewport 390×844 renders the header, countdown and scenario switcher, but the AI, compute, news, robotics and fusion panels are unreachable in the captured viewport.
- Root cause to inspect: mobile layout retains fixed desktop viewport/overflow behaviour rather than a vertical scrollable flow.
- Priority: high — the product is not usable on a phone until core panels become scrollable and readable.
