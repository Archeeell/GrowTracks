import { extendZodWithOpenApi } from '@asteasolutions/zod-to-openapi';
import { z } from 'zod';
import {
  AVATAR_URL_MAX_LENGTH,
  CATALOG_NAME_MAX_LENGTH,
  CATALOG_NAME_MIN_LENGTH,
  CATALOG_SEARCH_MAX_LENGTH,
  CATALOG_SOURCE_MAX_LENGTH,
  DISPLAY_NAME_MAX_LENGTH,
  DURATION_MAX_SECONDS,
  DURATION_MIN_SECONDS,
  EPOCH_SECONDS_MIN,
  LABEL_MAX,
  PUSH_ENDPOINT_MAX_LENGTH,
  PUSH_KEY_MAX_LENGTH,
  PUSH_KEY_MIN_LENGTH,
  PUSH_KEY_PATTERN,
  WORLD_NAME_MAX_LENGTH,
  WORLD_NAME_MIN_LENGTH,
  WORLD_NAME_PATTERN,
} from './limits.js';

// Initialize Zod OpenAPI extensions once before declaring schemas.
extendZodWithOpenApi(z);

// ---------------------------------------------------------------------------
// Primitives & Enums
// ---------------------------------------------------------------------------

export const UlidSchema = z.ulid().openapi('Ulid', {
  description: 'ULID identifier string.',
  example: '01JGMV8K9P2Q4R6S8T0V2W4X6Y',
});

export const NullableUlidSchema = z.ulid().nullable().openapi('NullableUlid', {
  description: 'Nullable ULID identifier string.',
  example: null,
});

export const EpochSecondsSchema = z.int().min(EPOCH_SECONDS_MIN).openapi('EpochSeconds', {
  description: 'Integer Unix timestamp in seconds (UTC).',
  example: 1766300000,
});

export const NullableEpochSecondsSchema = z
  .int()
  .min(EPOCH_SECONDS_MIN)
  .nullable()
  .openapi('NullableEpochSeconds', {
    description: 'Nullable integer Unix timestamp in seconds (UTC).',
    example: null,
  });

export const DurationSecondsSchema = z
  .int()
  .min(DURATION_MIN_SECONDS)
  .max(DURATION_MAX_SECONDS)
  .openapi('DurationSeconds', {
    description: `Duration in integer seconds (${DURATION_MIN_SECONDS}..${DURATION_MAX_SECONDS}, D-022).`,
    example: 14400,
  });

export const LocaleSchema = z.enum(['en', 'id']).openapi('Locale', {
  description: 'UI locale code (D-008, FR-12).',
});

export const OAuthProviderSchema = z.enum(['discord', 'google']).openapi('OAuthProvider', {
  description: 'Supported OAuth identity provider (D-004, FR-01).',
});

export const ItemKindSchema = z.enum(['farmable', 'provider']).openapi('ItemKind', {
  description: 'Catalog item and tracker kind (D-002).',
});

export const TrackerStatusSchema = z.enum(['active', 'harvested']).openapi('TrackerStatus', {
  description: 'Persisted tracker status; READY is derived from server_time >= ready_at.',
});

export const TrackerFilterStatusSchema = z
  .enum(['active', 'ready', 'harvested'])
  .openapi('TrackerFilterStatus', {
    description:
      'Dashboard status filter. "ready" selects active trackers with ready_at <= server_time.',
  });

export const NormalizedWorldNameSchema = z
  .string()
  .min(WORLD_NAME_MIN_LENGTH)
  .max(WORLD_NAME_MAX_LENGTH)
  .regex(WORLD_NAME_PATTERN, 'World name must contain only uppercase A-Z and 0-9 characters.')
  .openapi('NormalizedWorldName', {
    description: 'Trimmed, uppercased world name (1-24 ASCII A-Z/0-9, D-021).',
    example: 'MYFARM1',
  });

export const WorldNameInputSchema = z
  .string()
  .transform((value) => value.trim().toUpperCase())
  .pipe(NormalizedWorldNameSchema)
  .openapi({
    type: 'string',
    minLength: WORLD_NAME_MIN_LENGTH,
    maxLength: WORLD_NAME_MAX_LENGTH,
    pattern: WORLD_NAME_PATTERN.source,
    description:
      'World name input (1-24 ASCII A-Z/0-9). Lowercase and surrounding whitespace are accepted and normalized server-side (D-021).',
    example: 'MYFARM1',
  });

