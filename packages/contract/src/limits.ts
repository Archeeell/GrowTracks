/**
 * Shared domain limits and validation constants.
 *
 * Authorities:
 * - Quotas & label length: docs/DECISIONS.md D-015, docs/PRD.md FR-05 & FR-15
 * - World names: docs/DECISIONS.md D-021
 * - Duration bounds: docs/DECISIONS.md D-022
 * - Notifier, queue & subscription limits: docs/ARCHITECTURE.md section 4B & 5 (settled in T0.5)
 */

// User quotas (D-015, FR-15)
export const MAX_WORLDS_PER_USER = 50;
export const MAX_TRACKERS_PER_USER = 300;
export const MAX_PUSH_SUBSCRIPTIONS_PER_USER = 5;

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

// Catalog search / display bounds (FR-03, FR-13)
export const CATALOG_NAME_MIN_LENGTH = 1;
export const CATALOG_NAME_MAX_LENGTH = 80;
export const CATALOG_SEARCH_MAX_LENGTH = 60;
export const CATALOG_SOURCE_MAX_LENGTH = 64;

// User profile / display bounds (FR-02, NFR-06)
export const DISPLAY_NAME_MAX_LENGTH = 100;
export const AVATAR_URL_MAX_LENGTH = 2048;

// Web Push subscription payload bounds (FR-09, S-11)
export const PUSH_ENDPOINT_MAX_LENGTH = 2048;
export const PUSH_KEY_MIN_LENGTH = 16;
export const PUSH_KEY_MAX_LENGTH = 256;
export const PUSH_KEY_PATTERN = /^[A-Za-z0-9_-]+={0,2}$/;

// Backdating future-clock tolerance in seconds (FR-05 AC3)
export const PLANTED_AT_FUTURE_TOLERANCE_SECONDS = 60;

// Timestamp lower bound for sane UTC epoch seconds validation (1970-01-01T00:00:00Z)
export const EPOCH_SECONDS_MIN = 0;

// Notifier cron tick & queue consumer limits (settled after Spike 0 / T0.5)
// TICK_USER_BATCH caps due distinct users claimed per cron tick; due trackers per user are grouped per tick.
export const TICK_USER_BATCH = 100;
// SEND_BATCH maps to Queue consumer max_batch_size (1 keeps every invocation strictly <= 10 ms CPU).
export const SEND_BATCH = 1;
// Lease duration prevents duplicate re-enqueuing while an outbox row is already in flight on the queue.
export const OUTBOX_LEASE_SECONDS = 120;
// Max delivery attempts per device/outbox row (NFR-07: >= 3 attempts).
export const OUTBOX_MAX_ATTEMPTS = 3;
// Temporary alias kept for compatibility until callers migrate to TICK_USER_BATCH.
export const TICK_BATCH = TICK_USER_BATCH;
