# Handoff

The last agent session updates this file before it ends. The next session, in any tool, starts here after `AGENTS.md`.

## Current state

- **Phase:** 0 (Foundation and Spike), in progress.
- **Last role:** Tech Lead.
- **Last session summary:** **T0.3 MERGED** (PR #1) after Tech Lead PASS review (`docs/reviews/T0.3-r1.md`). CI workflow green on PR, O-005 decided as D-024, all deliverables complete. Branch `chore/t0.3-ci-wrangler` merged to `main` and deleted. Ready for T0.4.

## Next task

T0.4 (Architect): Spike 0 to prove push works on free plan. Person must have free Cloudflare account and Wrangler logged in before starting.

## Done since the last gate

- Planning documents created (PRD, architecture, design, database, API, security, testing, DevOps, roadmap, roles, phase tasks).
- **T0.1 complete:** Three Phase 0 open items resolved (D-021, D-022, D-023); DATA-SOURCES.md drafted.
- **T0.2 complete — Tech Lead PASS:** Monorepo scaffold merged to `main` after round 2 review.
- **T0.3 complete — Tech Lead PASS (round 1: `docs/reviews/T0.3-r1.md`, merged via PR #1):**
  - **CI workflow** (`.github/workflows/ci.yml`): GitHub Actions with pnpm/action-setup, Node 22+, frozen lockfile, `pnpm run check`, `pnpm audit --audit-level=high`, Gitleaks secret scanning. All checks green on PR.
  - **Wrangler config** (`apps/api/wrangler.jsonc`): dev/staging/production environments with D1 bindings, cron trigger, queue binding commented (pending Spike 0).
  - **`.dev.vars.example`** created matching `.env.example`.
  - **O-005 decided as D-024**: Staging feasible (2% Workers, 20% D1, 40% cron). Documented in DEVOPS.md.
  - All GitHub Actions pinned with SHA256 hashes; least-privilege permissions.
  - No new dependencies added (S-12 compliant).

## Blockers

For T0.4 (Spike 0): Person must create free Cloudflare account and sign in with Wrangler. Person verification still needed for DATA-SOURCES.md before Phase 1 (O-003).

## Proposed decision changes

None.

## Notes for the next session

- **T0.3 CI details:**
  - GitHub Actions pinned versions: `checkout@v4.2.2` (SHA: `11bd71901bbe5b1630ceea73d27597364c9af683`), `pnpm/action-setup@v4.0.0` (SHA: `fe02b34f77f8bc703788d5817da081398fad5dd2`), `setup-node@v4.1.0` (SHA: `39370e3970a6d050c480ffad4ff0ed4d3fdee5af`), `gitleaks-action@v2.3.6` (SHA: `1f2d10fb689bc07a5f56f8f0700f6b1cf54c6966`).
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
- **Architect (T0.4/T0.5):** `TICK_BATCH` (50) and `SEND_BATCH` (25) are provisional until Spike 0. Also re-verify free-tier table in T0.5.
- **Person action (before T0.4):** Create free Cloudflare account, sign in with Wrangler, and optionally create public GitHub repo (or defer GitHub repo until Phase 1).
- **Person action (before Phase 1):** Verify DATA-SOURCES.md sources for O-003.
