import { sql } from 'drizzle-orm';
import { check, index, integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';

/**
 * Shared domain bounds mirrored from packages/contract/src/limits.ts.
 *
 * packages/db must not import other workspace packages (ESLint boundary rule in
 * eslint.config.mjs and docs/ARCHITECTURE.md §3), so these constants are kept in
 * sync manually and verified by tests/schema constraints.
 */
export const DB_WORLD_NAME_MIN_LENGTH = 1;
export const DB_WORLD_NAME_MAX_LENGTH = 24;
export const DB_DURATION_MIN_SECONDS = 31;
export const DB_DURATION_MAX_SECONDS = 31_536_000;
export const DB_LABEL_MAX = 40;
export const DB_CATALOG_NAME_MIN_LENGTH = 1;
export const DB_CATALOG_NAME_MAX_LENGTH = 80;
export const DB_CATALOG_SOURCE_MAX_LENGTH = 64;
export const DB_DISPLAY_NAME_MAX_LENGTH = 100;
export const DB_AVATAR_URL_MAX_LENGTH = 2048;
export const DB_PUSH_ENDPOINT_MAX_LENGTH = 2048;
export const DB_EPOCH_SECONDS_MIN = 0;

/**
 * Users table (docs/DATABASE.md, D-014, D-023).
 * No email column is stored (minimal OAuth scopes: identify / openid profile).
 */
export const users = sqliteTable(
  'users',
  {
    id: text('id').primaryKey(),
    displayName: text('display_name').notNull(),
    avatarUrl: text('avatar_url'),
    locale: text('locale', { enum: ['en', 'id'] })
      .notNull()
      .default('en'),
    createdAt: integer('created_at').notNull(),
    lastLoginAt: integer('last_login_at').notNull(),
  },
  (table) => [
    check(
      'users_display_name_len',
      sql`length(${table.displayName}) >= 1 AND length(${table.displayName}) <= ${sql.raw(String(DB_DISPLAY_NAME_MAX_LENGTH))}`,
    ),
    check(
      'users_avatar_url_https',
      sql`${table.avatarUrl} IS NULL OR (length(${table.avatarUrl}) <= ${sql.raw(String(DB_AVATAR_URL_MAX_LENGTH))} AND ${table.avatarUrl} LIKE 'https://%')`,
    ),
    check('users_locale_enum', sql`${table.locale} IN ('en', 'id')`),
    check(
      'users_created_at_min',
      sql`${table.createdAt} >= ${sql.raw(String(DB_EPOCH_SECONDS_MIN))}`,
    ),
    check(
      'users_last_login_at_min',
      sql`${table.lastLoginAt} >= ${sql.raw(String(DB_EPOCH_SECONDS_MIN))}`,
    ),
  ],
);

/**
 * OAuth identities linked to a user (D-004, FR-01 AC4).
 * Same person on two providers = two separate accounts (no auto-merge).
 */
export const oauthIdentities = sqliteTable(
  'oauth_identities',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    provider: text('provider', { enum: ['discord', 'google'] }).notNull(),
    providerUserId: text('provider_user_id').notNull(),
    createdAt: integer('created_at').notNull(),
  },
  (table) => [
    uniqueIndex('oauth_identities_provider_user_uidx').on(table.provider, table.providerUserId),
    index('oauth_identities_user_id_idx').on(table.userId),
    check('oauth_identities_provider_enum', sql`${table.provider} IN ('discord', 'google')`),
    check('oauth_identities_provider_user_id_nonempty', sql`length(${table.providerUserId}) >= 1`),
    check(
      'oauth_identities_created_at_min',
      sql`${table.createdAt} >= ${sql.raw(String(DB_EPOCH_SECONDS_MIN))}`,
    ),
  ],
);

/**
 * D1-backed sessions (D-015, S-02). Only SHA-256 hash of the session token is stored.
 */
