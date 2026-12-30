# Changelog

All notable changes to this project are recorded here. Format: [Keep a Changelog](https://keepachangelog.com/). Contract changes (`packages/contract`) are listed under their own "Contract" heading.

## [Unreleased]

### Added
- Monorepo scaffold with pnpm workspaces (`apps/web`, `apps/api`, `packages/contract`, `packages/db`, `tools/catalog-import`), shared strict TypeScript config, ESLint boundary rules, Prettier, Vitest, and root `check` script (T0.2).
- Initial planning documents, agent role definitions, and phase task files.

### Contract
- Initial `packages/contract/src/limits.ts` constants exported via `@growtracks/contract` and `@growtracks/contract/limits` (T0.2):
  - Quotas (D-015, FR-15): `MAX_WORLDS_PER_USER = 50`, `MAX_TRACKERS_PER_USER = 300`.
  - World name rules (D-021, FR-04): `WORLD_NAME_MIN_LENGTH = 1`, `WORLD_NAME_MAX_LENGTH = 24`, `WORLD_NAME_PATTERN = /^[A-Z0-9]+$/`.
  - Duration bounds (D-022, FR-05): `DURATION_MIN_SECONDS = 31`, `DURATION_MAX_SECONDS = 31_536_000`.
  - Tracker inputs (FR-05): `LABEL_MAX = 40`, `PLANTED_AT_FUTURE_TOLERANCE_SECONDS = 60`.
  - Provisional notifier tick batches (pending Spike 0 / T0.4): `TICK_BATCH = 50`, `SEND_BATCH = 25`.
- Updated `packages/contract/src/limits.ts` notifier, queue, and push subscription constants after Spike 0 verdict (T0.5, D-025, `docs/ARCHITECTURE.md` §4B & §7):
  - Added `MAX_PUSH_SUBSCRIPTIONS_PER_USER = 5` (per-user device cap).
  - Added `TICK_USER_BATCH = 100` (distinct users claimed per cron tick, replacing tracker-scoped limiting).
  - Changed `TICK_BATCH` from `50` to an alias of `TICK_USER_BATCH` (`100`) for temporary compatibility until callers migrate.
  - Changed `SEND_BATCH` from `25` to `1` (maps to Queue consumer `max_batch_size = 1` to stay strictly ≤ 10 ms Free CPU).
  - Added `OUTBOX_LEASE_SECONDS = 120` (re-enqueue lease preventing duplicate in-flight delivery).
  - Added `OUTBOX_MAX_ATTEMPTS = 3` (app-level outbox retry cap per NFR-07).
