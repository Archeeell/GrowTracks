# Handoff

The last agent session updates this file before it ends. The next session, in any tool, starts here after `AGENTS.md`.

## Current state

- **Phase:** 0 (Foundation and Spike), in progress.
- **Last role:** Tech Lead.
- **Last session summary:** Completed **T0.4 round 1 review** on branch `spike/t0.4-push-spike` (`9855f94`, `97fca60`) — **verdict: PASS** (`docs/reviews/T0.4-r1.md`). Zero Blockers, zero Majors, 4 non-blocking Minor findings/carry-overs (`0.27` vs `0.40 s/msg` wording on `batch=1`, Phase 4 real-device Queue + 100-msg re-check, D1/keygen CPU caveat, `.dev.vars.example` route comment). Scope boundaries, `S-09`/`S-11`/`S-12`, internal math, `pnpm run check`, and `spikes/push` typecheck all verified. Ready to merge to `main` (not yet merged).

## Next task

1. **Merge `spike/t0.4-push-spike` into `main`** (Tech Lead PASS recorded in `docs/reviews/T0.4-r1.md`), and delete the temporary deployed Cloudflare spike Workers/queue (`growtracks-spike0-push-direct`, `growtracks-spike0-push-queue`, `growtracks-spike0-push-q`).
2. After T0.4 merges: **T0.5 (Architect)** — update `docs/ARCHITECTURE.md` with Queue consumer verdict, re-verify/date-stamp the free-tier table, settle `O-004` and `O-007`, and remove `"limits": { "cpu_ms": 10 }` from `apps/api/wrangler.jsonc` (Cloudflare rejects it on Workers Free with error `100328`).

## Done since the last gate