export const sessions = sqliteTable(
  'sessions',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    tokenHash: text('token_hash').notNull(),
    createdAt: integer('created_at').notNull(),
    expiresAt: integer('expires_at').notNull(),
    refreshedAt: integer('refreshed_at').notNull(),
  },
  (table) => [
    uniqueIndex('sessions_token_hash_uidx').on(table.tokenHash),
    index('sessions_user_id_idx').on(table.userId),
    index('sessions_expires_at_idx').on(table.expiresAt),
    check('sessions_token_hash_nonempty', sql`length(${table.tokenHash}) >= 1`),
    check(
      'sessions_created_at_min',
      sql`${table.createdAt} >= ${sql.raw(String(DB_EPOCH_SECONDS_MIN))}`,
    ),
    check('sessions_expires_after_created', sql`${table.expiresAt} >= ${table.createdAt}`),
    check(
      'sessions_refreshed_at_min',
      sql`${table.refreshedAt} >= ${sql.raw(String(DB_EPOCH_SECONDS_MIN))}`,
    ),
  ],
);

/**
 * Catalog items (farmables and providers). Never deleted, only deactivated (is_active = 0).
 * Referenced by trackers with ON DELETE RESTRICT.
 */
export const catalogItems = sqliteTable(
  'catalog_items',
  {
    id: text('id').primaryKey(),
    kind: text('kind', { enum: ['farmable', 'provider'] }).notNull(),
    name: text('name').notNull(),
    gameItemId: integer('game_item_id'),
    defaultDurationSeconds: integer('default_duration_seconds').notNull(),
    isActive: integer('is_active').notNull().default(1),
    source: text('source').notNull(),
    createdAt: integer('created_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
    updatedBy: text('updated_by'),
  },
  (table) => [
    uniqueIndex('catalog_items_kind_name_uidx').on(table.kind, table.name),
    index('catalog_items_kind_active_idx').on(table.kind, table.isActive, table.name),
    check('catalog_items_kind_enum', sql`${table.kind} IN ('farmable', 'provider')`),
    check(
      'catalog_items_name_len',
      sql`length(${table.name}) >= ${sql.raw(String(DB_CATALOG_NAME_MIN_LENGTH))} AND length(${table.name}) <= ${sql.raw(String(DB_CATALOG_NAME_MAX_LENGTH))}`,
    ),
    check(
      'catalog_items_game_item_id_positive',
      sql`${table.gameItemId} IS NULL OR ${table.gameItemId} > 0`,
    ),
    check(
      'catalog_items_duration_bounds',
      sql`${table.defaultDurationSeconds} BETWEEN ${sql.raw(String(DB_DURATION_MIN_SECONDS))} AND ${sql.raw(String(DB_DURATION_MAX_SECONDS))}`,
    ),
    check('catalog_items_is_active_bool', sql`${table.isActive} IN (0, 1)`),
    check(
      'catalog_items_source_len',
      sql`length(${table.source}) >= 1 AND length(${table.source}) <= ${sql.raw(String(DB_CATALOG_SOURCE_MAX_LENGTH))}`,
    ),
    check(
      'catalog_items_created_at_min',
      sql`${table.createdAt} >= ${sql.raw(String(DB_EPOCH_SECONDS_MIN))}`,
    ),
    check(
      'catalog_items_updated_at_min',
      sql`${table.updatedAt} >= ${sql.raw(String(DB_EPOCH_SECONDS_MIN))}`,
    ),
  ],
);

/**
 * Worlds owned by users (D-021, FR-04).
 * Names are normalized (trimmed, uppercase, 1-24 ASCII A-Z/0-9).
 */
export const worlds = sqliteTable(
  'worlds',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    createdAt: integer('created_at').notNull(),
  },
  (table) => [
    uniqueIndex('worlds_user_id_name_uidx').on(table.userId, table.name),
    check(
      'worlds_name_format',
      sql`length(${table.name}) BETWEEN ${sql.raw(String(DB_WORLD_NAME_MIN_LENGTH))} AND ${sql.raw(String(DB_WORLD_NAME_MAX_LENGTH))} AND ${table.name} NOT GLOB '*[^A-Z0-9]*'`,
    ),
    check(
      'worlds_created_at_min',
      sql`${table.createdAt} >= ${sql.raw(String(DB_EPOCH_SECONDS_MIN))}`,
    ),
  ],
);

/**
 * Trackers inside worlds (D-014, D-022, FR-05..FR-08).
 * Duplicate catalog items in the same world are allowed.
 * READY is derived (status = 'active' AND ready_at <= server_time).
 */
