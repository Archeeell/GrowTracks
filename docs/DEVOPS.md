# DevOps

Owner: DevOps role. Decisions: D-006, D-007, D-011.

## Environments

| Env | Where | Notes |
|---|---|---|
| Local | `wrangler dev` with local D1 | `.dev.vars` holds secrets |
| Staging | A second Worker and D1 on `workers.dev` (O-005: feasible) | Used for notification latency tests; low traffic only |
| Production | Cloudflare Workers on `workers.dev` | Deployed from tags |

**O-005 Investigation (2026-12-27):** Staging environment is **feasible** within Cloudflare free tier limits (source: Cloudflare Workers Platform documentation retrieved via Context7).

Free tier allows:
- 100 Workers per account (need 2: staging + production = 2%)
- 10 D1 databases per account (need 2: staging + production = 20%)
- 5 Cron Triggers per account (need 2: staging + production = 40%)
- 100,000 requests/day (shared across all workers)
- 5M D1 rows read/day (shared)
- 100k D1 rows written/day (shared)

With staging enabled for limited testing (~1-2k requests/day, ~50k reads, ~5k writes):
- Total requests: ~13.4k/day (13.4% of limit)
- Total D1 reads: ~350k/day (7% of limit)
- Total D1 writes: ~15k/day (15% of limit)

**Recommendation:** Enable staging with the constraint that it receives minimal traffic (manual testing and notification latency verification only). Cron trigger usage at 40% (2 of 5) leaves limited room for future expansion but is acceptable for MVP.

## CI (GitHub Actions, public repo)

On every PR: install (frozen lockfile) → lint → typecheck → unit and integration tests → build → `pnpm audit` (fail on High) → secret scan. Playwright E2E is deferred until Phase 3 (`T3.8`, `tests/e2e/`); when added, re-add the `e2e` job using a valid trigger (e.g. `paths:` filter, `git diff --name-only`, or SHA-pinned `dorny/paths-filter`) to run on PRs touching `apps/` and always at phase exits.
Deploy: manual approval from a tagged release; migrations apply before the Worker deploys.

## Secrets

| Name | Used by |
|---|---|
| `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET` | Login |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Login |
| `COOKIE_SIGNING_SECRET` | OAuth state cookie |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | Web Push |
| `ADMIN_OAUTH_IDS` | Admin gate |

Production: `wrangler secret put`. CI never receives production secrets except the deploy token, which is scoped to this project.

## Free-tier budget (illustrative; DevOps recomputes in Phase 0)

Assumptions: 500 daily active users, about 20 API calls each, about 3 ready events per user per day.

| Resource | Limit | Estimated use |
|---|---|---|
| Worker requests | 100,000/day | about 10,000 API calls + 1,440 cron ticks |
| D1 rows read | 5 M/day | about 0.3 M |
| D1 rows written | 100 k/day | about 10 k (actions, notified marks, outbox, session refresh) |
| Queue ops (if used) | 10,000/day | about 3,000 |

Re-verify limits at every phase gate (R4). If any estimate exceeds 50% of a limit, raise it to the Tech Lead.

## Monitoring (no paid tools)

- Cloudflare dashboard for requests, errors, and D1 usage.
- `/api/v1/health` reports last tick time (updated at most every 5 minutes, budgeted).
- The person checks the dashboard weekly after launch; the runbook says what to look for.

## Runbook (completed in Phase 7)

| Symptom | First checks |
|---|---|
| No pushes arrive | Tick running? Outbox pending growth? VAPID secrets set? Daily limit hit? |
| API 1027 errors | Daily request limit reached; look for floods; rate limiting |
| D1 errors | Daily read/write limit; sessions or outbox growth; pruning job |
| Login fails | OAuth redirect URIs, client secrets, clock skew |

**Rollback:** redeploy the previous tag; migrations are forward-only, so schema fixes ship as new migrations. Catalog data is reproducible from the seed. Confirm D1's point-in-time restore window for the free plan in Phase 0.