export const TrackerLabelSchema = z
  .string()
  .trim()
  .min(1)
  .max(LABEL_MAX)
  .openapi('TrackerLabel', {
    description: `User label to distinguish duplicate items in a world (max ${LABEL_MAX} chars, FR-05 AC4).`,
    example: 'Left side',
  });

export const NullableTrackerLabelSchema = z
  .string()
  .trim()
  .min(1)
  .max(LABEL_MAX)
  .nullable()
  .openapi('NullableTrackerLabel', {
    description: `Optional user label to distinguish duplicate items in a world (max ${LABEL_MAX} chars, FR-05 AC4).`,
    example: 'Left side',
  });

export const IdParamSchema = z.strictObject({
  id: UlidSchema,
});

export const ProviderParamSchema = z.strictObject({
  provider: OAuthProviderSchema,
});

// ---------------------------------------------------------------------------
// Error Envelope (API-CONTRACT.md)
// ---------------------------------------------------------------------------

export const ErrorCodeSchema = z
  .enum([
    'unauthenticated',
    'forbidden',
    'not_found',
    'validation_failed',
    'conflict',
    'quota_exceeded',
    'rate_limited',
    'internal',
  ])
  .openapi('ErrorCode');

export const ErrorDetailsSchema = z.record(z.string(), z.unknown()).openapi('ErrorDetails', {
  description: 'Optional machine-readable error metadata.',
  example: { field: 'duration_seconds' },
});

export const ErrorBodySchema = z
  .strictObject({
    error: z.strictObject({
      code: ErrorCodeSchema,
      message: z.string().min(1).openapi({
        description: 'English diagnostic message for logs; clients localize by code.',
        example: 'Duration is too long.',
      }),
      details: ErrorDetailsSchema.optional(),
    }),
  })
  .openapi('ErrorResponse');

// ---------------------------------------------------------------------------
// Health (NFR)
// ---------------------------------------------------------------------------

export const HealthResponseSchema = z
  .strictObject({
    status: z.literal('ok'),
    server_time: EpochSecondsSchema,
  })
  .openapi('HealthResponse');

// ---------------------------------------------------------------------------
// Auth (FR-01)
// ---------------------------------------------------------------------------

export const OAuthStartQuerySchema = z.strictObject({});

export const OAuthCallbackQuerySchema = z.strictObject({
  code: z.string().min(1).max(2048).optional(),
  state: z.string().min(1).max(2048).optional(),
  error: z.string().min(1).max(256).optional(),
  error_description: z.string().min(1).max(1024).optional(),
});

export const LogoutResponseSchema = z
  .strictObject({
    ok: z.literal(true),
  })
  .openapi('LogoutResponse');

// ---------------------------------------------------------------------------
// Account / Me (FR-02, FR-12)
// ---------------------------------------------------------------------------

export const AvatarUrlSchema = z
  .url({ protocol: /^https$/ })
  .max(AVATAR_URL_MAX_LENGTH)
  .nullable()
  .openapi('AvatarUrl', {
    description: 'Optional HTTPS avatar URL from the OAuth provider (NFR-06, D-023).',
    example: null,
  });

export const MeSchema = z
  .strictObject({
    id: UlidSchema,
    display_name: z.string().min(1).max(DISPLAY_NAME_MAX_LENGTH).openapi({
      example: 'GrowFarmer',
    }),
    avatar_url: AvatarUrlSchema,
    locale: LocaleSchema,
    is_admin: z.boolean().openapi({
      description: 'True only when this user matches ADMIN_OAUTH_IDS (S-10).',
      example: false,
    }),
    created_at: EpochSecondsSchema,
  })
  .openapi('Me');

export const MeResponseSchema = z
  .strictObject({
    user: MeSchema,
  })
  .openapi('MeResponse');

export const UpdateMeRequestSchema = z
  .strictObject({
    locale: LocaleSchema,
  })
  .openapi('UpdateMeRequest');

export const DeleteMeResponseSchema = z
  .strictObject({
    deleted: z.literal(true),
  })
  .openapi('DeleteMeResponse');

// ---------------------------------------------------------------------------
// Catalog (FR-03) & Admin Catalog (FR-13)
// ---------------------------------------------------------------------------

export const CatalogItemSummarySchema = z
  .strictObject({
    id: UlidSchema,
    name: z.string().min(CATALOG_NAME_MIN_LENGTH).max(CATALOG_NAME_MAX_LENGTH).openapi({
      example: 'Laser Grid',
    }),
    kind: ItemKindSchema,
  })
  .openapi('CatalogItemSummary');

