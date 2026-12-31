import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  DURATION_MAX_SECONDS,
  DURATION_MIN_SECONDS,
  LABEL_MAX,
  WORLD_NAME_MAX_LENGTH,
} from './limits.js';
import {
  makeMockErrorResponse,
  mockAdminCatalogItemResponse,
  mockAdminCatalogListResponse,
  mockCatalogListResponse,
  mockDeleteMeResponse,
  mockDeletePushSubscriptionResponse,
  mockDeleteTrackerResponse,
  mockDeleteWorldResponse,
  mockHealthResponse,
  mockLogoutResponse,
  mockMeResponse,
  mockNotificationQueueMessage,
  mockPushPublicKeyResponse,
  mockPushSubscriptionResponse,
  mockTrackerResponse,
  mockTrackersListResponse,
  mockWorldResponse,
  mockWorldsListResponse,
} from './mocks.js';
import { buildOpenApiDocument } from './openapi.js';
import {
  AdminCatalogItemResponseSchema,
  AdminCatalogListResponseSchema,
  CatalogListResponseSchema,
  CreateAdminCatalogItemRequestSchema,
  CreatePushSubscriptionRequestSchema,
  CreateTrackerRequestSchema,
  CreateWorldRequestSchema,
  DeleteMeResponseSchema,
  DeletePushSubscriptionResponseSchema,
  DeleteTrackerResponseSchema,
  DeleteWorldResponseSchema,
  ErrorBodySchema,
  HealthResponseSchema,
  LogoutResponseSchema,
  MeResponseSchema,
  NotificationQueueMessageSchema,
  PushPublicKeyResponseSchema,
  PushSubscriptionResponseSchema,
  TrackerResponseSchema,
  TrackersListResponseSchema,
  UpdateAdminCatalogItemRequestSchema,
  UpdateMeRequestSchema,
  UpdateTrackerRequestSchema,
  UpdateWorldRequestSchema,
  WorldResponseSchema,
  WorldsListResponseSchema,
} from './schemas.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const generatedOpenApiPath = path.resolve(here, '../openapi/openapi.json');

const VALID_ULID = '01JGMV8K9P2Q4R6S8T0V2W4X6Y';

