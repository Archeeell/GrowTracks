# Architecture

Owner: Architect role. Decisions D-006, D-007, D-013, D-019, D-024 in `DECISIONS.md` frame this document.

## 1. Overview

```
Browser (PWA + Service Worker)
   │  HTTPS                                   ▲ Web Push (VAPID)
   ▼                                          │
Cloudflare Worker  (apps/api, Hono) ──────────┘ via the browser vendor's push service
   ├─ serves static assets  (apps/web build)
   ├─ /api/v1/*  handlers
   ├─ scheduled() tick every minute ──► D1 (trackers, notification_outbox)
   │                                └─► Cloudflare Queue (NOTIFICATION_QUEUE)
   └─ queue() consumer (max_batch_size = 1) ──► D1 + Web Push
D1 (SQLite) ◄── Drizzle ◄── packages/db
```

One Worker serves the app, the API, the cron tick, and the Queue consumer. Static asset requests are free and unlimited per Cloudflare's pricing docs. Spike 0 (`docs/spikes/spike-0-push.md`) proved that direct push fan-out exceeds the 10 ms Free CPU limit starting around `N = 10` and hits the 50 external subrequest cap at `N = 50`; therefore **Cloudflare Queues consumer (`D-019` fallback #1)** is adopted as the production delivery architecture.

## 2. Stack

| Layer | Choice |
|---|---|
| Language | TypeScript everywhere |
| Web | React + Vite, PWA, service worker handles push |
| API | Hono on Cloudflare Workers |
| DB | Cloudflare D1 + Drizzle ORM |
| Queue | Cloudflare Queues (`max_batch_size = 1`, `max_retries = 0`) |
| Contract | Zod schemas in `packages/contract`, OpenAPI generated |
| Tests | Vitest (unit, integration), Playwright (E2E) |
| Monorepo | pnpm workspaces |
| CI | GitHub Actions |

### Library picks (O-007 — settled 2026-12-30)

All libraries are MIT-licensed, actively maintained, and compatible with our $0 / Workers / Zod v4 constraints:

| Concern | Pick | Version (checked 2026-12-30) | Why |
|---|---|---|---|
| Web Push on Workers | `@pushforge/builder` | `2.0.5` | MIT, **zero dependencies**, pure Web Crypto API (ES256 VAPID + ECDH P-256 + AES-GCM). Proven live in Spike 0 on Android Chrome (`HTTP 201`, ~1.2–1.8 ms CPU/push warm). Works with `fetch()` directly; no Node polyfills required. |
| i18n | `i18next` + `react-i18next` | `27.2.17` / `18.0.5` | MIT, industry standard, zero runtime deps on `i18next`, mature TypeScript key typing so EN/ID key parity checks (FR-12 AC2) are trivial. Watch initial JS budget (NFR-05 ≤ 200 KB gzipped) when bundling in Phase 3; swap to a lighter wrapper only if bundle measurement exceeds budget. |
| OpenAPI generator | `@asteasolutions/zod-to-openapi` (contract) + optional `@hono/zod-openapi` (router) | `9.3.0` / `1.7.3` | Both MIT and support Zod `^4.0.0`. `@asteasolutions/zod-to-openapi` lives inside `packages/contract` without coupling the contract to Hono (preserving the dependency rule `contract` imports nothing from the repo); `apps/api` can optionally wire `@hono/zod-openapi` if desired. |
| PWA plugin | `vite-plugin-pwa` | `2.0.0` | MIT, supports Vite 3–8 and Workbox 7.4+. Use `strategies: 'injectManifest'` so our custom service worker handles `push`, `notificationclick`, and offline app-shell caching (FR-11, §8). |

## 3. Repo layout