export const CatalogItemSchema = z
  .strictObject({
    id: UlidSchema,
    kind: ItemKindSchema,
    name: z.string().min(CATALOG_NAME_MIN_LENGTH).max(CATALOG_NAME_MAX_LENGTH).openapi({
      example: 'Laser Grid',
    }),
    game_item_id: z.int().positive().nullable().openapi({
      example: 5666,
    }),
    default_duration_seconds: DurationSecondsSchema,
  })
  .openapi('CatalogItem');

export const CatalogQuerySchema = z.strictObject({
  kind: ItemKindSchema.optional(),
  q: z.string().trim().max(CATALOG_SEARCH_MAX_LENGTH).optional(),
});

export const CatalogListResponseSchema = z
  .strictObject({
    items: z.array(CatalogItemSchema),
  })
  .openapi('CatalogListResponse');

export const AdminCatalogItemSchema = z
  .strictObject({
    ...CatalogItemSchema.shape,
    is_active: z.boolean(),
    source: z.string().min(1).max(CATALOG_SOURCE_MAX_LENGTH).openapi({
      description: 'Attribution key into docs/DATA-SOURCES.md.',
      example: 'local-itemsdat',
    }),
    created_at: EpochSecondsSchema,
    updated_at: EpochSecondsSchema,
    updated_by: NullableUlidSchema,
  })
  .openapi('AdminCatalogItem');

export const AdminCatalogListResponseSchema = z
  .strictObject({
    items: z.array(AdminCatalogItemSchema),
  })
  .openapi('AdminCatalogListResponse');

export const CreateAdminCatalogItemRequestSchema = z
  .strictObject({
    kind: ItemKindSchema,
    name: z.string().trim().min(CATALOG_NAME_MIN_LENGTH).max(CATALOG_NAME_MAX_LENGTH),
    game_item_id: z.int().positive().nullable().optional(),
    default_duration_seconds: DurationSecondsSchema,
    source: z.string().trim().min(1).max(CATALOG_SOURCE_MAX_LENGTH),
    is_active: z.boolean().optional(),
  })
  .openapi('CreateAdminCatalogItemRequest');

export const UpdateAdminCatalogItemRequestSchema = z
  .strictObject({
    name: z.string().trim().min(CATALOG_NAME_MIN_LENGTH).max(CATALOG_NAME_MAX_LENGTH).optional(),
    game_item_id: z.int().positive().nullable().optional(),
    default_duration_seconds: DurationSecondsSchema.optional(),
    source: z.string().trim().min(1).max(CATALOG_SOURCE_MAX_LENGTH).optional(),
    is_active: z.boolean().optional(),
  })
  .refine((value) => Object.values(value).some((v) => v !== undefined), {
    message: 'At least one field must be provided.',
  })
  .openapi('UpdateAdminCatalogItemRequest', { minProperties: 1 });

export const AdminCatalogItemResponseSchema = z
  .strictObject({
    item: AdminCatalogItemSchema,
  })
  .openapi('AdminCatalogItemResponse');

// ---------------------------------------------------------------------------
// Worlds (FR-04)
// ---------------------------------------------------------------------------

export const WorldSchema = z
  .strictObject({
    id: UlidSchema,
    name: NormalizedWorldNameSchema,
    created_at: EpochSecondsSchema,
  })
  .openapi('World');

export const WorldsListResponseSchema = z
  .strictObject({
    worlds: z.array(WorldSchema),
  })
  .openapi('WorldsListResponse');

export const WorldResponseSchema = z
  .strictObject({
    world: WorldSchema,
  })
  .openapi('WorldResponse');

export const CreateWorldRequestSchema = z
  .strictObject({
    name: WorldNameInputSchema,
  })
  .openapi('CreateWorldRequest');

export const UpdateWorldRequestSchema = z
  .strictObject({
    name: WorldNameInputSchema,
  })
  .openapi('UpdateWorldRequest');

export const DeleteWorldResponseSchema = z
  .strictObject({
    deleted: z.literal(true),
    id: UlidSchema,
  })
  .openapi('DeleteWorldResponse');

// ---------------------------------------------------------------------------
// Trackers (FR-05, FR-06, FR-07, FR-08, FR-15)
// ---------------------------------------------------------------------------

