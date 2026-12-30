import { describe, expect, it } from 'vitest';
import {
  DURATION_MAX_SECONDS,
  DURATION_MIN_SECONDS,
  LABEL_MAX,
  MAX_PUSH_SUBSCRIPTIONS_PER_USER,
  MAX_TRACKERS_PER_USER,
  MAX_WORLDS_PER_USER,
  OUTBOX_LEASE_SECONDS,
  OUTBOX_MAX_ATTEMPTS,
  PLANTED_AT_FUTURE_TOLERANCE_SECONDS,
  SEND_BATCH,
  TICK_BATCH,
  TICK_USER_BATCH,
  WORLD_NAME_MAX_LENGTH,
  WORLD_NAME_MIN_LENGTH,
  WORLD_NAME_PATTERN,
} from './limits.js';

describe('contract limits', () => {
  it('matches D-015 and FR-15 user quotas', () => {
    expect(MAX_WORLDS_PER_USER).toBe(50);
    expect(MAX_TRACKERS_PER_USER).toBe(300);
  });

  it('matches D-021 world name rules', () => {
    expect(WORLD_NAME_MIN_LENGTH).toBe(1);
    expect(WORLD_NAME_MAX_LENGTH).toBe(24);
    expect(WORLD_NAME_PATTERN.test('A')).toBe(true);
    expect(WORLD_NAME_PATTERN.test('FARM123')).toBe(true);
    expect(WORLD_NAME_PATTERN.test('farm123')).toBe(false);
    expect(WORLD_NAME_PATTERN.test('MY FARM')).toBe(false);
    expect(WORLD_NAME_PATTERN.test('FARM-1')).toBe(false);
    expect(WORLD_NAME_PATTERN.test('')).toBe(false);
  });

  it('matches D-022 duration bounds', () => {
    expect(DURATION_MIN_SECONDS).toBe(31);
    expect(DURATION_MAX_SECONDS).toBe(31_536_000);
    expect(DURATION_MAX_SECONDS).toBe(365 * 24 * 60 * 60);
    expect(DURATION_MIN_SECONDS).toBeLessThan(DURATION_MAX_SECONDS);
  });

  it('defines tracker input and notifier batch bounds', () => {
    expect(LABEL_MAX).toBe(40);
    expect(PLANTED_AT_FUTURE_TOLERANCE_SECONDS).toBe(60);
    expect(MAX_PUSH_SUBSCRIPTIONS_PER_USER).toBe(5);
    expect(TICK_USER_BATCH).toBe(100);
    expect(TICK_BATCH).toBe(TICK_USER_BATCH);
    expect(SEND_BATCH).toBe(1);
    expect(OUTBOX_LEASE_SECONDS).toBe(120);
    expect(OUTBOX_MAX_ATTEMPTS).toBeGreaterThanOrEqual(3);
  });
});
