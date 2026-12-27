# Architecture

Owner: Architect role. Decisions D-006, D-007, D-013, D-019 in `DECISIONS.md` frame this document.

## 1. Overview

```
Browser (PWA + Service Worker)
   │  HTTPS                                   ▲ Web Push (VAPID)
   ▼                                          │
Cloudflare Worker  (apps/api, Hono) ──────────┘ via the browser vendor's push service
   ├─ serves static assets  (apps/web build)
   ├─ /api/v1/*  handlers
   ├─ scheduled() tick every minute ──► D1 (trackers, notification_outbox)
   └─ queue consumer  (only if Spike 0 requires it)
D1 (SQLite) ◄── Drizzle ◄── packages/db
```

One Worker serves the app, the API, and the cron tick. The Architect confirms in Phase 0 that this single-Worker layout fits the free limits; static asset requests are free and unlimited per Cloudflare's pricing docs.

## 2. Stack

| Layer | Choice |
|---|---|
| Language | TypeScript everywhere |
| Web | React + Vite, PWA, service worker handles push |
| API | Hono on Cloudflare Workers |
| DB | Cloudflare D1 + Drizzle ORM |
| Contract | Zod schemas in `packages/contract`, OpenAPI generated |
| Tests | Vitest (unit, integration), Playwright (E2E) |
| Monorepo | pnpm workspaces |
| CI | GitHub Actions |

Library picks (Web Push on Workers, i18n, OpenAPI generator, PWA plugin) are open item O-007.

## 3. Repo layout

```
apps/web/            React PWA (Frontend owns)
apps/api/            Worker: API, cron tick, optional queue consumer (Backend owns)
packages/contract/   Zod schemas, limits, generated OpenAPI, mocks (Architect owns)
packages/db/         Drizzle schema, migrations, seed (Database owns)
tools/catalog-import/ local one-time items extraction script (Database owns)
tests/e2e/           Playwright (QA owns)
tests/acceptance/    PRD-derived tests (QA owns)
spikes/              throwaway experiments, never imported by apps
docs/                this documentation
```

Dependency rule: `web → contract`; `api → contract, db`; `db` and `contract` import nothing from the repo. `web` never imports `api` or `db`.

## 4. Runtime flows

### A. Request
Browser → Worker → session cookie lookup (D1) → Zod validation → service function → D1 query scoped by `user_id` → Zod-validated response. Every tracker response includes `server_time`. The client stores `offset = server_time - Date.now()` and derives READY locally for display. Notification decisions are made by the server only.

### B. Notifier tick (every minute)
1. `now = unixepoch()`.
2. Select due trackers: `status='active' AND notified_at IS NULL AND ready_at <= now`, oldest first, `LIMIT TICK_BATCH`, served by the partial index in `DATABASE.md`.
3. Group by `user_id`. In one D1 `batch()` (atomic) per user: insert one `notification_outbox` row listing the tracker IDs and set `notified_at = now` on them.
4. Process pending outbox rows (`next_attempt_at <= now`, up to `SEND_BATCH` per invocation): load the user's subscriptions, send a VAPID-signed push to each.
   - 201: mark `sent`.
   - 404 or 410: delete that subscription.
   - 429 or 5xx: `attempts += 1`, back off; after 3 attempts mark `failed`.
   - No subscription: mark `skipped` (the in-app badge still shows READY).
5. Once an hour, delete outbox rows older than 7 days.
6. Log tick statistics (counts, duration), never tokens or endpoints.

The outbox survives a crashed run, so a notification is never lost between steps 3 and 4. A push that succeeded but was not marked may repeat; that is accepted (NFR-07).

Queue variant (if Spike 0 requires it): step 4 moves to a queue consumer. The tick only enqueues outbox IDs, and each consumer invocation gets its own CPU and subrequest budget.

### C. Login (no storage writes before success)
`/auth/:provider/start` creates `state` and a PKCE verifier, stores them in a short-lived (10 min) HMAC-signed cookie, and redirects. The callback verifies the cookie, exchanges the code, upserts `users` and `oauth_identities`, inserts a `sessions` row (SHA-256 of the random token), sets the session cookie, and redirects to `/`.

### D. Account deletion
One transaction deletes the user; `ON DELETE CASCADE` removes identities, sessions, worlds, trackers, subscriptions, and outbox rows. A test proves nothing remains.

## 5. Free-tier limits that shape the design

Verified from Cloudflare docs in Dec 2026. Task T0.5 re-verifies and date-stamps this table.

| Resource | Free limit | Consequence |
|---|---|---|
| Worker requests | 100,000/day (static assets free) | No polling; countdowns run client-side |
| CPU per invocation | 10 ms | Push signing and batching must be measured |
| Subrequests per invocation | 50 | At most ~50 outbound calls (D1 and push) per invocation |
| Cron triggers | 5 per account, down to every minute | One trigger for the tick |
| D1 rows read | 5 M/day | Index every hot query |
| D1 rows written | 100 k/day | Few writes per action; cap outbox churn |
| D1 storage | 500 MB per database | Prune outbox and expired sessions |
| KV writes | 1,000/day | KV is not used |
| Queues | 10,000 ops/day, about 3 ops per message, 24 h retention | About 3,300 messages/day if the queue variant is needed |

## 6. Spike 0: prove push on the free plan

**Question:** can a free-plan Worker deliver Web Push to many users each minute?

**Setup:** a throwaway Worker in `spikes/push/` with real subscriptions from the person's devices (fake endpoints for scale tests where the push service allows).

**Measure** (record in `docs/spikes/spike-0-push.md`):

| Variant | Pushes per invocation before an error | CPU ms per push | Subrequests used | Notes |
|---|---|---|---|---|
| Direct from tick, N = 1, 10, 25, 50 | | | | |
| Queue consumer, batch sizes 1, 10 | | | | |

**Pass:** 100 distinct-user notifications delivered within 2 minutes with no limit errors, by either variant.

**Fallback ladder (D-019):** (1) queue consumer; (2) staggered cron triggers within the 5-trigger quota; (3) the person decides whether to relax the $0 rule. Phase 1 does not start until the verdict is recorded.

## 7. Design rules

- **Server time is authoritative.** Clients compute only for display.
- **READY is derived** (`now ≥ ready_at` and `status='active'`), never stored.
- **Snapshot durations.** Trackers copy the catalog default at creation (D-014).
- **Idempotent actions.** Harvest on a non-READY tracker returns `conflict`, so retries cannot double-apply.
- **Constants** live in `packages/contract/src/limits.ts`: `MAX_WORLDS_PER_USER=50`, `MAX_TRACKERS_PER_USER=300`, `WORLD_NAME_MIN_LENGTH=1`, `WORLD_NAME_MAX_LENGTH=24`, `WORLD_NAME_PATTERN=/^[A-Z0-9]+$/`, `DURATION_MIN_SECONDS=31`, `DURATION_MAX_SECONDS=31536000`, `LABEL_MAX=40`, `PLANTED_AT_FUTURE_TOLERANCE_SECONDS=60`, `TICK_BATCH` (provisional `50`), `SEND_BATCH` (provisional `25`; both tuned after Spike 0).
- **Budgets.** Every handler and the tick stay within 50 subrequests and the CPU limit; record measured numbers in the PR.
- **Errors** follow `API-CONTRACT.md`. Internal errors never leak details to clients.

## 8. PWA notes

The service worker caches the app shell and handles `push` and `notificationclick`. Opening a notification focuses the dashboard filtered to READY. iOS push works only for an installed PWA (iOS 16.4+), which is why FR-11 includes onboarding.
