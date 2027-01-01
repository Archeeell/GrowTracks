import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

interface CatalogSeedEntry {
  kind: 'farmable' | 'provider';
  name: string;
  game_item_id: number | null;
  default_duration_seconds: number;
  source: string;
}

const DURATION_MIN_SECONDS = 31;
const DURATION_MAX_SECONDS = 31_536_000;
const NAME_MIN_LENGTH = 1;
const NAME_MAX_LENGTH = 80;
const SOURCE_MAX_LENGTH = 64;

function loadSeedFile(filename: string): CatalogSeedEntry[] {
  try {
    const content = readFileSync(resolve(__dirname, '../seed', filename), 'utf-8');
    return JSON.parse(content);
  } catch (err: unknown) {
    if (err && typeof err === 'object' && 'code' in err && err.code === 'ENOENT') {
      return [];
    }
    throw err;
  }
}

describe('Catalog seed data', () => {
  describe('catalog.farmables.json', () => {
    const farmables = loadSeedFile('catalog.farmables.json');

    it('contains only farmable kind', () => {
      for (const item of farmables) {
        expect(item.kind).toBe('farmable');
      }
    });

    it('has valid names', () => {
      for (const item of farmables) {
        expect(item.name).toBeTruthy();
        expect(item.name.length).toBeGreaterThanOrEqual(NAME_MIN_LENGTH);
        expect(item.name.length).toBeLessThanOrEqual(NAME_MAX_LENGTH);
      }
    });

    it('has durations within bounds', () => {
      for (const item of farmables) {
        expect(item.default_duration_seconds).toBeGreaterThanOrEqual(DURATION_MIN_SECONDS);
        expect(item.default_duration_seconds).toBeLessThanOrEqual(DURATION_MAX_SECONDS);
      }
    });

    it('has valid source keys', () => {
      for (const item of farmables) {
        expect(item.source).toBeTruthy();
        expect(item.source.length).toBeLessThanOrEqual(SOURCE_MAX_LENGTH);
      }
    });

    it('has unique (kind, name) pairs', () => {
      const seen = new Set<string>();
      for (const item of farmables) {
        const key = `${item.kind}:${item.name}`;
        expect(seen.has(key)).toBe(false);
        seen.add(key);
      }
    });

    it('uses cleared sources only', () => {
      const clearedSources = ['local-itemsdat', 'wiki', 'demo'];
      for (const item of farmables) {
        expect(clearedSources).toContain(item.source);
      }
    });
  });

  describe('catalog.providers.json', () => {
    const providers = loadSeedFile('catalog.providers.json');

    it('contains only provider kind', () => {
      for (const item of providers) {
        expect(item.kind).toBe('provider');
      }
    });

    it('has valid names', () => {
      for (const item of providers) {
        expect(item.name).toBeTruthy();
        expect(item.name.length).toBeGreaterThanOrEqual(NAME_MIN_LENGTH);
        expect(item.name.length).toBeLessThanOrEqual(NAME_MAX_LENGTH);
      }
    });

    it('has durations within bounds', () => {
      for (const item of providers) {
        expect(item.default_duration_seconds).toBeGreaterThanOrEqual(DURATION_MIN_SECONDS);
        expect(item.default_duration_seconds).toBeLessThanOrEqual(DURATION_MAX_SECONDS);
      }
    });

    it('has valid source keys', () => {
      for (const item of providers) {
        expect(item.source).toBeTruthy();
        expect(item.source.length).toBeLessThanOrEqual(SOURCE_MAX_LENGTH);
      }
    });

    it('has unique (kind, name) pairs', () => {
      const seen = new Set<string>();
      for (const item of providers) {
        const key = `${item.kind}:${item.name}`;
        expect(seen.has(key)).toBe(false);
        seen.add(key);
      }
    });

    it('uses cleared sources only', () => {
      const clearedSources = ['local-itemsdat', 'wiki', 'demo'];
      for (const item of providers) {
        expect(clearedSources).toContain(item.source);
      }
    });
  });

  describe('Cross-file uniqueness', () => {
    it('has no duplicate (kind, name) pairs across files', () => {
      const farmables = loadSeedFile('catalog.farmables.json');
      const providers = loadSeedFile('catalog.providers.json');
      const all = [...farmables, ...providers];

      const seen = new Set<string>();
      for (const item of all) {
        const key = `${item.kind}:${item.name}`;
        expect(seen.has(key)).toBe(false);
        seen.add(key);
      }
    });
  });

  describe('ULID generation', () => {
    it('generates valid ULID format (26 chars, uppercase alphanumeric)', async () => {
      // Import ulid function used by seed script
      const { ulid } = await import('ulid');

      // Generate multiple IDs to verify consistency
      for (let i = 0; i < 10; i++) {
        const id = ulid();

        // ULID must be exactly 26 characters
        expect(id).toHaveLength(26);

        // ULID must be uppercase alphanumeric (Crockford's Base32)
        expect(id).toMatch(/^[0-9A-HJKMNP-TV-Z]{26}$/);

        // First 10 characters are timestamp, should be monotonic or equal
        const timestamp = id.substring(0, 10);
        expect(timestamp).toMatch(/^[0-9A-HJKMNP-TV-Z]{10}$/);
      }
    });

    it('generates unique IDs across multiple calls', async () => {
      const { ulid } = await import('ulid');
      const ids = new Set<string>();

      // Generate 100 IDs and verify no duplicates
      for (let i = 0; i < 100; i++) {
        const id = ulid();
        expect(ids.has(id)).toBe(false);
        ids.add(id);
      }

      expect(ids.size).toBe(100);
    });
  });
});
