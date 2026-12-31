import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  DURATION_MAX_SECONDS,
  DURATION_MIN_SECONDS,
  EPOCH_SECONDS_MIN,
  LABEL_MAX,
  WORLD_NAME_MAX_LENGTH,
  WORLD_NAME_MIN_LENGTH,
  CATALOG_NAME_MIN_LENGTH,
  CATALOG_NAME_MAX_LENGTH,
  CATALOG_SOURCE_MAX_LENGTH,
  DISPLAY_NAME_MAX_LENGTH,
  AVATAR_URL_MAX_LENGTH,
  PUSH_ENDPOINT_MAX_LENGTH,
} from '../../contract/src/limits.js';
import {
  DB_AVATAR_URL_MAX_LENGTH,
  DB_CATALOG_NAME_MAX_LENGTH,
  DB_CATALOG_NAME_MIN_LENGTH,
  DB_CATALOG_SOURCE_MAX_LENGTH,
  DB_DISPLAY_NAME_MAX_LENGTH,
  DB_DURATION_MAX_SECONDS,
  DB_DURATION_MIN_SECONDS,
  DB_EPOCH_SECONDS_MIN,
  DB_LABEL_MAX,
  DB_PUSH_ENDPOINT_MAX_LENGTH,
  DB_WORLD_NAME_MAX_LENGTH,
  DB_WORLD_NAME_MIN_LENGTH,
} from './schema.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const migrationSqlPath = resolve(__dirname, '../migrations/0000_init.sql');
const migrationSql = readFileSync(migrationSqlPath, 'utf8');

/**
 * Split Drizzle migration SQL on its statement-breakpoint marker and apply
 * every statement to a clean in-memory SQLite database with FK enforcement on
 * (matching Cloudflare D1's default PRAGMA foreign_keys = ON behavior).
 */
function createMigratedDb(): DatabaseSync {
  const db = new DatabaseSync(':memory:');
  db.exec('PRAGMA foreign_keys = ON;');
  const statements = migrationSql
    .split('--> statement-breakpoint')
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
  for (const stmt of statements) {
    db.exec(stmt);
  }
  return db;
}

const NOW = 1_766_300_000;