- **T0.4 complete — Tech Lead PASS (round 1: `docs/reviews/T0.4-r1.md`, branch `spike/t0.4-push-spike`, ready to merge to `main`):**
  - Isolated spike package in `spikes/push/` (excluded from `pnpm-workspace.yaml`; root `package.json` and `pnpm-lock.yaml` untouched) with exact pinned versions: `wrangler@4.177.0`, `@pushforge/builder@2.0.5`, `@cloudflare/workers-types@5.20261223.1`, `typescript@5.9.3`.
  - Added `"compatibility_flags": ["global_fetch_strictly_public"]` so self-sink `fetch()` returns `HTTP 201` instead of `404` (error 1042), and removed `"limits": { "cpu_ms": 10 }` (rejected by Cloudflare API on Workers Free with error `100328`).
  - Live measurements pulled from Cloudflare Workers Observability (self-sink, `HTTP 201`):
    - Direct: `N=1` (`9 ms`, `1` subreq), `N=10` (`10–12 ms`), `N=25` (`19–37 ms`), `N=50` (`53–96 ms`, hits 50 external subreq cap). Exceeds 10 ms Free CPU limit starting around `N=10`.
    - Queue `max_batch_size = 10` (2×100 + 1×10 msgs = 210/210 `201`, 0 errors): 100/100 drained in **5 s** (avg `4.9 ms`/batch, `4–8 ms`) and **14 s** (avg `9.2 ms`/batch, `7–17 ms`).
    - Queue `max_batch_size = 1` (10 msgs = 10/10 `201`, 0 errors): drained in **4 s** (`1–2 ms` warm, `7 ms` cold, avg `1.80 ms/push`; **10/10 strictly ≤ 10 ms CPU**).
  - Real device push confirmed visually on **Infinix Note 50 Pro (Android 16, Chrome)** (`HTTP 201`, `outcome: ok`, `cpuTimeMs: 11 ms`, `wallTimeMs: 92 ms`).
  - Verdict in `docs/spikes/spike-0-push.md`: **PASS via Queue consumer (`D-019` fallback #1)**. Did not touch `docs/ARCHITECTURE.md` or close `O-004`/`O-007`.
- Planning documents created (PRD, architecture, design, database, API, security, testing, DevOps, roadmap, roles, phase tasks).
- **T0.1 complete — Tech Lead PASS (round 2: `docs/reviews/T0.1-r2.md`, merged to `main` at `1d0cfdc`):**
  - D-021: Primary source `https://growtopia.fandom.com/wiki/Worlds` (retrieved 2026-12-27), provisional wording removed, GrowTracks UX normalization and non-mirrored reserved names noted.
  - D-022: Exact URLs (`Science_Station`, `Legendary_Wizard`, Ubisoft FAQ 977), corrected rounding (`8,006,000 s` ≈ `92.7 days`), disabled wiki infoboxes (Feb 2025) flagged for Phase 1 seed cross-check (O-003).
  - D-023 & FR-05 AC2: Explicit cross-references added (`D-018`, `NFR-06`, `S-01`, `D-022`).
  - `DATA-SOURCES.md`: Standardized status `Draft — not cleared`, aligned `local-itemsdat` minimal facts wording, added Ubisoft FAQ 977 and `https://www.fandom.com/licensing` notes (no seed files committed).
  - Round 1 Majors #1/#2 and Minors #3–#6 all resolved; one non-blocking Minor carry-over note for Phase 1.
- **T0.2 complete — Tech Lead PASS (round 2: `docs/reviews/T0.2-r2.md`):** Monorepo scaffold merged to `main` at `e93b3e3`.
- **T0.3 complete — Tech Lead PASS (round 1: `docs/reviews/T0.3-r1.md`, merged via PR #1):**
  - **CI workflow** (`.github/workflows/ci.yml`): GitHub Actions with pnpm/action-setup, Node 22+, frozen lockfile, `pnpm run check`, `pnpm audit --audit-level=high`, Gitleaks secret scanning. All checks green on PR.
  - **Wrangler config** (`apps/api/wrangler.jsonc`): dev/staging/production environments with D1 bindings, cron trigger, queue binding commented (pending Spike 0).
  - **`.dev.vars.example`** created matching `.env.example`.
  - **O-005 decided as D-024**: Staging feasible (2% Workers, 20% D1, 40% cron). Documented in DEVOPS.md.
  - All GitHub Actions pinned with SHA256 hashes; least-privilege permissions.
  - No new dependencies added (S-12 compliant).

## Blockers

- Person verification still needed for `DATA-SOURCES.md` before Phase 1 (O-003).
- Reminder: after Tech Lead review of T0.4, delete the temporary deployed spike Workers (`growtracks-spike0-push-direct`, `growtracks-spike0-push-queue`) and queue (`growtracks-spike0-push-q`).

## Proposed decision changes

None.

## Notes for the next session

- **T0.3 CI details:**
  - GitHub Actions pinned versions: `checkout@v4.2.2` (SHA: `11bd71901bbe5b1630ceea73d27597364c9af683`), `pnpm/action-setup@v4.0.0` (SHA: `fe02b34f77f8bc703788d5817da081398fad5dd2`), `setup-node@v4.1.0` (SHA: `39370e3970a6d050c480ffad4ff0ed4d3fdee5af`), `gitleaks-action@v2.3.6` (SHA: `44c470ffc35caa8b1eb3e8012ca53c2f9bea4eb5`).
  - E2E job condition uses `contains(github.event.pull_request.files.*.filename, 'apps/')` — may need refinement when E2E tests exist.
  - CI uses `pnpm/action-setup` without explicit version (reads from `packageManager` field per pnpm docs).
  - `pnpm audit` currently passes with no vulnerabilities; threshold set to `--audit-level=high` per DEVOPS.md.
- **Wrangler config notes:**
  - Database IDs are placeholders (`REPLACE_WITH_*_D1_DATABASE_ID`); real IDs added when person creates D1 databases in Phase 0.
  - Queue binding commented out; uncomment after Spike 0 verdict (D-019) if queue consumer is needed.
  - Compatibility date set to `2024-12-01` (conservative, can update closer to deployment).
  - `main: "src/index.ts"` assumes Worker entry point at `apps/api/src/index.ts` (Backend will implement in later phases).
- **Staging environment (D-024):**
  - Cron trigger usage now at 40% (2 of 5 free-tier limit); limited room for future expansion.
  - Staging must remain minimal traffic to stay within budget; not for load testing.
  - Total estimated usage with staging: ~13.4k req/day (13.4%), ~350k D1 reads/day (7%), ~15k D1 writes/day (15%).
- **Architect (T0.5 handoff from Spike 0):**
  - `TICK_BATCH`: enqueuing 100 msgs via `sendBatch()` took only **1–6 ms CPU**, so `TICK_BATCH = 50` easily fits inside the cron tick's 10 ms Free CPU limit.
  - `SEND_BATCH`: with Queue consumer handling step 4, map to `max_batch_size`. Recommend `1` (strictly ≤ 10 ms CPU on every invocation including cold start) or `5` (~5 ms warm CPU). Queue ops/day depend on messages (3 ops/msg), not batch size.
  - Config fix needed in T0.5: remove `"limits": { "cpu_ms": 10 }` from `apps/api/wrangler.jsonc` — Cloudflare API rejects explicit `limits.cpu_ms` on Workers Free (error `100328`).
  - Free-tier table updates for T0.5: Feb 2026 subrequest split (50 external / 1,000 internal Cloudflare services), Apr 2026 relaxed 6-connection rule, and Feb 2026 Queues Free Plan availability (10,000 ops/day, 24 h retention, 10,000 queues).
  - O-007 library pick observation: `@pushforge/builder@2.0.5` (MIT, zero deps, Web Crypto API) delivered a real push to Android Chrome (`Infinix Note 50 Pro`, Android 16) with `HTTP 201` and ~0.5–1.8 ms CPU/push.
  - `spikes/push/` uses `pnpm --ignore-workspace install --lockfile=false` to keep `wrangler` out of root `package.json` and `pnpm-lock.yaml`.
  - No secrets, IPs, or push subscriptions were committed to the repo.
- **Person action (before Phase 1):** Verify DATA-SOURCES.md sources for O-003.
