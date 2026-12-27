# Handoff

The last agent session updates this file before it ends. The next session, in any tool, starts here after `AGENTS.md`.

## Current state

- **Phase:** 0 (Foundation and Spike), in progress.
- **Last role:** Architect.
- **Last session summary:** Fixed all T0.2 round 1 REWORK findings on branch `feat/t0.2-monorepo-scaffold` (both Major findings #1 and #2, plus Minor #3, #5, and #8). Ready for Tech Lead round 2 review.

## Next task

Tech Lead **round 2 review** of **T0.2** on branch `feat/t0.2-monorepo-scaffold` (`docs/reviews/T0.2-r2.md`). Do not merge until Tech Lead returns **PASS**. After T0.2 merges, proceed to `T0.3` (DevOps): CI workflow, Wrangler stubs, `.dev.vars` handling, secret scan; investigate staging (O-005).

## Done since the last gate

- Planning documents created (PRD, architecture, design, database, API, security, testing, DevOps, roadmap, roles, phase tasks).
- **T0.1 complete:** Three Phase 0 open items resolved:
  - D-021: World names are 1–24 chars, A-Z and 0-9 only (revised from 2–24)
  - D-022: Duration bounds 31s to 365 days, based on official Growtopia grow formula r³+30r and longest known item (Legendary Wizard: ~92 days). Corrected from initial 30-day cap which was too low.
  - D-023: No email storage (OAuth display name and avatar only)
- DATA-SOURCES.md drafted with three sources requiring person verification before O-003 clearance in Phase 1.
- **T0.2 round 1 review complete (branch `feat/t0.2-monorepo-scaffold`, verdict: REWORK — `docs/reviews/T0.2-r1.md`):**
  - Monorepo scaffold matching `docs/ARCHITECTURE.md` (`pnpm-workspace.yaml`, `package.json`, `pnpm-lock.yaml`, `tsconfig.base.json`, `tsconfig.json`, `eslint.config.mjs`, `.prettierrc.json`, `.prettierignore`, `vitest.config.ts`).
  - Workspace stubs: `apps/web`, `apps/api`, `packages/contract`, `packages/db`, `tools/catalog-import`, plus placeholders for `tests/acceptance`, `tests/e2e`, `spikes`.
  - ESLint enforces core workspace boundaries (`web` cannot import `api`/`db`; `contract` and `db` cannot import other workspace packages); small boundary gaps noted in Finding #3.
  - `packages/contract/src/limits.ts` defines D-015, D-021, D-022, FR-05, and provisional tick constants (`DURATION_MIN_SECONDS = 31`, `DURATION_MAX_SECONDS = 31_536_000`, `WORLD_NAME_MIN_LENGTH = 1`, `WORLD_NAME_MAX_LENGTH = 24`, `WORLD_NAME_PATTERN = /^[A-Z0-9]+$/`, `MAX_WORLDS_PER_USER = 50`, `MAX_TRACKERS_PER_USER = 300`, `LABEL_MAX = 40`, `PLANTED_AT_FUTURE_TOLERANCE_SECONDS = 60`, `TICK_BATCH = 50`, `SEND_BATCH = 25`), covered by `packages/contract/src/limits.test.ts`.
  - Updated stale `DURATION_MIN_SECONDS=60` reference in `docs/ARCHITECTURE.md` section 7 to match D-022 (`31`).
  - `pnpm install --frozen-lockfile`, `pnpm run check` (format:check, lint, typecheck, test, build), and `pnpm audit` pass.
  - **REWORK fixes applied (ready for round 2 review):**
    - Finding #1 (Major): removed `^` ranges in `package.json` and `packages/contract/package.json` to pin exact versions per S-12, added `.npmrc` with `save-exact=true`, and updated `pnpm-lock.yaml` specifiers.
    - Finding #2 (Major): added `### Contract` (and `### Added`) entries under `## [Unreleased]` in `CHANGELOG.md` documenting `packages/contract/src/limits.ts` per D-013 / `API-CONTRACT.md`.
    - Finding #3 (Minor): tightened `eslint.config.mjs` `no-restricted-imports` rules to block `@growtracks/catalog-import`, `apps/api` → `@growtracks/web`, and any workspace importing from `spikes/`.
    - Finding #5 (Minor): replaced deprecated `tseslint.config(...)` with `defineConfig(...)` from `eslint/config`.
    - Finding #8 (Minor): added `WORLD_NAME_PATTERN` and provisional `TICK_BATCH`/`SEND_BATCH` notes to `docs/ARCHITECTURE.md` section 7.

## Blockers

None for T0.3 (CI/Wrangler stubs). For T0.4 (Spike 0), free Cloudflare account and Wrangler login are needed. Person verification is still needed for `DATA-SOURCES.md` before Phase 1 (O-003).

## Proposed decision changes

None.

## Notes for the next session

- **Tech Lead (T0.2 round 2):** Verify fixes for `docs/reviews/T0.2-r1.md` Findings #1, #2 (Major) and #3, #5, #8 (Minor). Note on Finding #4: `packages/contract` is consumed via bundler/Vitest/Wrangler only, so `.js` relative imports remain intentional under `moduleResolution: "bundler"`. Findings #6 and #7 are deferred to Phase 1/3 when `tests/` and `apps/web` React code arrive.
- **Tooling versions in scaffold:** `pnpm@10.34.10` (`packageManager`), `typescript` `5.9.3` (kept on 5.x for `typescript-eslint` compatibility, which requires `<6.1.0`), `vitest` `4.1.12` (compatible with `@cloudflare/vitest-pool-workers` `^4.1.0` peer dependency), `eslint` `10.17.0`, `prettier` `3.10.3`, `zod` `4.6.7`.
- **DevOps (T0.3):** Root `package.json` exposes `format:check`, `lint`, `typecheck`, `test`, `build`, and `check`. `pnpm@10.34.10` is specified via `packageManager`, so CI should use `pnpm/action-setup` reading that field (and `node >= 22`). `build` runs `pnpm -r --if-present run build` (currently a no-op until apps add builds). `vitest.config.ts` excludes `spikes/**` and `tests/e2e/**`.
- **Architect (T0.4/T0.5):** `TICK_BATCH` (50) and `SEND_BATCH` (25) in `packages/contract/src/limits.ts` are provisional until Spike 0 measures free-tier CPU/subrequest budgets. Also check whether `docs/ARCHITECTURE.md` section 5 free-tier table needs updates in T0.5.
- **Person action (before Phase 1):** Verify data sources in DATA-SOURCES.md:
  1. Confirm items.dat extraction method
  2. Provide community database URL if available
  3. Check growtopia.fandom.com wiki license footer
- Phase 0 still needs public GitHub repo and free Cloudflare account (with Wrangler logged in) before T0.4.