function seedBase(db: DatabaseSync) {
  db.prepare(
    `INSERT INTO users (id, display_name, avatar_url, locale, created_at, last_login_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
  ).run('01USER00000000000000000001', 'FarmerOne', null, 'en', NOW, NOW);

  db.prepare(
    `INSERT INTO users (id, display_name, avatar_url, locale, created_at, last_login_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
  ).run(
    '01USER00000000000000000002',
    'FarmerTwo',
    'https://cdn.discordapp.com/a.png',
    'id',
    NOW,
    NOW,
  );

  db.prepare(
    `INSERT INTO catalog_items
     (id, kind, name, game_item_id, default_duration_seconds, is_active, source, created_at, updated_at, updated_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    '01CAT000000000000000000001',
    'farmable',
    'Laser Grid',
    5666,
    14400,
    1,
    'local-itemsdat',
    NOW,
    NOW,
    null,
  );

  db.prepare(
    `INSERT INTO worlds (id, user_id, name, created_at)
     VALUES (?, ?, ?, ?)`,
  ).run('01WRLD00000000000000000001', '01USER00000000000000000001', 'MYFARM1', NOW);
}

describe('packages/db schema bounds mirror contract limits', () => {
  it('matches packages/contract/src/limits.ts constants', () => {
    expect(DB_WORLD_NAME_MIN_LENGTH).toBe(WORLD_NAME_MIN_LENGTH);
    expect(DB_WORLD_NAME_MAX_LENGTH).toBe(WORLD_NAME_MAX_LENGTH);
    expect(DB_DURATION_MIN_SECONDS).toBe(DURATION_MIN_SECONDS);
    expect(DB_DURATION_MAX_SECONDS).toBe(DURATION_MAX_SECONDS);
    expect(DB_LABEL_MAX).toBe(LABEL_MAX);
    expect(DB_CATALOG_NAME_MIN_LENGTH).toBe(CATALOG_NAME_MIN_LENGTH);
    expect(DB_CATALOG_NAME_MAX_LENGTH).toBe(CATALOG_NAME_MAX_LENGTH);
    expect(DB_CATALOG_SOURCE_MAX_LENGTH).toBe(CATALOG_SOURCE_MAX_LENGTH);
    expect(DB_DISPLAY_NAME_MAX_LENGTH).toBe(DISPLAY_NAME_MAX_LENGTH);
    expect(DB_AVATAR_URL_MAX_LENGTH).toBe(AVATAR_URL_MAX_LENGTH);
    expect(DB_PUSH_ENDPOINT_MAX_LENGTH).toBe(PUSH_ENDPOINT_MAX_LENGTH);
    expect(DB_EPOCH_SECONDS_MIN).toBe(EPOCH_SECONDS_MIN);
  });
});

describe('0000_init.sql constraints, no-duplicates rules, and cascades', () => {
  let db: DatabaseSync;

  beforeEach(() => {
    db = createMigratedDb();
    seedBase(db);
  });

  it('creates all 8 tables with foreign key enforcement enabled and no email column', () => {
    const tables = db
      .prepare(
        `SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name`,
      )
      .all() as { name: string }[];

    expect(tables.map((t) => t.name)).toEqual([
      'catalog_items',
      'notification_outbox',
      'oauth_identities',
      'push_subscriptions',
      'sessions',
      'trackers',
      'users',
      'worlds',
    ]);

    const userCols = db.prepare(`PRAGMA table_info(users)`).all() as { name: string }[];
    expect(userCols.map((c) => c.name)).not.toContain('email');

    const identityCols = db.prepare(`PRAGMA table_info(oauth_identities)`).all() as {
      name: string;
    }[];
    expect(identityCols.map((c) => c.name)).not.toContain('email');
  });

  it('enforces UNIQUE(provider, provider_user_id) on oauth_identities', () => {
    const insert = db.prepare(
      `INSERT INTO oauth_identities (id, user_id, provider, provider_user_id, created_at)
       VALUES (?, ?, ?, ?, ?)`,
    );

    insert.run('01ID0000000000000000000001', '01USER00000000000000000001', 'discord', '12345', NOW);

    // Same provider + provider_user_id fails even for a different user
    expect(() =>
      insert.run(
        '01ID0000000000000000000002',
        '01USER00000000000000000002',
        'discord',
        '12345',
        NOW,
      ),
    ).toThrow(/UNIQUE/i);

    // Different provider with same provider_user_id is allowed
    expect(() =>
      insert.run(
        '01ID0000000000000000000003',
        '01USER00000000000000000002',
        'google',
        '12345',
        NOW,
      ),
    ).not.toThrow();

    // Invalid provider rejected by CHECK
    expect(() =>
      insert.run('01ID0000000000000000000004', '01USER00000000000000000001', 'github', '999', NOW),
    ).toThrow(/CHECK/i);
  });

  it('enforces UNIQUE(token_hash) and expires_at >= created_at on sessions', () => {
    const insert = db.prepare(
      `INSERT INTO sessions (id, user_id, token_hash, created_at, expires_at, refreshed_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
    );

    insert.run(
      '01SES000000000000000000001',
      '01USER00000000000000000001',
      'hash_abc',
      NOW,
      NOW + 86400,
      NOW,
    );

    expect(() =>
      insert.run(
        '01SES000000000000000000002',
        '01USER00000000000000000002',
        'hash_abc',
        NOW,
        NOW + 86400,
        NOW,
      ),
    ).toThrow(/UNIQUE/i);

    expect(() =>
      insert.run(
        '01SES000000000000000000003',
        '01USER00000000000000000001',
        'hash_bad',
        NOW,
        NOW - 1,
        NOW,
      ),
    ).toThrow(/CHECK/i);
  });

  it('enforces UNIQUE(user_id, name) and D-021 world name format on worlds', () => {
    const insert = db.prepare(
      `INSERT INTO worlds (id, user_id, name, created_at) VALUES (?, ?, ?, ?)`,
    );

    // Duplicate for same user fails
    expect(() =>
      insert.run('01WRLD00000000000000000002', '01USER00000000000000000001', 'MYFARM1', NOW),
    ).toThrow(/UNIQUE/i);

    // Same name for a different user succeeds
    expect(() =>
      insert.run('01WRLD00000000000000000003', '01USER00000000000000000002', 'MYFARM1', NOW),
    ).not.toThrow();

    // Reject lowercase, spaces, symbols, empty, or > 24 chars
    for (const badName of ['', 'myfarm1', 'MY FARM', 'MY-FARM', 'A'.repeat(25)]) {
      expect(() =>
        insert.run(`01WRLD_BAD_${badName.length}`, '01USER00000000000000000001', badName, NOW),
      ).toThrow(/CHECK/i);
    }

    // Boundary lengths 1 and 24 succeed
    expect(() => insert.run('01WRLD_LEN_1', '01USER00000000000000000001', 'A', NOW)).not.toThrow();
    expect(() =>
      insert.run('01WRLD_LEN_24', '01USER00000000000000000001', 'A'.repeat(24), NOW),
    ).not.toThrow();
  });

  it('enforces UNIQUE(kind, name) and checks on catalog_items', () => {
    const insert = db.prepare(
      `INSERT INTO catalog_items
       (id, kind, name, game_item_id, default_duration_seconds, is_active, source, created_at, updated_at, updated_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );

    // Same kind + name fails
    expect(() =>
      insert.run(
        '01CAT000000000000000000002',
        'farmable',
        'Laser Grid',
        5666,
        14400,
        1,
        'local-itemsdat',
        NOW,
        NOW,
        null,
      ),
    ).toThrow(/UNIQUE/i);

    // Same name with different kind succeeds
    expect(() =>
      insert.run(
        '01CAT000000000000000000003',
        'provider',
        'Laser Grid',
        null,
        43200,
        1,
        'wiki',
        NOW,
        NOW,
        null,
      ),
    ).not.toThrow();

    // Duration outside bounds rejected
    expect(() =>
      insert.run(
        '01CAT000000000000000000004',
        'farmable',
        'TooFast',
        1,
        30,
        1,
        'local-itemsdat',
        NOW,
        NOW,
        null,
      ),
    ).toThrow(/CHECK/i);

    expect(() =>
      insert.run(
        '01CAT000000000000000000005',
        'farmable',
        'TooSlow',
        2,
        31_536_001,
        1,
        'local-itemsdat',
        NOW,
        NOW,
        null,
      ),
    ).toThrow(/CHECK/i);

    // is_active outside 0/1 rejected
    expect(() =>
      insert.run(
        '01CAT000000000000000000006',
        'farmable',
        'BadActive',
        3,
        100,
        2,
        'local-itemsdat',
        NOW,
        NOW,
        null,
      ),
    ).toThrow(/CHECK/i);
  });

  it('enforces UNIQUE(endpoint) and https:// prefix on push_subscriptions', () => {
    const insert = db.prepare(
      `INSERT INTO push_subscriptions
       (id, user_id, endpoint, p256dh, auth, created_at, last_success_at, failure_count)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    );

    insert.run(
      '01SUB000000000000000000001',
      '01USER00000000000000000001',
      'https://fcm.googleapis.com/fcm/send/token-1',
      'BEl62iUYgUivxIkv69yViEuiBIa',
      'k8x9P2Q4R6S8T0V2',
      NOW,
      null,
      0,
    );

    expect(() =>
      insert.run(
        '01SUB000000000000000000002',
        '01USER00000000000000000002',
        'https://fcm.googleapis.com/fcm/send/token-1',
        'BEl62iUYgUivxIkv69yViEuiBIb',
        'k8x9P2Q4R6S8T0V3',
        NOW,
        null,
        0,
      ),
    ).toThrow(/UNIQUE/i);

    expect(() =>
      insert.run(
        '01SUB000000000000000000003',
        '01USER00000000000000000001',
        'http://fcm.googleapis.com/fcm/send/insecure',
        'BEl62iUYgUivxIkv69yViEuiBIc',
        'k8x9P2Q4R6S8T0V4',
        NOW,
        null,
        0,
      ),
    ).toThrow(/CHECK/i);
  });

  it('enforces ready_at consistency, duration bounds, label length, duplicate items allowed, and RESTRICT on catalog_items', () => {
    const insert = db.prepare(
      `INSERT INTO trackers
       (id, world_id, user_id, catalog_item_id, label, planted_at, duration_seconds, ready_at, status, notified_at, harvested_at, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );

    // Duplicate items in the same world are allowed
    insert.run(
      '01TRK000000000000000000001',
      '01WRLD00000000000000000001',
      '01USER00000000000000000001',
      '01CAT000000000000000000001',
      'Left side',
      NOW,
      31,
      NOW + 31,
      'active',
      null,
      null,
      NOW,
      NOW,
    );
    expect(() =>
      insert.run(
        '01TRK000000000000000000002',
        '01WRLD00000000000000000001',
        '01USER00000000000000000001',
        '01CAT000000000000000000001',
        'Right side',
        NOW,
        31_536_000,
        NOW + 31_536_000,
        'active',
        null,
        null,
        NOW,
        NOW,
      ),
    ).not.toThrow();

    // Inconsistent ready_at rejected
    expect(() =>
      insert.run(
        '01TRK000000000000000000003',
        '01WRLD00000000000000000001',
        '01USER00000000000000000001',
        '01CAT000000000000000000001',
        null,
        NOW,
        100,
        NOW + 99,
        'active',
        null,
        null,
        NOW,
        NOW,
      ),
    ).toThrow(/CHECK/i);

    // Duration bounds rejected
    expect(() =>
      insert.run(
        '01TRK000000000000000000004',
        '01WRLD00000000000000000001',
        '01USER00000000000000000001',
        '01CAT000000000000000000001',
        null,
        NOW,
        30,
        NOW + 30,
        'active',
        null,
        null,
        NOW,
        NOW,
      ),
    ).toThrow(/CHECK/i);

    expect(() =>
      insert.run(
        '01TRK000000000000000000005',
        '01WRLD00000000000000000001',
        '01USER00000000000000000001',
        '01CAT000000000000000000001',
        null,
        NOW,
        31_536_001,
        NOW + 31_536_001,
        'active',
        null,
        null,
        NOW,
        NOW,
      ),
    ).toThrow(/CHECK/i);

    // Label > 40 chars rejected
    expect(() =>
      insert.run(
        '01TRK000000000000000000006',
        '01WRLD00000000000000000001',
        '01USER00000000000000000001',
        '01CAT000000000000000000001',
        'X'.repeat(41),
        NOW,
        100,
        NOW + 100,
        'active',
        null,
        null,
        NOW,
        NOW,
      ),
    ).toThrow(/CHECK/i);

    // ON DELETE RESTRICT prevents deleting referenced catalog_items
    expect(() =>
      db.prepare(`DELETE FROM catalog_items WHERE id = ?`).run('01CAT000000000000000000001'),
    ).toThrow(/FOREIGN KEY/i);
  });

  it('supports per-device notification_outbox rows with nullable subscription_id, lease_until, and ON DELETE SET NULL', () => {
    const insertSub = db.prepare(
      `INSERT INTO push_subscriptions
       (id, user_id, endpoint, p256dh, auth, created_at, last_success_at, failure_count)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    insertSub.run(
      '01SUB000000000000000000001',
      '01USER00000000000000000001',
      'https://fcm.googleapis.com/fcm/send/dev-1',
      'p256dh_key_value_1',
      'auth_secret_val_1',
      NOW,
      null,
      0,
    );

    const insertOutbox = db.prepare(
      `INSERT INTO notification_outbox
       (id, user_id, subscription_id, tracker_ids, status, attempts, next_attempt_at, lease_until, created_at, sent_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );

    // 0-sub skipped row with NULL subscription_id
    expect(() =>
      insertOutbox.run(
        '01OUT000000000000000000001',
        '01USER00000000000000000002',
        null,
        JSON.stringify(['01TRK000000000000000000001']),
        'skipped',
        0,
        NOW,
        null,
        NOW,
        null,
      ),
    ).not.toThrow();

    // Per-device pending row with lease_until
    insertOutbox.run(
      '01OUT000000000000000000002',
      '01USER00000000000000000001',
      '01SUB000000000000000000001',
      JSON.stringify(['01TRK000000000000000000001']),
      'pending',
      0,
      NOW,
      NOW + 120,
      NOW,
      null,
    );

    // Invalid JSON array rejected
    expect(() =>
      insertOutbox.run(
        '01OUT000000000000000000003',
        '01USER00000000000000000001',
        null,
        'not-json',
        'skipped',
        0,
        NOW,
        null,
        NOW,
        null,
      ),
    ).toThrow(/CHECK/i);

    expect(() =>
      insertOutbox.run(
        '01OUT000000000000000000004',
        '01USER00000000000000000001',
        null,
        '{"not":"array"}',
        'skipped',
        0,
        NOW,
        null,
        NOW,
        null,
      ),
    ).toThrow(/CHECK/i);

    // Deleting a push_subscription sets outbox.subscription_id to NULL rather than failing or deleting history
    db.prepare(`DELETE FROM push_subscriptions WHERE id = ?`).run('01SUB000000000000000000001');
    const row = db
      .prepare(`SELECT subscription_id FROM notification_outbox WHERE id = ?`)
      .get('01OUT000000000000000000002') as { subscription_id: string | null };
    expect(row.subscription_id).toBeNull();
  });

  it('cascades account deletion across all user-owned tables with zero orphan rows', () => {
    const user1 = '01USER00000000000000000001';
    const user2 = '01USER00000000000000000002';

    db.prepare(
      `INSERT INTO oauth_identities (id, user_id, provider, provider_user_id, created_at)
       VALUES ('01ID1', ?, 'discord', 'u1', ?), ('01ID2', ?, 'google', 'u2', ?)`,
    ).run(user1, NOW, user2, NOW);

    db.prepare(
      `INSERT INTO sessions (id, user_id, token_hash, created_at, expires_at, refreshed_at)
       VALUES ('01SES1', ?, 'h1', ?, ?, ?), ('01SES2', ?, 'h2', ?, ?, ?)`,
    ).run(user1, NOW, NOW + 86400, NOW, user2, NOW, NOW + 86400, NOW);

    db.prepare(
      `INSERT INTO worlds (id, user_id, name, created_at) VALUES ('01W2', ?, 'OTHER', ?)`,
    ).run(user2, NOW);

    db.prepare(
      `INSERT INTO trackers
       (id, world_id, user_id, catalog_item_id, label, planted_at, duration_seconds, ready_at, status, notified_at, harvested_at, created_at, updated_at)
       VALUES
       ('01T1', '01WRLD00000000000000000001', ?, '01CAT000000000000000000001', null, ?, 60, ?, 'active', null, null, ?, ?),
       ('01T2', '01W2', ?, '01CAT000000000000000000001', null, ?, 60, ?, 'active', null, null, ?, ?)`,
    ).run(user1, NOW, NOW + 60, NOW, NOW, user2, NOW, NOW + 60, NOW, NOW);

    db.prepare(
      `INSERT INTO push_subscriptions
       (id, user_id, endpoint, p256dh, auth, created_at, last_success_at, failure_count)
       VALUES
       ('01PS1', ?, 'https://fcm.googleapis.com/fcm/send/u1', 'pk1', 'au1', ?, null, 0),
       ('01PS2', ?, 'https://fcm.googleapis.com/fcm/send/u2', 'pk2', 'au2', ?, null, 0)`,
    ).run(user1, NOW, user2, NOW);

    db.prepare(
      `INSERT INTO notification_outbox
       (id, user_id, subscription_id, tracker_ids, status, attempts, next_attempt_at, lease_until, created_at, sent_at)
       VALUES
       ('01OB1', ?, '01PS1', '["01T1"]', 'pending', 0, ?, ?, ?, null),
       ('01OB2', ?, '01PS2', '["01T2"]', 'pending', 0, ?, ?, ?, null)`,
    ).run(user1, NOW, NOW + 120, NOW, user2, NOW, NOW + 120, NOW);

    // Delete user1
    db.prepare(`DELETE FROM users WHERE id = ?`).run(user1);

    // Zero rows remain for user1 across every user-owned table
    for (const table of [
      'oauth_identities',
      'sessions',
      'worlds',
      'trackers',
      'push_subscriptions',
      'notification_outbox',
    ]) {
      const remaining = db
        .prepare(`SELECT COUNT(*) AS cnt FROM ${table} WHERE user_id = ?`)
        .get(user1) as { cnt: number };
      expect(remaining.cnt, `expected 0 rows in ${table} for deleted user`).toBe(0);

      const otherUserRows = db
        .prepare(`SELECT COUNT(*) AS cnt FROM ${table} WHERE user_id = ?`)
        .get(user2) as { cnt: number };
      expect(otherUserRows.cnt, `expected user2 rows preserved in ${table}`).toBe(1);
    }

    // Catalog item is untouched
    const catalogCount = db.prepare(`SELECT COUNT(*) AS cnt FROM catalog_items`).get() as {
      cnt: number;
    };
    expect(catalogCount.cnt).toBe(1);
  });

  it('uses the intended indexes for dashboard, tick, and outbox dispatch queries', () => {
    const dashboardPlan = db
      .prepare(
        `EXPLAIN QUERY PLAN
         SELECT * FROM trackers
         WHERE user_id = ? AND status = 'active'
         ORDER BY ready_at ASC`,
      )
      .all('01USER00000000000000000001') as { detail: string }[];
    expect(dashboardPlan.map((r) => r.detail).join(' ')).toContain(
      'trackers_user_status_ready_idx',
    );

    const tickPlan = db
      .prepare(
        `EXPLAIN QUERY PLAN
         SELECT DISTINCT user_id FROM trackers
         WHERE status = 'active' AND notified_at IS NULL AND ready_at <= ?
         ORDER BY ready_at ASC`,
      )
      .all(NOW) as { detail: string }[];
    expect(tickPlan.map((r) => r.detail).join(' ')).toContain('trackers_due_tick_idx');

    const dispatchPlan = db
      .prepare(
        `EXPLAIN QUERY PLAN
         SELECT id FROM notification_outbox
         WHERE status = 'pending' AND next_attempt_at <= ? AND (lease_until IS NULL OR lease_until <= ?)`,
      )
      .all(NOW, NOW) as { detail: string }[];
    expect(dispatchPlan.map((r) => r.detail).join(' ')).toContain(
      'notification_outbox_dispatch_idx',
    );
  });
});
