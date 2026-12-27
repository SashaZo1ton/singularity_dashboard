# Singularity Index — Operations Runbook

This runbook is for the project owner or a trusted maintainer. It describes the
safe operating path for data, alerts, quality checks and releases. It does not
permit values to be inferred or fabricated.

## Release gate

Run this before each release or after merging a substantial branch:

```bash
pnpm install --frozen-lockfile
pnpm verify
pnpm build
```

`pnpm verify` runs TypeScript, ESLint, Prettier and the complete Vitest suite.
A release is blocked if any of these steps fail. Inspect the dashboard at
320px, 390px and desktop width after changes to the layout, feed or timer.

## Updating the SRI inputs

The canonical inputs are in `shared/sri.ts`; they feed the HUD, the countdown,
the trend model and the JARVIS prompt. Do not duplicate a value in a component.

1. Find the primary source for a metric.
2. Check its publication date, measurement definition and unit.
3. Run a dry run before editing:

   ```bash
   pnpm metrics:update --dry-run
   pnpm metrics:update <metric-id>
   ```

4. Enter only a value that can be traced to the cited source. Values outside the
   plausible range are rejected; large changes require confirmation.
5. Run `pnpm verify`, then open the index trend modal and confirm that the
   displayed SRI, uncertainty band and scenario dates are coherent.

The owner can also use **Data Update Control → Manual Metric Review** to submit a reviewed value, publisher and HTTPS primary-source URL. The same server validation, provenance journal and SRI snapshot rules apply.

The header shows `STALE` when inputs have passed their freshness threshold.
Never hide or reset this signal merely to make the dashboard look current.

## Candidate automated sources

```bash
pnpm metrics:probe
```

A clean extraction is **not** approval. Before changing a descriptor to
`verified: true` in `shared/metricSources.ts`, compare the extracted value with
the publisher's page, confirm the unit and meaning match the SRI metric, and
record the review date. A failed probe changes no data by design.

Manual-only metrics remain manual until a stable, documented and
machine-readable primary source exists.

## News and breakthrough alerts

- The `AUTO` control and the manual refresh button are owner-only. They can
  crawl feeds, invoke enrichment and send an owner report.
- Keep alert thresholds and monitored domains in **Data Update Control → Alert
  Policy**. Do not set a low threshold solely to increase notification volume.
- The browser alert switch asks for explicit permission on the current device.
  It notifies only for `high` and `critical` alerts while the dashboard tab is
  inactive. It is not a replacement for background Web Push after the tab is
  closed.
- If a poor-quality article appears, add a narrow regression test to
  `server/newsClassifier.test.ts` before extending the noise filter. Avoid broad
  keywords that would suppress legitimate research.

## Scheduled collection

The in-process timer runs only while the server does, and Autoscale hosting
stops an idle site. A Manus website schedule calls `POST /api/scheduled/refresh`
to run the same refresh. The endpoint returns 503 until `HEARTBEAT_TASK_UID`
holds that schedule's id, and refuses every other caller.

- A refresh is skipped when one started within the last 48 minutes (5 for a
  scheduled call). A failed one, including one that read no feed, may be retried
  at once.
- Autoscale gives the process no CPU between requests, so runs started by a
  visit often stop halfway. The schedule is what collects news reliably.
- Scoring news uses at most `NEWS_AI_CALLS_PER_DAY` LLM calls per UTC day
  (`server/pipelineState.ts`), one per run. Articles beyond that stay unscored.

## Database and migrations

1. Back up production data before structural changes.
2. Change `drizzle/schema.ts` first.
3. Run `pnpm db:push` once to generate and apply the migration.
4. Review the generated SQL in `drizzle/` before release.
5. Verify expected tables and indexes through the database UI or a read-only
   query. Do not seed, invent or overwrite production news or metric data.

## Production configuration

Set `VITE_PUBLIC_SITE_URL` to the deployed canonical domain before production
builds so SEO files contain correct absolute URLs. Treat all credentials as
secrets; do not commit `.env` files. The current Forge-based LLM, storage and
notification adapters are platform integrations and should be isolated behind
adapters before moving to a non-Manus host.

## Incident response

| Symptom                                       | First action                                                                                |
| --------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Feed shows `SYNCING` for more than 30 seconds | Check `/api/trpc/news.list` and server logs; do not restart blindly.                        |
| Feed shows `OFFLINE`                          | Verify database connectivity and the public read procedure. The feed shows no sample cards. |
| SRI looks inconsistent                        | Confirm all call sites use `shared/sri.ts` and check the latest overlay in `metric_values`. |
| Source probe fails                            | Keep it unverified, record the failure and look for a documented endpoint.                  |
| Notifications are missing                     | Check the owner's alert policy, browser permission and whether the tab is inactive.         |

## Pre-publish checklist

- [ ] `pnpm verify` passes
- [ ] `pnpm build` passes
- [ ] No stale or unverified source is labelled live
- [ ] Desktop and mobile rendering reviewed
- [ ] Alert policy reviewed by the owner
- [ ] Canonical domain configured in `VITE_PUBLIC_SITE_URL`
- [ ] A checkpoint is saved before using the Publish button

## Deferred production integrations

| Capability                | Required configuration                          | Current safe fallback                                     | Enable only when                                                                          |
| ------------------------- | ----------------------------------------------- | --------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Background Web Push       | `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`         | Browser notifications while the dashboard tab is inactive | The owner explicitly wants alerts after a tab is closed and supplies VAPID keys securely. |
| Distributed rate limiting | `REDIS_URL` or a compatible managed KV endpoint | In-memory per-instance limits                             | The app is deployed to multiple concurrent instances or needs globally consistent quotas. |

Do not add either value to source control. Configure them through the deployment secret manager, then add an integration-specific test before enabling the corresponding feature.
