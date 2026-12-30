# Spike 0 — Web Push on Cloudflare Free Plan

- **Task:** T0.4 (Phase 0 — Foundation and Spike)
- **Owner:** Architect
- **Branch:** `spike/t0.4-push-spike`
- **Status:** Complete — awaiting Tech Lead review (all measurements filled; real Android Chrome push verified)
- **Date:** 2026-12-30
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

> All values below were measured **live on the free Cloudflare Workers account** (pulled from Cloudflare Workers Observability `cpuTimeMs`, `wallTimeMs`, `outcome`, and Worker structured logs; self-sink returning `HTTP 201` with `compatibility_flags: ["global_fetch_strictly_public"]`). No secrets, `p256dh`, `auth`, IPs, or push endpoints are recorded.

| Variant | Pushes per invocation before an error | CPU ms per push | Subrequests used | Notes |
|---|---|---|---|---|
| Direct from tick, N = 1 | 1 / 1 OK (no error; 2 runs) | 9.0 ms/push (total 9 ms, 9 ms; wall 45–51 ms) | 1 | `outcome: ok`, `HTTP 201`; includes one-time P-256 key/setup overhead |
| Direct from tick, N = 10 | 10 / 10 OK (no error; 2 runs) | 1.10 ms/push (total 10–12 ms; wall 312–324 ms) | 10 | `outcome: ok`, `HTTP 201`; **at/above 10 ms Free CPU limit** (survived via isolate burst allowance) |
| Direct from tick, N = 25 | 25 / 25 OK (no error; 2 runs) | 1.12 ms/push (total 19–37 ms; wall 35–62 ms) | 25 | `outcome: ok`, `HTTP 201`; **1.9×–3.7× over 10 ms Free CPU limit** (isolate burst allowance is not reliable for production) |
| Direct from tick, N = 50 | 50 / 50 OK (no error; 2 runs) | 1.49 ms/push (total 53–96 ms; wall 79–155 ms) | 50 | `outcome: ok`, `HTTP 201`; **5.3×–9.6× over 10 ms Free CPU limit** and hits the **50 external subrequest cap** |
| Queue consumer, batch size = 1 | 1 / 1 OK per batch (10 invocations, 10/10 HTTP 201, 0 errors) | 1.80 ms/push avg (cold 7 ms; warm 1–2 ms, 1.22 ms/push warm avg) | 1 per consumer invocation | **10/10 invocations strictly ≤ 10 ms CPU.** Drained 10 msgs in 4 s (~0.40 s/msg, ~40 s est. for 100 msgs; corrected from initial ~0.27 s/msg note per T0.4-r1 Finding #1). Same 3 queue ops/msg as batch=10. |
| Queue consumer, batch size = 10 | 10 / 10 OK per batch (21 batches, 210/210 HTTP 201, 0 errors) | 0.49–0.92 ms/push (run 1 avg 4.9 ms/batch, range 4–8 ms; run 2 avg 9.2 ms/batch, range 7–17 ms; single-batch run 7 ms) | 10 per consumer invocation | Queues confirmed **available on Free plan** (10k ops/day, 24 h retention). 19/21 batches ≤ 10 ms CPU; 1 batch hit 12 ms and 1 cold batch hit 17 ms (`outcome: ok`). |

### Earlier Direct Diagnostic Run (before `global_fetch_strictly_public`, HTTP 404 self-sink)

Before adding `"compatibility_flags": ["global_fetch_strictly_public"]`, `fetch()` to the Worker's own `*.workers.dev` URL returned `HTTP 404` (Cloudflare error 1042 same-zone routing). Full VAPID ES256 + ECDH + AES-GCM crypto still ran in that pass:

- `N = 1`: `cpuTimeMs = 7 ms` (`7.00 ms/push`), `wallTimeMs = 22 ms`, `outcome: ok`
- `N = 10`: `cpuTimeMs = 13 ms` (`1.30 ms/push`), `wallTimeMs = 18 ms`, `outcome: ok`
- `N = 25`: `cpuTimeMs = 19 ms` (`0.76 ms/push`), `wallTimeMs = 25 ms`, `outcome: ok`
- `N = 50`: `cpuTimeMs = 34 ms` (`0.68 ms/push`), `wallTimeMs = 44 ms`, `outcome: ok`

### Config Finding for T0.5 (`limits.cpu_ms`)

- Setting `"limits": { "cpu_ms": 10 }` in `wrangler.jsonc` is **rejected by the Cloudflare API on Workers Free** (error `100328`). The Free plan enforces its 10 ms CPU limit automatically; `apps/api/wrangler.jsonc` should remove `"limits": { "cpu_ms": 10 }` in T0.5 / backend setup.

### Real Device Verification

| Device / OS | Browser / Mode | Variant | Result | Latency (s) | Notes |
|---|---|---|---|---|---|
| Infinix Note 50 Pro / Android 16 | Chrome | Direct (`/send-real`) | **PASS** — notification delivered (`GrowTracks Spike 0 (Direct)` / `Test push at UTC 1798636290`) | Not timed | Confirmed visually via device screenshot; server log: `HTTP 201`, `outcome: ok`, `cpuTimeMs: 11 ms`, `wallTimeMs: 92 ms` |
| — | — | Queue (`/send-real`) | _not run_ | — | Consumer path verified via 220 synthetic `HTTP 201` pushes (210 @ batch 10 + 10 @ batch 1) |

### 100-User Fan-Out Pass Criterion

- **Target:** 100 distinct-user notifications delivered within 2 minutes (120 s) with no limit errors, by either variant.
- **Direct variant result:** **Does not fit safely within Free CPU limit as a single invocation** — 100 pushes exceed the 50 external subrequest cap per invocation and `N = 25–50` already used 19–96 ms CPU (1.9×–9.6× over the 10 ms Free limit).
- **Queue variant result (`max_batch_size = 10`):** **PASS** (2 full runs, 100/100 `HTTP 201`, 0 errors, every batch `outcome: ok`):
  - **Run 1 (`queue-100-1798637616`):** Enqueued 100 msgs in `550 ms` (`cpuTimeMs: 6 ms`); drained across 10 batches of 10 in **5 seconds end-to-end** (target ≤ 120 s). Total consumer CPU: `49 ms` (avg `4.9 ms`/batch, `0.49 ms`/push).
  - **Run 2 (`queue-100-1798637790`):** Enqueued 100 msgs in `516 ms` (`cpuTimeMs: 1 ms`); drained across 10 batches of 10 in **14 seconds end-to-end** (target ≤ 120 s). Total consumer CPU: `92 ms` (avg `9.2 ms`/batch, `0.92 ms`/push).
- **Queue variant result (`max_batch_size = 1`, 10-msg CPU verification run `queue-10-1798638340`):** Enqueued 10 msgs in `553 ms` (`cpuTimeMs: 4 ms`); drained 10/10 `HTTP 201` across 10 single-message invocations in **4 seconds end-to-end** (1st/cold `7 ms`, remaining 9 warm `1–2 ms`; total `18 ms`, avg `1.80 ms/push` incl. cold / `1.22 ms/push` warm). **Every invocation stayed strictly ≤ 10 ms CPU.**

## Verdict

- **Status:** **PASS — via Queue consumer (`D-019` fallback #1)**
- **Direct from tick alone:** **FAIL** as a single-invocation 100-user fan-out (hits the 50 external subrequest cap and exceeds the 10 ms Free CPU limit starting around `N = 10`: 10–12 ms at `N = 10`, 19–37 ms at `N = 25`, 53–96 ms at `N = 50`).
- **Fallback recommendation per `D-019`:** Adopt step **(1) Queue consumer** on the Workers Free plan (confirmed available since Feb 4, 2026: 10,000 ops/day, 24 h retention). No need for step (2) staggered cron triggers or step (3) relaxing `$0`.
  - Pass criterion met **with large margin**: 100/100 notifications delivered in **5–14 seconds** (limit: 120 s) with **0 errors**.

## Observations for T0.5

- **Batch size tuning (`max_batch_size`):** Queue ops/day are counted **per message** (1 write + 1 read + 1 delete = 3 ops/msg), **not** per batch.
  - At `batch_size = 1`, every invocation stayed strictly `≤ 10 ms` CPU (1–2 ms warm, 7 ms cold) — zero reliance on isolate CPU burst allowance.
  - At `batch_size = 10`, 19/21 batches stayed `≤ 10 ms` CPU, with 1 batch at `12 ms` and 1 cold batch at `17 ms` (`outcome: ok`).
  - Recommendation for T0.5: set `max_batch_size = 1` (safest strict CPU compliance) or `max_batch_size = 5` (if higher burst throughput is needed, ~5 ms warm CPU), and re-check with real FCM/APNs endpoints in Phase 4.
- **`TICK_BATCH` / `SEND_BATCH` observations:**
  - Enqueuing 100 messages via `sendBatch()` took only **1–6 ms CPU** (516–550 ms wall time), so `TICK_BATCH = 50` (provisional) easily fits inside the cron tick's 10 ms CPU budget.
  - With the Queue consumer taking over step 4 of `ARCHITECTURE.md` §4B, `SEND_BATCH` maps to the Queue consumer `max_batch_size` (`1`–`5` recommended instead of provisional `25`).
- **Self-sink caveat:** Both benchmarks used the Worker's own `/sink` endpoint (`HTTP 201` on Cloudflare edge). Real browser push services (FCM/APNs/Mozilla) have higher network latency (wall time), which does **not** count toward CPU time; Queue's 15-minute wall time handles real network latency comfortably.
- **Subrequest cap:** Free plan allows 50 external `fetch()` subrequests per invocation (1,000 internal Cloudflare service calls such as D1). With Queue `max_batch_size = 1–5`, each consumer invocation uses at most ~5–10 external push `fetch()` calls even with multi-device users.
- **Queue free-tier math:** At 3 ops/msg (write + read + delete), 10,000 ops/day ≈ 3,333 messages/day. At 500 DAU × 3 ready events/day = 1,500 msgs/day → ~4,500 ops/day (45% of quota). Note the **24 h non-configurable retention** (well above our 2-minute delivery target).
- **Config bug caught:** Remove `"limits": { "cpu_ms": 10 }` from `apps/api/wrangler.jsonc` in T0.5 — Cloudflare rejects explicit `limits.cpu_ms` on Workers Free (error `100328`).
- **Library note for O-007:** `@pushforge/builder@2.0.5` (MIT, zero deps, Web Crypto API) delivered a real push to Android Chrome (`Infinix Note 50 Pro`, Android 16) with `HTTP 201` and ~0.5–1.8 ms CPU/push.
- **Do not finalize `ARCHITECTURE.md`, `TICK_BATCH` / `SEND_BATCH`, or close `O-004` / `O-007` until T0.5.**
- **Note on temporary Cloudflare resources:** After Tech Lead review of T0.4, clean up `growtracks-spike0-push-direct`, `growtracks-spike0-push-queue`, and queue `growtracks-spike0-push-q` per `spikes/push/README.md`.