```
apps/web/            React PWA (Frontend owns)
apps/api/            Worker: API, cron tick, queue consumer (Backend owns)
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

### B. Notifier tick (every minute) & Queue consumer

Adopted architecture (Spike 0 verdict, `D-019` fallback #1): **the cron tick only claims due work and enqueues ID-only messages; the Queue consumer performs Web Push delivery.**

#### Producer: `scheduled()` tick (every minute)
1. `now = unixepoch()`.
2. **Claim due trackers by distinct user, not by tracker count:**
   - Select up to `TICK_USER_BATCH = 100` distinct `user_id` values that have at least one due tracker (`status='active' AND notified_at IS NULL AND ready_at <= now`), ordered by earliest `ready_at`, served by the partial index on `(ready_at) WHERE status='active' AND notified_at IS NULL` (`DATABASE.md`).
   - Why user-scoped instead of the old tracker-scoped `TICK_BATCH = 50`? One user harvesting/planting 60 trackers due at the same minute would have saturated a tracker-limited `TICK_BATCH = 50`, starving other users past the 2-minute target (G2 / NFR-01). Grouping by distinct `user_id` guarantees up to 100 users are notified per minute regardless of how many trackers each user has due.
   - For each claimed user, fetch all their due tracker IDs. Per `FR-09 AC2` and `D-003` ("one push per user per tick"), all due trackers for a user in that tick are grouped into one summary notification (total count + up to 3 world names), delivered once **per registered device** (each device receives one summary push per tick). `notification_outbox` stores `tracker_ids` (all due IDs), and the consumer derives the summary count and up to 3 world names from D1 without placing user or world data in the queue message.
   - **Per-device granularity & subscription cap:** Load the user's active `push_subscriptions` IDs (capped at `MAX_PUSH_SUBSCRIPTIONS_PER_USER = 5` per user).
     - If the user has **0 subscriptions**: in one D1 `batch()`, insert one `notification_outbox` row with `subscription_id = NULL` and `status = 'skipped'`, and set `notified_at = now` on the due trackers (the in-app READY badge still updates). Do **not** enqueue a message.
     - If the user has **1..5 subscriptions**: in one D1 `batch()`, insert one `notification_outbox` row per `(user_id, subscription_id)` (Phase 1 Database schema finalization adds nullable `subscription_id` and `lease_until` so retry state is tracked per device without duplicating pushes to devices that already succeeded), set `next_attempt_at = now`, `lease_until = now + OUTBOX_LEASE_SECONDS`, and set `notified_at = now` on the due trackers.
     - **Single retry owner (`max_retries = 0` on the queue consumer):** The app-level outbox in D1 is the **only** retry owner. Queue-level retries are disabled (`max_retries = 0`) so Cloudflare does not silently multiply retries on top of our outbox backoff.
3. **Enqueue ID-only messages (`sendBatch()`):**
   - Message body is strictly **ID-only**: `{ outbox_id: string }` (well under 100 bytes; zero `endpoint`, `p256dh`, `auth`, user names, or world names ever placed in the queue).
   - With up to `TICK_USER_BATCH = 100` claimed users and `MAX_PUSH_SUBSCRIPTIONS_PER_USER = 5` devices each, a tick can generate up to **500** new messages. Chunk them into sequential `sendBatch()` calls of at most **100 messages** (the Cloudflare `sendBatch` limit; Spike 0 measured 100 msgs in **1–6 ms CPU**).
   - **Partial/failed `sendBatch()` recovery:** Because `lease_until` is set when claiming in step 2, track which chunks succeed. If any `sendBatch()` call throws or fails, immediately clear `lease_until = NULL` (in one D1 `UPDATE ... WHERE id IN (...)`, chunked to ≤ 100 bound params) for the un-enqueued `outbox_id`s so the very next cron tick re-enqueues them instead of waiting the full `OUTBOX_LEASE_SECONDS = 120` s (protecting `NFR-01` ≤ 2 min latency).
4. **Re-enqueue due retries & expired leases:**
   - Separately from newly claimed work, select up to **`TICK_USER_BATCH` (`100`)** outbox rows where `status = 'pending' AND next_attempt_at <= now AND (lease_until IS NULL OR lease_until <= now)` (oldest first).
   - Atomically claim them by setting `lease_until = now + OUTBOX_LEASE_SECONDS` (`120 s`), then enqueue `{ outbox_id }` via `sendBatch()` (at most 100 msgs per call). Clear `lease_until = NULL` for any un-enqueued IDs if `sendBatch()` fails.
   - Because each enqueue advances `lease_until` past the delivery target, a slow consumer or delayed tick will not double-enqueue an in-flight row. If a consumer crashes before updating the row, the lease expires after 120 s and the next tick re-enqueues it.
5. Once an hour, prune `notification_outbox` rows older than 7 days (and expired `sessions`).
6. Log tick statistics only (claimed users, trackers, enqueued count, re-enqueued retries, enqueue failures, skipped count, duration) — never tokens, IDs tied to endpoints, or push payloads.

#### Consumer: `queue()` (`max_batch_size = 1`, `max_batch_timeout = 1`, `max_retries = 0`)
Each invocation receives exactly **1 message** (`{ outbox_id }`), keeping every invocation strictly within the 10 ms Free CPU limit (Spike 0: `1–2 ms` warm, `7 ms` cold; `10/10` invocations ≤ 10 ms) and using only **1 external `fetch()`** (vs 50 limit) plus a handful of internal D1 calls (vs 1,000 limit).

1. `now = unixepoch()`.
2. Load the outbox row by `outbox_id`, joined with its `push_subscription` (and owning `user_id` check).
   - If the row does not exist or `status != 'pending'`, call `msg.ack()` and return (idempotent).
   - If the subscription was deleted or removed, mark `status = 'skipped'`, `msg.ack()`, and return.
3. Build the Web Push payload using `@pushforge/builder` (MIT, zero deps, Web Crypto API) and send one `fetch()` to the subscription's HTTPS endpoint (validating `https:` per `SECURITY.md` S-11).
4. Handle the push service response, update D1, and **always call `msg.ack()`** (because the outbox owns retries, never the queue):
   - `201` (or `200`/`202` accepted): mark `status = 'sent'`, `sent_at = now`, update `last_success_at = now`, reset `failure_count = 0`.
   - `404` or `410` (Gone): delete that `push_subscription` row (FR-09 AC4) and mark outbox row `status = 'skipped'`.
   - `429`, `5xx`, or transient network error:
     - `attempts += 1`, increment `failure_count` on subscription.
     - If `attempts >= OUTBOX_MAX_ATTEMPTS` (`3`), mark `status = 'failed'`.
     - Otherwise keep `status = 'pending'`, set `next_attempt_at = now + backoff` (e.g., `60 s`, `300 s`), clear `lease_until = NULL`. The cron tick will re-enqueue it once `next_attempt_at <= now`.
   - `401` or `403` (likely VAPID key/subject misconfiguration): mark `status = 'failed'` and increment a dedicated `vapid_auth_error` counter in structured consumer logs so silent configuration errors are visible in monitoring/runbook checks.
   - Other non-retryable `4xx`: mark `status = 'failed'`.
5. Log outcome status code, error category (`vapid_auth_error` when `401`/`403`), attempt number, and duration — never `endpoint`, `p256dh`, `auth`, or tokens.

#### Phase 4 design requirement (from T0.4 review & T0.5)
Before Phase 4 exits, Backend/QA must verify:
1. A **100-message drain test at `max_batch_size = 1`** (Spike 0 only ran 100 msgs at `batch=10` and 10 msgs at `batch=1`; `4 s / 10 msgs = 0.40 s/msg`, ~40 s est. for 100 msgs, well under 120 s — must be measured live at `N = 100`).
2. **Real-device end-to-end push through the Queue consumer** (Android Chrome and iOS PWA where available), including real FCM/APNs endpoints and actual D1 reads/writes inside the consumer invocation so CPU (`≤ 10 ms`) is confirmed under production workload.

#### Queue operations budget (Free tier: 10,000 ops/day)
Every delivered message costs **3 ops** (1 write + 1 read + 1 delete; messages are < 100 bytes, well under the 64 KB billing chunk). Every app-level re-enqueue retry costs **+3 ops** (because it is a fresh message sent by the tick and acked by the consumer).

Baseline assumption (500 DAU, 3 ready events/user/day = 1,500 ready events/day):

| Scenario | Avg devices/user | Retry rate | Msgs/day | Ops/day (×3) | % of 10,000/day |
|---|---|---|---|---|---|
| 1 device, no retries | 1 | 0% | 1,500 | 4,500 | **45%** |
| 1 device, 10% retry | 1 | 10% | 1,650 | 4,950 | **49.5%** |
| 1.5 devices, 10% retry | 1.5 | 10% | 2,475 | 7,425 | **74.25%** |
| **2 devices, no retries** | 2 | 0% | 3,000 | 9,000 | **90%** |
| **2 devices, 10% retry** | 2 | 10% | 3,300 | **9,900** | **99%** |
| 2 devices, 15% retry | 2 | 15% | 3,450 | **10,350** | **103.5% (exceeds Free!)** |

**Budget implication (flag for Tech Lead / future scaling):** Per-device queue messages at `10,000 ops/day` hard-cap the Free plan at **~3,333 device deliveries/day** (including retries). At 500 DAU × 3 events/day:
- It fits comfortably at **1 device/user** (~45–50% of quota).
- At **2 devices/user**, it consumes **90–99%** of the daily Queue quota.
- Capping `MAX_PUSH_SUBSCRIPTIONS_PER_USER = 5` prevents abuse by a single account, and `max_retries = 0` prevents hidden queue-level retry amplification.
- **Note on Phase 1/4 mitigation:** If telemetry approaches 50% of 10,000 ops/day (per `DEVOPS.md`), switch from **one message per device** to **one message per user** (keeping `max_batch_size = 1`, where a single consumer fans out to up to 5 devices in parallel — still ≤ 5 external subrequests and ~5–8 ms CPU, cutting queue ops by 2×–5× at the cost of handling partial-device retry state in D1). Re-evaluate after Phase 4 real-device CPU measurements.

The outbox survives a crashed run, so a notification is never lost between claiming and delivery (NFR-07). A push that succeeded but failed to record `sent` may repeat; that is accepted (NFR-07).

### C. Login (no storage writes before success)
`/auth/:provider/start` creates `state` and a PKCE verifier, stores them in a short-lived (10 min) HMAC-signed cookie, and redirects. The callback verifies the cookie, exchanges the code, upserts `users` and `oauth_identities`, inserts a `sessions` row (SHA-256 of the random token), sets the session cookie, and redirects to `/`.

### D. Account deletion
One transaction deletes the user; `ON DELETE CASCADE` removes identities, sessions, worlds, trackers, subscriptions, and outbox rows. A test proves nothing remains.

## 5. Free-tier limits that shape the design

Re-verified from official Cloudflare developer docs on **2026-12-30** (`dateModified` stamped per page).

| Resource | Free limit | Source (last modified) | Consequence |
|---|---|---|---|
| Worker requests | 100,000/day (static assets free & unlimited); Error `1027` when exceeded | [Workers Limits](https://developers.cloudflare.com/workers/platform/limits/) (`2026-12-22`) | No polling; countdowns run client-side |
| CPU per invocation | 10 ms (HTTP & Cron; isolate has brief burst flexibility). **Do NOT set `limits.cpu_ms` on Free** (API error `100328`) | [Workers Limits](https://developers.cloudflare.com/workers/platform/limits/) (`2026-12-22`); Spike 0 live | Direct push fan-out exceeds 10 ms around `N=10`; Queue consumer `max_batch_size = 1` stays strictly ≤ 10 ms |
| Subrequests per invocation | **50 external** `fetch()`, **1,000 internal** Cloudflare services | [Workers Limits](https://developers.cloudflare.com/workers/platform/limits/) (`2026-12-22`); [2026-02-11 changelog](https://developers.cloudflare.com/changelog/post/2026-02-11-subrequests-limit/) | Direct 100-push hits 50 external cap; Queue `batch=1` uses 1 external `fetch()` |
| Simultaneous open connections | 6 waiting for response headers (freed once headers arrive) | [Workers Limits](https://developers.cloudflare.com/workers/platform/limits/) (`2026-12-22`); [2026-04-09 changelog](https://developers.cloudflare.com/changelog/post/2026-04-09-relaxed-connection-limiting/) | Multi-device or concurrent calls rarely block |
| Cron triggers | 5 per account (15 min max wall time) | [Workers Limits](https://developers.cloudflare.com/workers/platform/limits/) (`2026-12-22`) | 2/5 used (production + staging per D-024); 3 remaining |
| D1 databases / storage | 10 databases/account; 500 MB/db; 5 GB/account; **7-day Time Travel** | [D1 Limits](https://developers.cloudflare.com/d1/platform/limits/) (`2026-12-23`) | 2/10 DBs used (prod + staging); prune outbox & expired sessions |
| **D1 queries per invocation** | **1,000** (Free; `db.batch()` counts as 1 query) — *doc updated `2026-12-23`* | [D1 Limits](https://developers.cloudflare.com/d1/platform/limits/) (`2026-12-23`) | Still batch writes (`db.batch()`) to cut round-trips, latency, and keep cron tick under 10 ms CPU |
| D1 rows read / written | 5 M read/day; 100 k write/day (**hard-enforced since Sep 1, 2026**) | [D1 Pricing](https://developers.cloudflare.com/d1/platform/pricing/) (`2026-10-30`); [2026-09-01 changelog](https://developers.cloudflare.com/changelog/post/2026-09-01-d1-free-tier-limit-enforcement/) | Index every hot query; partial index for tick; batch outbox writes (per-device outbox rows add a small write multiplier per extra device, still well inside 100 k/day) |
| D1 query result / row / params | 50 MB result (enforced Nov 4, 2026); 2 MB row; 100 bound params/query; 30 s SQL duration | [D1 Limits](https://developers.cloudflare.com/d1/platform/limits/) (`2026-12-23`) | Chunk `IN (...)` clauses to ≤ 100 params (important when grouping up to 100 users) |
| KV writes | 1,000/day (100,000 reads/day; 1,000 ops/invocation) | [KV Limits](https://developers.cloudflare.com/kv/platform/limits/) (`2026-10-30`) | KV is not used for sessions or rate limits |
| **Queues** | **10,000 ops/day** (~3 ops/msg; 10,000 queues); **24 h non-configurable retention**; max `sendBatch` 100 msgs / 256 KB; max consumer batch 100; 15 min consumer wall time; 128 KB msg (64 KB/op chunk) | [Queues Limits](https://developers.cloudflare.com/queues/platform/limits/) (`2026-10-30`); [Queues Pricing](https://developers.cloudflare.com/queues/platform/pricing/) (`2026-10-30`); [2026-02-04 changelog](https://developers.cloudflare.com/changelog/post/2026-02-04-queues-free-plan/) | ~3,333 msgs/day total including retries; ID-only msgs (< 100 B); `max_retries = 0` so outbox owns retries |

> **Note on `compatibility_date` & `nodejs_compat`:** `apps/api/wrangler.jsonc` uses `"compatibility_date": "2026-12-27"`. Official docs state dates ≥ `2026-08-04` enable Node.js compatibility by default, though `@pushforge/builder` uses only Web Crypto API and requires zero Node APIs. Note: `D1 Limits` was last modified `2026-12-23` (showing **1,000** queries per Worker invocation on Free, with `db.batch()` counting as 1 query — aligned with the 1,000 internal subrequest limit from Feb 2026).

## 6. Spike 0: prove push on the free plan — VERDICT: PASS (Queue consumer)

Full measurements, live logs, and real-device screenshot confirmation: **`docs/spikes/spike-0-push.md`** (T0.4 Tech Lead PASS: `docs/reviews/T0.4-r1.md`).

- **Question:** can a free-plan Worker deliver Web Push to 100 distinct users within 2 minutes with no limit errors?
- **Result — Direct from tick:** **FAIL** as a single-invocation 100-user fan-out. Exceeds 10 ms Free CPU starting around `N = 10` (`10–12 ms` at `N=10`, `19–37 ms` at `N=25`, `53–96 ms` at `N=50`) and hits the **50 external subrequest cap** at `N = 50`.
- **Result — Queue consumer (`D-019` fallback #1):** **PASS**.
  - `max_batch_size = 10`: 2×100 msgs drained **100/100 `HTTP 201` in 5 s and 14 s** (target ≤ 120 s), 0 errors (`19/21` batches ≤ 10 ms CPU; 1 hit 12 ms, 1 cold hit 17 ms).
  - `max_batch_size = 1`: 10/10 `HTTP 201` in **4 s** (`1–2 ms` warm, `7 ms` cold; **10/10 strictly ≤ 10 ms CPU**; `4 s / 10 = 0.40 s/msg`, ~40 s est. for 100 msgs).
  - Real device push confirmed visually on **Infinix Note 50 Pro (Android 16, Chrome)** (`HTTP 201`, Direct path).
- **Decision (O-004 settled):** Adopt **Queue consumer (`D-019` fallback #1)** with `max_batch_size = 1`, `max_batch_timeout = 1`, `max_retries = 0`. No need for staggered cron triggers or relaxing `$0`.
- **Phase 4 carry-over requirement:** Verify a **100-message drain at `max_batch_size = 1`** and a **real-device push through the Queue consumer** (with D1 calls included) before exiting Phase 4.

## 7. Design rules

- **Server time is authoritative.** Clients compute only for display.
- **READY is derived** (`now ≥ ready_at` and `status='active'`), never stored.
- **Snapshot durations.** Trackers copy the catalog default at creation (D-014).
- **Idempotent actions.** Harvest on a non-READY tracker returns `conflict`, so retries cannot double-apply.
- **Constants** live in `packages/contract/src/limits.ts`: `MAX_WORLDS_PER_USER=50`, `MAX_TRACKERS_PER_USER=300`, `MAX_PUSH_SUBSCRIPTIONS_PER_USER=5`, `WORLD_NAME_MIN_LENGTH=1`, `WORLD_NAME_MAX_LENGTH=24`, `WORLD_NAME_PATTERN=/^[A-Z0-9]+$/`, `DURATION_MIN_SECONDS=31`, `DURATION_MAX_SECONDS=31536000`, `LABEL_MAX=40`, `PLANTED_AT_FUTURE_TOLERANCE_SECONDS=60`, `TICK_USER_BATCH=100` (`TICK_BATCH` alias), `SEND_BATCH=1` (Queue `max_batch_size`), `OUTBOX_LEASE_SECONDS=120`, `OUTBOX_MAX_ATTEMPTS=3`.
- **Single retry owner.** Queue consumer uses `max_retries = 0` and always calls `msg.ack()` after persisting outcome; D1 outbox owns backoff and retry scheduling via lease re-enqueue.
- **ID-only queue messages.** Queue payloads contain only `{ outbox_id }`. Never put endpoints, keys, tokens, or user data in a queue message.
- **No `limits.cpu_ms` in `wrangler.jsonc`.** Workers Free rejects it with error `100328`.
- **Distinct queue names per env.** `queues` and `d1_databases` are non-inheritable in Wrangler and must be declared explicitly for `dev`, `staging`, and `production`.
- **Budgets.** Every handler, tick, and consumer stays within 50 external subrequests, 1,000 internal subrequests/D1 queries, and the 10 ms CPU limit; record measured numbers in the PR.
- **Errors** follow `API-CONTRACT.md`. Internal errors never leak details to clients.

## 8. PWA notes

The service worker caches the app shell and handles `push` and `notificationclick`. Opening a notification focuses the dashboard filtered to READY. iOS push works only for an installed PWA (iOS 16.4+), which is why FR-11 includes onboarding.
