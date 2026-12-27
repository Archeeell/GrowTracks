# Spike 0 — Web Push on Cloudflare Free Plan

- **Task:** T0.4 (Phase 0 — Foundation and Spike)
- **Owner:** Architect
- **Branch:** `spike/t0.4-push-spike`
- **Status:** In progress — awaiting human Wrangler login, VAPID secret setup, live deployment measurements, and phone confirmation
- **Date:** 2026-12-27
- **Spike code:** `spikes/push/` (isolated from root workspace; never imported by `apps/` or `packages/`)
- **Web Push library tested:** `@pushforge/builder@2.0.5` (MIT, zero dependencies, Web Crypto API — ES256 VAPID + ECDH P-256 + AES-GCM)
- **CLI version:** `wrangler@4.177.0` (installed only in `spikes/push/package.json`)

## Question (`docs/ARCHITECTURE.md` §6)

Can a free-plan Cloudflare Worker deliver Web Push notifications to many users each minute (specifically: **100 distinct-user notifications within 2 minutes with no limit errors**)?

## Verified Free-Tier Limits (Cloudflare Docs, retrieved 2026-12-27)

| Resource | Free-tier limit | Source |
|---|---|---|
| Worker requests | 100,000/day (static assets free & unlimited) | [Workers Limits](https://developers.cloudflare.com/workers/platform/limits/) |
| CPU time per HTTP / Cron invocation | 10 ms | [Workers Limits](https://developers.cloudflare.com/workers/platform/limits/) |
| Subrequests per invocation | **50 external**, 1,000 internal Cloudflare services | [Workers Limits](https://developers.cloudflare.com/workers/platform/limits/), [2026-02-11 changelog](https://developers.cloudflare.com/changelog/post/2026-02-11-subrequests-limit/) |
| Simultaneous open connections | 6 (freed once response headers arrive, per Apr 2026 update) | [2026-04-09 changelog](https://developers.cloudflare.com/changelog/post/2026-04-09-relaxed-connection-limiting/) |
| Cron triggers | 5 per account, down to every minute | [Workers Limits](https://developers.cloudflare.com/workers/platform/limits/) |
| Wall time (Cron / Queue consumer) | 15 minutes | [Workers Limits](https://developers.cloudflare.com/workers/platform/limits/) |
| **Cloudflare Queues** | **Available on Workers Free** (since Feb 4, 2026): **10,000 ops/day** (~3 ops/msg = ~3,333 msgs/day), up to 10,000 queues, **24 h non-configurable retention**, max consumer batch size 100, max `sendBatch` 100 msgs / 256 KB | [2026-02-04 changelog](https://developers.cloudflare.com/changelog/post/2026-02-04-queues-free-plan/), [Queues Pricing](https://developers.cloudflare.com/queues/platform/pricing/), [Queues Limits](https://developers.cloudflare.com/queues/platform/limits/) |

> **Important note for T0.5 / `D-019`:** Cloudflare Queues is confirmed **available on the Workers Free plan** as of Feb 4, 2026, with 10,000 ops/day and 24 h retention. Queue consumers share per-invocation Worker CPU limits (note: on Paid it defaults to 30 s; on Free verify live behavior during this spike whether the 10 ms CPU limit applies per consumer batch invocation).

## Measurement Table

> All values below must come from **live runs on the free Cloudflare Workers account** (using `wrangler tail` / Workers Logs for `cpuTimeMs` and `outcome`, plus endpoint response JSON for `signMs` / `fetchMs` / status counts). Do not commit secrets, `p256dh`, `auth`, or push endpoints.

| Variant | Pushes per invocation before an error | CPU ms per push | Subrequests used | Notes |
|---|---|---|---|---|
| Direct from tick, N = 1 | _pending live run_ | _pending_ | _pending_ | |
| Direct from tick, N = 10 | _pending live run_ | _pending_ | _pending_ | |
| Direct from tick, N = 25 | _pending live run_ | _pending_ | _pending_ | |
| Direct from tick, N = 50 | _pending live run_ | _pending_ | _pending_ | Watch for 50 external subrequest limit / `exceededCpu` |
| Queue consumer, batch size = 1 | _pending live run_ | _pending_ | _pending_ | Queues confirmed available on Free plan (10k ops/day, 24h retention) |
| Queue consumer, batch size = 10 | _pending live run_ | _pending_ | _pending_ | Measure total elapsed time to drain 100 messages |

### Real Device Verification

| Device / OS | Browser / Mode | Variant | Result | Latency (s) | Notes |
|---|---|---|---|---|---|
| _pending_ | _pending_ | Direct (`/send-real`) | _pending_ | _pending_ | Confirm notification arrived on phone |
| _pending_ | _pending_ | Queue (`/send-real`) | _pending_ | _pending_ | Optional end-to-end queue check |

### 100-User Fan-Out Pass Criterion

- **Target:** 100 distinct-user notifications delivered within 2 minutes (120 s) with no limit errors, by either variant.
- **Direct variant result:** _pending live run_
- **Queue variant result:** _pending live run_

## Verdict

- **Status:** **PENDING** (live Cloudflare measurements and phone confirmation have not run yet because Wrangler is not authenticated in this environment).
- **Fallback recommendation per D-019:** _pending measured results_.
  - Ladder: (1) queue consumer; (2) staggered cron triggers within the 5-trigger quota; (3) person decides whether to relax $0.

## Preliminary Observations for T0.5 (to validate after live run)

- **Subrequest cap:** Free plan allows 50 external `fetch()` subrequests per invocation. Because D1 calls are internal Cloudflare service calls (separate 1,000 limit per Feb 2026 changelog), push delivery `fetch()` calls dominate the 50 external limit. Even without CPU pressure, `SEND_BATCH` in a single direct invocation **must stay well below 50** (e.g. `20–25` max if users have 1–2 subscriptions each).
- **Queue free-tier math:** At 3 ops/msg (write + read + delete), 10,000 ops/day ≈ 3,333 messages/day. The `DEVOPS.md` estimate (500 DAU × 3 ready events/day = 1,500 msgs/day) consumes ~4,500 ops/day (45% of quota).
- **Queue + CPU isolation:** With `max_batch_size = 1` or `10`, each consumer batch runs in its own invocation and receives its own 10 ms CPU + 50 external subrequest budget — making Queue consumer the primary D-019 fallback if Direct hits `exceededCpu` or subrequest errors below N = 50.
- **Do not finalize `TICK_BATCH` / `SEND_BATCH` or close O-004 / O-007 until live numbers replace `_pending_`.**