export const trackers = sqliteTable(
  'trackers',
  {
    id: text('id').primaryKey(),
    worldId: text('world_id')
      .notNull()
      .references(() => worlds.id, { onDelete: 'cascade' }),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    catalogItemId: text('catalog_item_id')
      .notNull()
      .references(() => catalogItems.id, { onDelete: 'restrict' }),
    label: text('label'),
    plantedAt: integer('planted_at').notNull(),
    durationSeconds: integer('duration_seconds').notNull(),
    readyAt: integer('ready_at').notNull(),
    status: text('status', { enum: ['active', 'harvested'] }).notNull(),
    notifiedAt: integer('notified_at'),
    harvestedAt: integer('harvested_at'),
    createdAt: integer('created_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
  },
  (table) => [
    index('trackers_user_status_ready_idx').on(table.userId, table.status, table.readyAt),
    index('trackers_due_tick_idx')
      .on(table.readyAt)
      .where(sql`${table.status} = 'active' AND ${table.notifiedAt} IS NULL`),
    index('trackers_world_id_idx').on(table.worldId),
    index('trackers_catalog_item_id_idx').on(table.catalogItemId),
    check(
      'trackers_label_len',
      sql`${table.label} IS NULL OR (length(${table.label}) >= 1 AND length(${table.label}) <= ${sql.raw(String(DB_LABEL_MAX))})`,
    ),
    check(
      'trackers_planted_at_min',
      sql`${table.plantedAt} >= ${sql.raw(String(DB_EPOCH_SECONDS_MIN))}`,
    ),
    check(
      'trackers_duration_bounds',
      sql`${table.durationSeconds} BETWEEN ${sql.raw(String(DB_DURATION_MIN_SECONDS))} AND ${sql.raw(String(DB_DURATION_MAX_SECONDS))}`,
    ),
    check(
      'trackers_ready_at_consistent',
      sql`${table.readyAt} = ${table.plantedAt} + ${table.durationSeconds}`,
    ),
    check('trackers_status_enum', sql`${table.status} IN ('active', 'harvested')`),
    check(
      'trackers_notified_at_min',
      sql`${table.notifiedAt} IS NULL OR ${table.notifiedAt} >= ${sql.raw(String(DB_EPOCH_SECONDS_MIN))}`,
    ),
    check(
      'trackers_harvested_at_min',
      sql`${table.harvestedAt} IS NULL OR ${table.harvestedAt} >= ${sql.raw(String(DB_EPOCH_SECONDS_MIN))}`,
    ),
    check(
      'trackers_created_at_min',
      sql`${table.createdAt} >= ${sql.raw(String(DB_EPOCH_SECONDS_MIN))}`,
    ),
    check(
      'trackers_updated_at_min',
      sql`${table.updatedAt} >= ${sql.raw(String(DB_EPOCH_SECONDS_MIN))}`,
    ),
  ],
);

/**
 * Web Push subscriptions (FR-09, S-11).
 * Treat endpoint, p256dh, and auth as secrets (never log them).
 */
export const pushSubscriptions = sqliteTable(
  'push_subscriptions',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    endpoint: text('endpoint').notNull(),
    p256dh: text('p256dh').notNull(),
    auth: text('auth').notNull(),
    createdAt: integer('created_at').notNull(),
    lastSuccessAt: integer('last_success_at'),
    failureCount: integer('failure_count').notNull().default(0),
  },
  (table) => [
    uniqueIndex('push_subscriptions_endpoint_uidx').on(table.endpoint),
    index('push_subscriptions_user_id_idx').on(table.userId),
    check(
      'push_subscriptions_endpoint_https',
      sql`length(${table.endpoint}) <= ${sql.raw(String(DB_PUSH_ENDPOINT_MAX_LENGTH))} AND ${table.endpoint} LIKE 'https://%'`,
    ),
    check('push_subscriptions_p256dh_nonempty', sql`length(${table.p256dh}) >= 1`),
    check('push_subscriptions_auth_nonempty', sql`length(${table.auth}) >= 1`),
    check(
      'push_subscriptions_created_at_min',
      sql`${table.createdAt} >= ${sql.raw(String(DB_EPOCH_SECONDS_MIN))}`,
    ),
    check(
      'push_subscriptions_last_success_at_min',
      sql`${table.lastSuccessAt} IS NULL OR ${table.lastSuccessAt} >= ${sql.raw(String(DB_EPOCH_SECONDS_MIN))}`,
    ),
    check('push_subscriptions_failure_count_nonneg', sql`${table.failureCount} >= 0`),
  ],
);

