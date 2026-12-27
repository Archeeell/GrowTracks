/**
 * Shared domain limits and validation constants.
 *
 * Authorities:
 * - Quotas & label length: docs/DECISIONS.md D-015, docs/PRD.md FR-05 & FR-15
 * - World names: docs/DECISIONS.md D-021
 * - Duration bounds: docs/DECISIONS.md D-022
 * - Tick & send batch sizes: docs/ARCHITECTURE.md section 4B & 5 (tunable after Spike 0)
 */

// User quotas (D-015, FR-15)
export const MAX_WORLDS_PER_USER = 50;
export const MAX_TRACKERS_PER_USER = 300;

// World name validation (D-021): trimmed, uppercase, A-Z and 0-9 only
export const WORLD_NAME_MIN_LENGTH = 1;
export const WORLD_NAME_MAX_LENGTH = 24;
export const WORLD_NAME_PATTERN = /^[A-Z0-9]+$/;

// Tracker duration bounds in seconds (D-022)
// Min: 31 s (Rarity 1 formula r^3 + 30r)
// Max: 365 days (covers longest known item with buffer)
export const DURATION_MIN_SECONDS = 31;
export const DURATION_MAX_SECONDS = 31_536_000;

// Optional tracker label length (FR-05 AC4)
export const LABEL_MAX = 40;

// Backdating future-clock tolerance in seconds (FR-05 AC3)
export const PLANTED_AT_FUTURE_TOLERANCE_SECONDS = 60;

// Notifier cron tick batch sizes (provisional until Spike 0 / T0.4 measures free-tier budget)
export const TICK_BATCH = 50;
export const SEND_BATCH = 25;