describe('contract schemas', () => {
  it('normalizes and validates world names according to D-021', () => {
    expect(CreateWorldRequestSchema.parse({ name: '  myfarm1  ' })).toEqual({ name: 'MYFARM1' });
    expect(UpdateWorldRequestSchema.parse({ name: 'a' })).toEqual({ name: 'A' });
    expect(CreateWorldRequestSchema.safeParse({ name: '' }).success).toBe(false);
    expect(CreateWorldRequestSchema.safeParse({ name: '   ' }).success).toBe(false);
    expect(CreateWorldRequestSchema.safeParse({ name: 'MY FARM' }).success).toBe(false);
    expect(CreateWorldRequestSchema.safeParse({ name: 'FARM-1' }).success).toBe(false);
    expect(
      CreateWorldRequestSchema.safeParse({ name: 'A'.repeat(WORLD_NAME_MAX_LENGTH + 1) }).success,
    ).toBe(false);
  });

  it('rejects unknown fields on write schemas (API-CONTRACT.md, FR-15 AC2)', () => {
    expect(UpdateMeRequestSchema.safeParse({ locale: 'id', extra: true }).success).toBe(false);
    expect(CreateWorldRequestSchema.safeParse({ name: 'FARM1', extra: 1 }).success).toBe(false);
    expect(
      CreateTrackerRequestSchema.safeParse({ catalog_item_id: VALID_ULID, ready_at: 123 }).success,
    ).toBe(false);
    expect(UpdateTrackerRequestSchema.safeParse({ label: 'A', status: 'active' }).success).toBe(
      false,
    );
    expect(
      CreateAdminCatalogItemRequestSchema.safeParse({
        kind: 'farmable',
        name: 'Laser Grid',
        default_duration_seconds: DURATION_MIN_SECONDS,
        source: 'local-itemsdat',
        unexpected: true,
      }).success,
    ).toBe(false);
  });

  it('enforces duration, label, and integer timestamp bounds (D-022, FR-05)', () => {
    expect(
      CreateTrackerRequestSchema.safeParse({
        catalog_item_id: VALID_ULID,
        duration_seconds: DURATION_MIN_SECONDS,
      }).success,
    ).toBe(true);
    expect(
      CreateTrackerRequestSchema.safeParse({
        catalog_item_id: VALID_ULID,
        duration_seconds: DURATION_MAX_SECONDS,
      }).success,
    ).toBe(true);
    expect(
      CreateTrackerRequestSchema.safeParse({
        catalog_item_id: VALID_ULID,
        duration_seconds: DURATION_MIN_SECONDS - 1,
      }).success,
    ).toBe(false);
    expect(
      CreateTrackerRequestSchema.safeParse({
        catalog_item_id: VALID_ULID,
        duration_seconds: DURATION_MAX_SECONDS + 1,
      }).success,
    ).toBe(false);
    expect(
      CreateTrackerRequestSchema.safeParse({
        catalog_item_id: VALID_ULID,
        duration_seconds: 120.5,
      }).success,
    ).toBe(false);
    expect(
      CreateTrackerRequestSchema.safeParse({
        catalog_item_id: VALID_ULID,
        label: 'x'.repeat(LABEL_MAX + 1),
      }).success,
    ).toBe(false);
    expect(
      CreateTrackerRequestSchema.safeParse({
        catalog_item_id: VALID_ULID,
        planted_at: -1,
      }).success,
    ).toBe(false);
  });

  it('requires at least one defined field on PATCH schemas', () => {
    expect(UpdateTrackerRequestSchema.safeParse({}).success).toBe(false);
    expect(UpdateTrackerRequestSchema.safeParse({ label: undefined }).success).toBe(false);
    expect(UpdateAdminCatalogItemRequestSchema.safeParse({}).success).toBe(false);
    expect(UpdateAdminCatalogItemRequestSchema.safeParse({ name: undefined }).success).toBe(false);
    expect(UpdateTrackerRequestSchema.safeParse({ label: null }).success).toBe(true);
    expect(UpdateAdminCatalogItemRequestSchema.safeParse({ is_active: false }).success).toBe(true);
  });

  it('enforces HTTPS endpoints and base64url keys on push subscriptions (S-11)', () => {
    const validKeys = {
      p256dh: 'BEl62iUYgUivxIkv69yViEuiBIa-Ib9-SkvMeAtA3LFg',
      auth: 'tBHItJI5svbpez7KI4CCXg',
    };
    expect(
      CreatePushSubscriptionRequestSchema.safeParse({
        endpoint: 'https://fcm.googleapis.com/fcm/send/abc',
        keys: validKeys,
      }).success,
    ).toBe(true);
    expect(
      CreatePushSubscriptionRequestSchema.safeParse({
        endpoint: 'https://fcm.googleapis.com/fcm/send/abc',
        keys: {
          p256dh: `${validKeys.p256dh}==`,
          auth: `${validKeys.auth}==`,
        },
      }).success,
    ).toBe(true);
    expect(
      CreatePushSubscriptionRequestSchema.safeParse({
        endpoint: 'http://insecure.example/push',
        keys: validKeys,
      }).success,
    ).toBe(false);
    expect(
      CreatePushSubscriptionRequestSchema.safeParse({
        endpoint: 'javascript:alert(1)',
        keys: validKeys,
      }).success,
    ).toBe(false);
    for (const badKey of [
      '!@#$%^&*()_+-=[]{}',
      'standard+base64/key',
      'contains spaces in key',
      'equals=in=middle=key',
    ]) {
      expect(
        CreatePushSubscriptionRequestSchema.safeParse({
          endpoint: 'https://fcm.googleapis.com/fcm/send/abc',
          keys: { ...validKeys, p256dh: badKey },
        }).success,
      ).toBe(false);
      expect(
        CreatePushSubscriptionRequestSchema.safeParse({
          endpoint: 'https://fcm.googleapis.com/fcm/send/abc',
          keys: { ...validKeys, auth: badKey },
        }).success,
      ).toBe(false);
    }
  });

  it('keeps NotificationQueueMessage strictly ID-only (D-025)', () => {
    expect(NotificationQueueMessageSchema.safeParse({ outbox_id: VALID_ULID }).success).toBe(true);
    expect(
      NotificationQueueMessageSchema.safeParse({
        outbox_id: VALID_ULID,
        endpoint: 'https://fcm.googleapis.com/fcm/send/abc',
      }).success,
    ).toBe(false);
  });

  it('parses every exported mock fixture cleanly through its schema', () => {
    expect(HealthResponseSchema.parse(mockHealthResponse)).toEqual(mockHealthResponse);
    expect(LogoutResponseSchema.parse(mockLogoutResponse)).toEqual(mockLogoutResponse);
    expect(MeResponseSchema.parse(mockMeResponse)).toEqual(mockMeResponse);
    expect(DeleteMeResponseSchema.parse(mockDeleteMeResponse)).toEqual(mockDeleteMeResponse);
    expect(CatalogListResponseSchema.parse(mockCatalogListResponse)).toEqual(
      mockCatalogListResponse,
    );
    expect(AdminCatalogListResponseSchema.parse(mockAdminCatalogListResponse)).toEqual(
      mockAdminCatalogListResponse,
    );
    expect(AdminCatalogItemResponseSchema.parse(mockAdminCatalogItemResponse)).toEqual(
      mockAdminCatalogItemResponse,
    );
    expect(WorldsListResponseSchema.parse(mockWorldsListResponse)).toEqual(mockWorldsListResponse);
    expect(WorldResponseSchema.parse(mockWorldResponse)).toEqual(mockWorldResponse);
    expect(DeleteWorldResponseSchema.parse(mockDeleteWorldResponse)).toEqual(
      mockDeleteWorldResponse,
    );
    expect(TrackersListResponseSchema.parse(mockTrackersListResponse)).toEqual(
      mockTrackersListResponse,
    );
    expect(TrackerResponseSchema.parse(mockTrackerResponse)).toEqual(mockTrackerResponse);
    expect(DeleteTrackerResponseSchema.parse(mockDeleteTrackerResponse)).toEqual(
      mockDeleteTrackerResponse,
    );
    expect(PushPublicKeyResponseSchema.parse(mockPushPublicKeyResponse)).toEqual(
      mockPushPublicKeyResponse,
    );
    expect(PushSubscriptionResponseSchema.parse(mockPushSubscriptionResponse)).toEqual(
      mockPushSubscriptionResponse,
    );
    expect(DeletePushSubscriptionResponseSchema.parse(mockDeletePushSubscriptionResponse)).toEqual(
      mockDeletePushSubscriptionResponse,
    );
    expect(NotificationQueueMessageSchema.parse(mockNotificationQueueMessage)).toEqual(
      mockNotificationQueueMessage,
    );

    const err = makeMockErrorResponse('validation_failed', 'Duration is too long.', {
      field: 'duration_seconds',
    });
    expect(ErrorBodySchema.parse(err)).toEqual(err);
  });
});

