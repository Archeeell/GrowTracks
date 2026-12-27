# Handoff

The last agent session updates this file before it ends. The next session, in any tool, starts here after `AGENTS.md`.

## Current state

- **Phase:** 0 (Foundation and Spike), in progress.
- **Last role:** Tech Lead.
- **Last session summary:** Completed retroactive **T0.1 round 1 review** (`docs/reviews/T0.1-r1.md`, committed on branch `docs/t0.1-review-r1`, not merged) — **verdict: REWORK**. Two Major findings: (1) D-021 still cites a provisional PM decision instead of a primary source (though Tech Lead verified `growtopia.fandom.com/wiki/Worlds` confirms `1–24`, `A-Z`, `0-9`, so `packages/contract/src/limits.ts` needs no change); (2) workflow violation (`8d2f39e` merged without Tech Lead PASS and `468c667` committed directly on `main`). Four Minor findings cover D-022 URLs/rounding, D-023/FR-05 cross-references, `DATA-SOURCES.md` draft status/Ubisoft FAQ 977/Fandom licensing notes, and date alignment. Previously, **T0.2 round 2 review** passed (`docs/reviews/T0.2-r2.md`, merged at `e93b3e3`).

## Next task

- **T0.1 rework (PM, non-blocking for T0.3):** On a short branch (`docs/t0.1-rework-r1`), update D-021 with the primary source (`https://growtopia.fandom.com/wiki/Worlds`) per `docs/reviews/T0.1-r1.md` Finding #1 (and optionally Minors #3–#6), then request Tech Lead round 2 review before merging. Must pass before T0.7 (Phase 0 exit review).
- **T0.3 (DevOps, can proceed in parallel):** CI workflow, Wrangler stubs, `.dev.vars` handling, secret scan; investigate staging (O-005).

## Done since the last gate