/**
 * Per-device notification outbox (D-025, docs/ARCHITECTURE.md §4B, NFR-07).
 *
 * subscription_id is NULL for 0-subscription users recorded with status = 'skipped'
 * (and set to NULL via ON DELETE SET NULL if a subscription is deleted after enqueue
 * so the consumer can gracefully mark status = 'skipped' instead of losing audit state).
 * Deleting a user cascades and deletes all outbox rows for that user.
 */
export const notificationOutbox = sqliteTable(
  'notification_outbox',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    subscriptionId: text('subscription_id').references(() => pushSubscriptions.id, {
      onDelete: 'set null',
    }),
    trackerIds: text('tracker_ids').notNull(),
    status: text('status', { enum: ['pending', 'sent', 'failed', 'skipped'] }).notNull(),
    attempts: integer('attempts').notNull().default(0),
    nextAttemptAt: integer('next_attempt_at').notNull(),
    leaseUntil: integer('lease_until'),
    createdAt: integer('created_at').notNull(),
    sentAt: integer('sent_at'),
  },
  (table) => [
    index('notification_outbox_dispatch_idx').on(
      table.status,
      table.nextAttemptAt,
      table.leaseUntil,
    ),
    index('notification_outbox_user_id_idx').on(table.userId),
    index('notification_outbox_subscription_id_idx').on(table.subscriptionId),
    index('notification_outbox_created_at_idx').on(table.createdAt),
    check(
      'notification_outbox_tracker_ids_json',
      sql`json_valid(${table.trackerIds}) AND json_type(${table.trackerIds}) = 'array'`,
    ),
    check(
      'notification_outbox_status_enum',
      sql`${table.status} IN ('pending', 'sent', 'failed', 'skipped')`,
    ),
    check('notification_outbox_attempts_nonneg', sql`${table.attempts} >= 0`),
    check(
      'notification_outbox_next_attempt_at_min',
      sql`${table.nextAttemptAt} >= ${sql.raw(String(DB_EPOCH_SECONDS_MIN))}`,
    ),
    check(
      'notification_outbox_lease_until_min',
      sql`${table.leaseUntil} IS NULL OR ${table.leaseUntil} >= ${sql.raw(String(DB_EPOCH_SECONDS_MIN))}`,
    ),
    check(
      'notification_outbox_created_at_min',
      sql`${table.createdAt} >= ${sql.raw(String(DB_EPOCH_SECONDS_MIN))}`,
    ),
    check(
      'notification_outbox_sent_at_min',
      sql`${table.sentAt} IS NULL OR ${table.sentAt} >= ${sql.raw(String(DB_EPOCH_SECONDS_MIN))}`,
    ),
  ],
);

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type OAuthIdentity = typeof oauthIdentities.$inferSelect;
export type NewOAuthIdentity = typeof oauthIdentities.$inferInsert;
export type Session = typeof sessions.$inferSelect;
export type NewSession = typeof sessions.$inferInsert;
export type CatalogItemRow = typeof catalogItems.$inferSelect;
export type NewCatalogItemRow = typeof catalogItems.$inferInsert;
export type WorldRow = typeof worlds.$inferSelect;
export type NewWorldRow = typeof worlds.$inferInsert;
export type TrackerRow = typeof trackers.$inferSelect;
export type NewTrackerRow = typeof trackers.$inferInsert;
export type PushSubscriptionRow = typeof pushSubscriptions.$inferSelect;
export type NewPushSubscriptionRow = typeof pushSubscriptions.$inferInsert;
export type NotificationOutboxRow = typeof notificationOutbox.$inferSelect;
export type NewNotificationOutboxRow = typeof notificationOutbox.$inferInsert;