describe('generated OpenAPI document', () => {
  it('matches packages/contract/openapi/openapi.json and includes all 24 planned endpoints', () => {
    const expected = buildOpenApiDocument();
    const committed = JSON.parse(readFileSync(generatedOpenApiPath, 'utf8'));
    expect(committed).toEqual(expected);

    const ops = Object.entries(committed.paths as Record<string, Record<string, unknown>>).flatMap(
      ([route, methods]) =>
        Object.keys(methods).map((method) => `${method.toUpperCase()} ${route}`),
    );

    expect(ops).toHaveLength(24);
    expect(ops).toEqual(
      expect.arrayContaining([
        'GET /api/v1/health',
        'GET /api/v1/auth/{provider}/start',
        'GET /api/v1/auth/{provider}/callback',
        'POST /api/v1/auth/logout',
        'GET /api/v1/me',
        'PATCH /api/v1/me',
        'DELETE /api/v1/me',
        'GET /api/v1/catalog',
        'GET /api/v1/worlds',
        'POST /api/v1/worlds',
        'PATCH /api/v1/worlds/{id}',
        'DELETE /api/v1/worlds/{id}',
        'GET /api/v1/trackers',
        'POST /api/v1/worlds/{id}/trackers',
        'PATCH /api/v1/trackers/{id}',
        'DELETE /api/v1/trackers/{id}',
        'POST /api/v1/trackers/{id}/harvest',
        'POST /api/v1/trackers/{id}/replant',
        'GET /api/v1/push/public-key',
        'POST /api/v1/push/subscriptions',
        'DELETE /api/v1/push/subscriptions/{id}',
        'GET /api/v1/admin/catalog',
        'POST /api/v1/admin/catalog',
        'PATCH /api/v1/admin/catalog/{id}',
      ]),
    );

    expect(committed.components?.securitySchemes?.sessionCookie).toBeDefined();
    expect(committed.components?.schemas?.NotificationQueueMessage).toBeDefined();
  });

  it('emits valid OpenAPI 3.1 JSON Schema structures without contradictory allOf or invalid examples', () => {
    const doc = buildOpenApiDocument();
    const schemas = (doc.components?.schemas ?? {}) as Record<string, Record<string, unknown>>;

    function walk(node: unknown, pointer: string): void {
      if (Array.isArray(node)) {
        node.forEach((item, index) => walk(item, `${pointer}[${index}]`));
        return;
      }
      if (!node || typeof node !== 'object') {
        return;
      }
      const obj = node as Record<string, unknown>;

      if (Array.isArray(obj.allOf)) {
        const subschemas = obj.allOf.filter(
          (entry): entry is Record<string, unknown> => Boolean(entry) && typeof entry === 'object',
        );
        const hasRef = subschemas.some((entry) => typeof entry.$ref === 'string');
        const hasClosedObject = subschemas.some((entry) => entry.additionalProperties === false);
        const hasNullUnion = subschemas.some(
          (entry) => Array.isArray(entry.type) && entry.type.includes('null'),
        );

        expect(hasClosedObject, `${pointer} combines allOf with additionalProperties: false`).toBe(
          false,
        );
        expect(hasRef && hasNullUnion, `${pointer} combines allOf $ref with null type union`).toBe(
          false,
        );
      }

      if (typeof obj.pattern === 'string' && typeof obj.example === 'string') {
        expect(
          new RegExp(obj.pattern).test(obj.example),
          `${pointer} example ${JSON.stringify(obj.example)} does not match pattern ${obj.pattern}`,
        ).toBe(true);
      }

      for (const [key, value] of Object.entries(obj)) {
        walk(value, `${pointer}.${key}`);
      }
    }

    walk(doc, '$');

    const adminCatalogItem = schemas.AdminCatalogItem;
    expect(adminCatalogItem).toBeDefined();
    expect(adminCatalogItem?.type).toBe('object');
    expect(adminCatalogItem?.allOf).toBeUndefined();
    expect(adminCatalogItem?.additionalProperties).toBe(false);
    expect(Object.keys((adminCatalogItem?.properties ?? {}) as Record<string, unknown>)).toEqual(
      expect.arrayContaining([
        'id',
        'kind',
        'name',
        'game_item_id',
        'default_duration_seconds',
        'is_active',
        'source',
        'created_at',
        'updated_at',
        'updated_by',
      ]),
    );

    expect(schemas.Ulid?.type).toBe('string');
    expect(schemas.EpochSeconds?.type).toBe('integer');
    expect(schemas.NullableUlid?.type).toEqual(['string', 'null']);
    expect(schemas.NullableEpochSeconds?.type).toEqual(['integer', 'null']);
    expect(schemas.NullableTrackerLabel?.type).toEqual(['string', 'null']);
    if (schemas.TrackerLabel) {
      expect(schemas.TrackerLabel.type).toBe('string');
    }

    expect(schemas.UpdateTrackerRequest?.minProperties).toBe(1);
    expect(schemas.UpdateAdminCatalogItemRequest?.minProperties).toBe(1);

    const trackerProps = (schemas.Tracker?.properties ?? {}) as Record<
      string,
      Record<string, unknown>
    >;
    expect(trackerProps.label?.$ref).toBe('#/components/schemas/NullableTrackerLabel');
    expect(trackerProps.harvested_at?.$ref).toBe('#/components/schemas/NullableEpochSeconds');

    const pushSubProps = (schemas.PushSubscription?.properties ?? {}) as Record<
      string,
      Record<string, unknown>
    >;
    expect(pushSubProps.last_success_at?.$ref).toBe('#/components/schemas/NullableEpochSeconds');

    const adminProps = (adminCatalogItem?.properties ?? {}) as Record<
      string,
      Record<string, unknown>
    >;
    expect(adminProps.updated_by?.$ref).toBe('#/components/schemas/NullableUlid');
  });
});