export const TrackerSchema = z
  .strictObject({
    id: UlidSchema,
    world_id: UlidSchema,
    catalog_item: CatalogItemSummarySchema,
    label: NullableTrackerLabelSchema,
    planted_at: EpochSecondsSchema,
    duration_seconds: DurationSecondsSchema,
    ready_at: EpochSecondsSchema,
    status: TrackerStatusSchema,
    harvested_at: NullableEpochSecondsSchema,
  })
  .openapi('Tracker');

export const TrackersQuerySchema = z.strictObject({
  status: TrackerFilterStatusSchema.optional(),
  kind: ItemKindSchema.optional(),
  world_id: UlidSchema.optional(),
});

export const TrackersListResponseSchema = z
  .strictObject({
    server_time: EpochSecondsSchema,
    trackers: z.array(TrackerSchema),
  })
  .openapi('TrackersListResponse');

export const TrackerResponseSchema = z
  .strictObject({
    server_time: EpochSecondsSchema,
    tracker: TrackerSchema,
  })
  .openapi('TrackerResponse');

export const CreateTrackerRequestSchema = z
  .strictObject({
    catalog_item_id: UlidSchema,
    label: NullableTrackerLabelSchema.optional(),
    duration_seconds: DurationSecondsSchema.optional(),
    planted_at: EpochSecondsSchema.optional(),
  })
  .openapi('CreateTrackerRequest');

export const UpdateTrackerRequestSchema = z
  .strictObject({
    label: NullableTrackerLabelSchema.optional(),
    duration_seconds: DurationSecondsSchema.optional(),
    planted_at: EpochSecondsSchema.optional(),
  })
  .refine((value) => Object.values(value).some((v) => v !== undefined), {
    message: 'At least one field must be provided.',
  })
  .openapi('UpdateTrackerRequest', { minProperties: 1 });

export const DeleteTrackerResponseSchema = z
  .strictObject({
    deleted: z.literal(true),
    id: UlidSchema,
    server_time: EpochSecondsSchema,
  })
  .openapi('DeleteTrackerResponse');

export const EmptyActionBodySchema = z.strictObject({});

// ---------------------------------------------------------------------------
// Web Push Subscriptions (FR-09, S-11)
// ---------------------------------------------------------------------------

export const PushPublicKeyResponseSchema = z
  .strictObject({
    public_key: z.string().min(1).max(256).openapi({
      description: 'Base64url-encoded VAPID public key.',
      example:
        'BEl62iUYgUivxIkv69yViEuiBIa-Ib9-SkvMeAtA3LFgDzkrxZJjSgSnfckjBJuBkr3qBUYIHBQFLXYp5Nksh8U',
    }),
  })
  .openapi('PushPublicKeyResponse');

export const PushSubscriptionKeysSchema = z.strictObject({
  p256dh: z
    .string()
    .min(PUSH_KEY_MIN_LENGTH)
    .max(PUSH_KEY_MAX_LENGTH)
    .regex(PUSH_KEY_PATTERN, 'Must be a valid base64url string.')
    .openapi({
      description: 'Client ECDH P-256 public key (base64url). Never logged (S-11).',
    }),
  auth: z
    .string()
    .min(PUSH_KEY_MIN_LENGTH)
    .max(PUSH_KEY_MAX_LENGTH)
    .regex(PUSH_KEY_PATTERN, 'Must be a valid base64url string.')
    .openapi({
      description: 'Client authentication secret (base64url). Never logged (S-11).',
    }),
});

export const CreatePushSubscriptionRequestSchema = z
  .strictObject({
    endpoint: z
      .url({ protocol: /^https$/ })
      .max(PUSH_ENDPOINT_MAX_LENGTH)
      .openapi({
        description: 'HTTPS push service endpoint URL. Never logged (S-11).',
        example: 'https://fcm.googleapis.com/fcm/send/example-token',
      }),
    keys: PushSubscriptionKeysSchema,
  })
  .openapi('CreatePushSubscriptionRequest');

export const PushSubscriptionSchema = z
  .strictObject({
    id: UlidSchema,
    created_at: EpochSecondsSchema,
    last_success_at: NullableEpochSecondsSchema,
  })
  .openapi('PushSubscription', {
    description:
      'Safe representation of a stored subscription; endpoint and keys are never echoed back (S-11).',
  });

export const PushSubscriptionResponseSchema = z
  .strictObject({
    subscription: PushSubscriptionSchema,
  })
  .openapi('PushSubscriptionResponse');