- Planning documents created (PRD, architecture, design, database, API, security, testing, DevOps, roadmap, roles, phase tasks).
- **T0.1 — Tech Lead REWORK (round 1: `docs/reviews/T0.1-r1.md`, retroactive review of merged commits `a1aa895`, `4c81157`, `8d2f39e`, `468c667`):**
  - D-021: World names are 1–24 chars, A-Z and 0-9 only (revised from 2–24; technically verified against `growtopia.fandom.com/wiki/Worlds`, **needs primary source citation** — Finding #1).
  - D-022: Duration bounds 31s to 365 days, based on official Growtopia grow formula r³+30r and longest known item (Legendary Wizard: ~92.7 days / 8,006,000 s). Corrected from initial 30-day cap which was too low.
  - D-023: No email storage (OAuth display name and avatar only).
  - `DATA-SOURCES.md` drafted with three sources requiring person verification before O-003 clearance in Phase 1 (no seed files committed).
  - Workflow note (Finding #2): `8d2f39e` merged without Tech Lead PASS and `468c667` was committed directly on `main`.
- **T0.2 complete — Tech Lead PASS (round 2: `docs/reviews/T0.2-r2.md`, merged at `e93b3e3`):**
  - Monorepo scaffold matching `docs/ARCHITECTURE.md` (`pnpm-workspace.yaml`, `package.json`, `pnpm-lock.yaml`, `.npmrc` with `save-exact=true`, `tsconfig.base.json`, `tsconfig.json`, `eslint.config.mjs`, `.prettierrc.json`, `.prettierignore`, `vitest.config.ts`).
  - Workspace stubs: `apps/web`, `apps/api`, `packages/contract`, `packages/db`, `tools/catalog-import`, plus placeholders for `tests/acceptance`, `tests/e2e`, `spikes`.
  - ESLint (`defineConfig`) enforces workspace boundaries (`web` → `contract`; `api` → `contract, db`; `contract`/`db` import no workspace packages; no workspace imports `spikes/`).
  - `packages/contract/src/limits.ts` defines D-015, D-021, D-022, FR-05, and provisional tick constants (`DURATION_MIN_SECONDS = 31`, `DURATION_MAX_SECONDS = 31_536_000`, `WORLD_NAME_MIN_LENGTH = 1`, `WORLD_NAME_MAX_LENGTH = 24`, `WORLD_NAME_PATTERN = /^[A-Z0-9]+$/`, `MAX_WORLDS_PER_USER = 50`, `MAX_TRACKERS_PER_USER = 300`, `LABEL_MAX = 40`, `PLANTED_AT_FUTURE_TOLERANCE_SECONDS = 60`, `TICK_BATCH = 50`, `SEND_BATCH = 25`), covered by `packages/contract/src/limits.test.ts` and logged under `### Contract` in `CHANGELOG.md`.
  - Updated `docs/ARCHITECTURE.md` section 7 to match D-022 (`31`), include `WORLD_NAME_PATTERN`, and note provisional `TICK_BATCH`/`SEND_BATCH`.
  - All external dependencies pinned to exact versions per S-12; `pnpm install --frozen-lockfile`, `pnpm run check`, and `pnpm audit` pass.
  - Round 1 Major #1/#2 and Minor #3/#5/#8 resolved (`a1ec8e4`). Round 2 leaves only Minor deferred notes (see `docs/reviews/T0.2-r2.md`).

## Blockers

None for T0.3 (CI/Wrangler stubs). T0.1 round 1 returned **REWORK** (`docs/reviews/T0.1-r1.md`) for PM to fix D-021 citation before T0.7, but technical bounds in `packages/contract/src/limits.ts` are verified and do not block T0.3/T0.4. For T0.4 (Spike 0), free Cloudflare account and Wrangler login are needed. Person verification is still needed for `DATA-SOURCES.md` before Phase 1 (O-003).

## Proposed decision changes

None.

## Notes for the next session

- **T0.2 follow-up Minor notes (non-blocking, see `docs/reviews/T0.2-r2.md`):** `packages/contract` keeps `.js` relative imports for bundler/Vitest/Wrangler consumption (round 1 #4); ESLint `tests/` and React rules (round 1 #6) and `vitest.config.ts` `.test.tsx` / `tests/acceptance` globs (round 1 #7) are deferred to Phase 1/3; relative cross-workspace imports (e.g. `../../api/src/index`) are not yet blocked by ESLint (round 2 #1).
- **Tooling versions in scaffold:** `pnpm@10.34.10` (`packageManager`), `typescript` `5.9.3` (kept on 5.x for `typescript-eslint` compatibility, which requires `<6.1.0`), `vitest` `4.1.12` (compatible with `@cloudflare/vitest-pool-workers` `^4.1.0` peer dependency), `eslint` `10.17.0`, `prettier` `3.10.3`, `zod` `4.6.7`.
- **DevOps (T0.3):** Root `package.json` exposes `format:check`, `lint`, `typecheck`, `test`, `build`, and `check`. `pnpm@10.34.10` is specified via `packageManager`, so CI should use `pnpm/action-setup` reading that field (and `node >= 22`). `build` runs `pnpm -r --if-present run build` (currently a no-op until apps add builds). `vitest.config.ts` excludes `spikes/**` and `tests/e2e/**`.
- **Architect (T0.4/T0.5):** `TICK_BATCH` (50) and `SEND_BATCH` (25) in `packages/contract/src/limits.ts` are provisional until Spike 0 measures free-tier CPU/subrequest budgets. Also check whether `docs/ARCHITECTURE.md` section 5 free-tier table needs updates in T0.5.
- **Person action (before Phase 1):** Verify data sources in DATA-SOURCES.md:
  1. Confirm items.dat extraction method
  2. Provide community database URL if available
  3. Check growtopia.fandom.com wiki license footer
- Phase 0 still needs public GitHub repo and free Cloudflare account (with Wrangler logged in) before T0.4.
