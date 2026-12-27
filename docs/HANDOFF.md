# Handoff

The last agent session updates this file before it ends. The next session, in any tool, starts here after `AGENTS.md`.

## Current state

- **Phase:** 0 (Foundation and Spike), in progress.
- **Last role:** Architect.
- **Last session summary:** Started **T0.4 (Spike 0)** on branch `spike/t0.4-push-spike` (not merged). Created isolated throwaway spike in `spikes/push/` with pinned `wrangler@4.177.0` and `@pushforge/builder@2.0.5` (root `package.json` and `pnpm-lock.yaml` untouched), verified current Cloudflare Workers & Queues free-tier limits via Cloudflare docs, and drafted `docs/spikes/spike-0-push.md`. Blocked on human steps: `wrangler login`, setting VAPID/admin secrets, live deployment measurement runs, and real phone push confirmation.

## Next task

1. **T0.4 (Architect, continuation in same branch `spike/t0.4-push-spike`):** After the person runs `wrangler login`, generates VAPID keys + `SPIKE_ADMIN_TOKEN`, deploys both variants, confirms a real push arrives on their phone, and captures the live benchmark outputs / `wrangler tail` CPU metrics, fill the measurement table and final verdict in `docs/spikes/spike-0-push.md`, then request Tech Lead review.

## Done since the last gate

- **T0.4 in progress — Spike 0 harness ready on `spike/t0.4-push-spike` (awaiting live human runs & verdict):**
  - Isolated spike package created at `spikes/push/` (excluded from `pnpm-workspace.yaml`; root `package.json` and `pnpm-lock.yaml` untouched) with exact pinned versions: `wrangler@4.177.0`, `@pushforge/builder@2.0.5`, `@cloudflare/workers-types@5.20261223.1`, `typescript@5.9.3`.
  - Implemented `src/shared.ts`, `src/direct.ts` (`wrangler.direct.jsonc`), `src/queue.ts` (`wrangler.queue.jsonc`), `.dev.vars.example`, and `spikes/push/README.md` (bearer-protected endpoints, synthetic P-256 subscription generator, minimal installable PWA + SW test page).
  - Verified Cloudflare Workers & Queues free-tier docs (2026-12-27): **50 external subrequests** + **1,000 internal Cloudflare service subrequests** per invocation (Feb 11, 2026 changelog); **6 simultaneous open connections** freed after response headers arrive (Apr 9, 2026 changelog); **Cloudflare Queues IS available on Workers Free** since Feb 4, 2026 with **10,000 ops/day** (~3 ops/msg) and **24 h non-configurable retention**.
  - Created `docs/spikes/spike-0-push.md` with verified limits, exact measurement table (values pending live Cloudflare run), and preliminary T0.5 observations. Did not touch `docs/ARCHITECTURE.md` or close O-004/O-007.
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

- For T0.4 (Spike 0): Wrangler is installed in `spikes/push/`, but **not logged in yet**. Person needs to run `wrangler login`, generate VAPID keys + `SPIKE_ADMIN_TOKEN`, deploy both variants, test real push on phone, and share the live benchmark + `wrangler tail` outputs so `docs/spikes/spike-0-push.md` can be filled with measured numbers and a PASS/FAIL verdict.
- Person verification still needed for `DATA-SOURCES.md` before Phase 1 (O-003).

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
- **Architect (T0.4/T0.5):**
  - `TICK_BATCH` (50) and `SEND_BATCH` (25) remain provisional until live Spike 0 numbers are recorded.
  - Note for T0.5 free-tier table update: verify Feb 2026 subrequest split (50 external / 1,000 internal Cloudflare services), Apr 2026 relaxed 6-connection rule, and Feb 2026 Queues Free Plan availability (10,000 ops/day, 24 h retention, 10,000 queues).
  - Note for T0.5 O-007 library pick: `@pushforge/builder@2.0.5` (MIT, zero deps, Web Crypto API) compiled cleanly with Workers types and includes a built-in `pushforge vapid` CLI; verify runtime CPU cost in live Spike 0 run before finalizing O-007.
  - `spikes/push/` uses `pnpm --ignore-workspace install --lockfile=false` to keep `wrangler` out of root `package.json` and `pnpm-lock.yaml`.
  - No secrets or push subscriptions were saved in the repo; VAPID keys printed during setup must be regenerated or stored only in `.dev.vars` / Cloudflare secrets.
- **Person action (before T0.4):** Create free Cloudflare account, sign in with Wrangler, and optionally create public GitHub repo (or defer GitHub repo until Phase 1).
- **Person action (before Phase 1):** Verify DATA-SOURCES.md sources for O-003.