export const DeletePushSubscriptionResponseSchema = z
  .strictObject({
    deleted: z.literal(true),
    id: UlidSchema,
  })
  .openapi('DeletePushSubscriptionResponse');

// ---------------------------------------------------------------------------
// Queue message payload (internal Worker producer -> consumer contract, D-025)
// ---------------------------------------------------------------------------

export const NotificationQueueMessageSchema = z
  .strictObject({
    outbox_id: UlidSchema,
  })
  .openapi('NotificationQueueMessage', {
    description:
      'Strictly ID-only message sent via Cloudflare Queues (ARCHITECTURE.md section 4B).',
  });

// ---------------------------------------------------------------------------
// Exported TypeScript types
// ---------------------------------------------------------------------------

export type Ulid = z.infer<typeof UlidSchema>;
export type EpochSeconds = z.infer<typeof EpochSecondsSchema>;
export type DurationSeconds = z.infer<typeof DurationSecondsSchema>;
export type Locale = z.infer<typeof LocaleSchema>;
export type OAuthProvider = z.infer<typeof OAuthProviderSchema>;
export type ItemKind = z.infer<typeof ItemKindSchema>;
export type TrackerStatus = z.infer<typeof TrackerStatusSchema>;
export type TrackerFilterStatus = z.infer<typeof TrackerFilterStatusSchema>;
export type ErrorCode = z.infer<typeof ErrorCodeSchema>;
export type ErrorResponse = z.infer<typeof ErrorBodySchema>;
export type HealthResponse = z.infer<typeof HealthResponseSchema>;
export type LogoutResponse = z.infer<typeof LogoutResponseSchema>;
export type Me = z.infer<typeof MeSchema>;
export type MeResponse = z.infer<typeof MeResponseSchema>;
export type UpdateMeRequest = z.infer<typeof UpdateMeRequestSchema>;
export type DeleteMeResponse = z.infer<typeof DeleteMeResponseSchema>;
export type CatalogItemSummary = z.infer<typeof CatalogItemSummarySchema>;
export type CatalogItem = z.infer<typeof CatalogItemSchema>;
export type CatalogQuery = z.infer<typeof CatalogQuerySchema>;
export type CatalogListResponse = z.infer<typeof CatalogListResponseSchema>;
export type AdminCatalogItem = z.infer<typeof AdminCatalogItemSchema>;
export type AdminCatalogListResponse = z.infer<typeof AdminCatalogListResponseSchema>;
export type CreateAdminCatalogItemRequest = z.infer<typeof CreateAdminCatalogItemRequestSchema>;
export type UpdateAdminCatalogItemRequest = z.infer<typeof UpdateAdminCatalogItemRequestSchema>;
export type AdminCatalogItemResponse = z.infer<typeof AdminCatalogItemResponseSchema>;
export type World = z.infer<typeof WorldSchema>;
export type WorldsListResponse = z.infer<typeof WorldsListResponseSchema>;
export type WorldResponse = z.infer<typeof WorldResponseSchema>;
export type CreateWorldRequest = z.infer<typeof CreateWorldRequestSchema>;
export type UpdateWorldRequest = z.infer<typeof UpdateWorldRequestSchema>;
export type DeleteWorldResponse = z.infer<typeof DeleteWorldResponseSchema>;
export type Tracker = z.infer<typeof TrackerSchema>;
export type TrackersQuery = z.infer<typeof TrackersQuerySchema>;
export type TrackersListResponse = z.infer<typeof TrackersListResponseSchema>;
export type TrackerResponse = z.infer<typeof TrackerResponseSchema>;
export type CreateTrackerRequest = z.infer<typeof CreateTrackerRequestSchema>;
export type UpdateTrackerRequest = z.infer<typeof UpdateTrackerRequestSchema>;
export type DeleteTrackerResponse = z.infer<typeof DeleteTrackerResponseSchema>;
export type PushPublicKeyResponse = z.infer<typeof PushPublicKeyResponseSchema>;
export type CreatePushSubscriptionRequest = z.infer<typeof CreatePushSubscriptionRequestSchema>;
export type PushSubscription = z.infer<typeof PushSubscriptionSchema>;
export type PushSubscriptionResponse = z.infer<typeof PushSubscriptionResponseSchema>;
export type DeletePushSubscriptionResponse = z.infer<typeof DeletePushSubscriptionResponseSchema>;
export type NotificationQueueMessage = z.infer<typeof NotificationQueueMessageSchema>;
