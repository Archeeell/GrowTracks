import { OpenAPIRegistry, OpenApiGeneratorV31 } from '@asteasolutions/zod-to-openapi';
import {
  AdminCatalogItemResponseSchema,
  AdminCatalogListResponseSchema,
  CatalogListResponseSchema,
  CatalogQuerySchema,
  CreateAdminCatalogItemRequestSchema,
  CreatePushSubscriptionRequestSchema,
  CreateTrackerRequestSchema,
  CreateWorldRequestSchema,
  DeleteMeResponseSchema,
  DeletePushSubscriptionResponseSchema,
  DeleteTrackerResponseSchema,
  DeleteWorldResponseSchema,
  EmptyActionBodySchema,
  ErrorBodySchema,
  HealthResponseSchema,
  IdParamSchema,
  LogoutResponseSchema,
  MeResponseSchema,
  NotificationQueueMessageSchema,
  OAuthCallbackQuerySchema,
  ProviderParamSchema,
  PushPublicKeyResponseSchema,
  PushSubscriptionResponseSchema,
  TrackerResponseSchema,
  TrackersListResponseSchema,
  TrackersQuerySchema,
  UpdateAdminCatalogItemRequestSchema,
  UpdateMeRequestSchema,
  UpdateTrackerRequestSchema,
  UpdateWorldRequestSchema,
  WorldResponseSchema,
  WorldsListResponseSchema,
} from './schemas.js';

export const API_BASE_PATH = '/api/v1';
export const OPENAPI_VERSION = '3.1.0';
export const CONTRACT_VERSION = '1.0.0';

function jsonContent(schema: Parameters<OpenAPIRegistry['register']>[1]) {
  return {
    content: {
      'application/json': { schema },
    },
  };
}

function errorResponse(description: string) {
  return {
    description,
    ...jsonContent(ErrorBodySchema),
  };
}

export function buildOpenApiDocument(): ReturnType<OpenApiGeneratorV31['generateDocument']> {
  const registry = new OpenAPIRegistry();

  const sessionCookie = registry.registerComponent('securitySchemes', 'sessionCookie', {
    type: 'apiKey',
    in: 'cookie',
    name: '__Host-gt_session',
    description: 'Session cookie (HttpOnly; Secure; SameSite=Lax; Path=/). See SECURITY.md S-02.',
  });

  // Register internal queue payload schema as a component for reference without exposing a route.
  registry.register('NotificationQueueMessage', NotificationQueueMessageSchema);

  const authRequired = [{ [sessionCookie.name]: [] }];

  // -------------------------------------------------------------------------
  // Health
  // -------------------------------------------------------------------------
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/health`,
    operationId: 'getHealth',
    tags: ['Health'],
    summary: 'Liveness check',
    responses: {
      200: { description: 'Service is healthy.', ...jsonContent(HealthResponseSchema) },
      500: errorResponse('Unexpected internal error.'),
    },
  });

  // -------------------------------------------------------------------------
  // Auth (FR-01)
  // -------------------------------------------------------------------------
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/auth/{provider}/start`,
    operationId: 'startOAuth',
    tags: ['Auth'],
    summary: 'Begin OAuth login flow (Discord or Google, PKCE)',
    request: {
      params: ProviderParamSchema,
    },
    responses: {
      302: {
        description: 'Redirects to the selected OAuth provider with state and PKCE challenge.',
      },
      422: errorResponse('Unsupported provider.'),
      429: errorResponse('Rate limited.'),
      500: errorResponse('Unexpected internal error.'),
    },
  });

  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/auth/{provider}/callback`,
    operationId: 'finishOAuth',
    tags: ['Auth'],
    summary: 'Complete OAuth login flow and establish session cookie',
    request: {
      params: ProviderParamSchema,
      query: OAuthCallbackQuerySchema,
    },
    responses: {
      302: {
        description: 'Redirects to dashboard after setting session cookie.',
      },
      401: errorResponse('Missing, invalid, or expired OAuth state/code.'),
      422: errorResponse('Validation failed.'),
      429: errorResponse('Rate limited.'),
      500: errorResponse('Unexpected internal error.'),
    },
  });

  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/auth/logout`,
    operationId: 'logout',
    tags: ['Auth'],
    summary: 'Revoke current session immediately',
    security: authRequired,
    request: {
      body: {
        required: true,
        ...jsonContent(EmptyActionBodySchema),
      },
    },
    responses: {
      200: { description: 'Session revoked.', ...jsonContent(LogoutResponseSchema) },
      401: errorResponse('Unauthenticated.'),
      422: errorResponse('Validation failed (unknown fields rejected).'),
      429: errorResponse('Rate limited.'),
      500: errorResponse('Unexpected internal error.'),
    },
  });

  // -------------------------------------------------------------------------
  // Account / Me (FR-02, FR-12)
  // -------------------------------------------------------------------------
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/me`,
    operationId: 'getMe',
    tags: ['Account'],
    summary: 'Get current user profile and settings',
    security: authRequired,
    responses: {
      200: { description: 'Current user profile.', ...jsonContent(MeResponseSchema) },
      401: errorResponse('Unauthenticated.'),
      500: errorResponse('Unexpected internal error.'),
    },
  });

  registry.registerPath({
    method: 'patch',
    path: `${API_BASE_PATH}/me`,
    operationId: 'updateMe',
    tags: ['Account'],
    summary: 'Update user locale preference',
    security: authRequired,
    request: {
      body: {
        required: true,
        ...jsonContent(UpdateMeRequestSchema),
      },
    },
    responses: {
      200: { description: 'Updated user profile.', ...jsonContent(MeResponseSchema) },
      401: errorResponse('Unauthenticated.'),
      422: errorResponse('Validation failed.'),
      429: errorResponse('Rate limited.'),
      500: errorResponse('Unexpected internal error.'),
    },
  });

  registry.registerPath({
    method: 'delete',
    path: `${API_BASE_PATH}/me`,
    operationId: 'deleteMe',
    tags: ['Account'],
    summary: 'Permanently delete account and all owned data',
    security: authRequired,
    responses: {
      200: {
        description: 'Account and owned data deleted.',
        ...jsonContent(DeleteMeResponseSchema),
      },
      401: errorResponse('Unauthenticated.'),
      429: errorResponse('Rate limited.'),
      500: errorResponse('Unexpected internal error.'),
    },
  });

  // -------------------------------------------------------------------------
  // Catalog (FR-03)
  // -------------------------------------------------------------------------
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/catalog`,
    operationId: 'listCatalog',
    tags: ['Catalog'],
    summary: 'Search active catalog items',
    request: {
      query: CatalogQuerySchema,
    },
    responses: {
      200: { description: 'Active catalog items.', ...jsonContent(CatalogListResponseSchema) },
      422: errorResponse('Invalid query parameters.'),
      429: errorResponse('Rate limited.'),
      500: errorResponse('Unexpected internal error.'),
    },
  });

  // -------------------------------------------------------------------------
  // Worlds (FR-04, FR-15)
  // -------------------------------------------------------------------------
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/worlds`,
    operationId: 'listWorlds',
    tags: ['Worlds'],
    summary: 'List worlds owned by the current user',
    security: authRequired,
    responses: {
      200: { description: 'User worlds.', ...jsonContent(WorldsListResponseSchema) },
      401: errorResponse('Unauthenticated.'),
      500: errorResponse('Unexpected internal error.'),
    },
  });

  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/worlds`,
    operationId: 'createWorld',
    tags: ['Worlds'],
    summary: 'Create a world',
    security: authRequired,
    request: {
      body: {
        required: true,
        ...jsonContent(CreateWorldRequestSchema),
      },
    },
    responses: {
      201: { description: 'World created.', ...jsonContent(WorldResponseSchema) },
      401: errorResponse('Unauthenticated.'),
      409: errorResponse('World name already exists for this user.'),
      422: errorResponse('Validation failed.'),
      429: errorResponse('World quota exceeded or rate limited.'),
      500: errorResponse('Unexpected internal error.'),
    },
  });

  registry.registerPath({
    method: 'patch',
    path: `${API_BASE_PATH}/worlds/{id}`,
    operationId: 'updateWorld',
    tags: ['Worlds'],
    summary: 'Rename a world',
    security: authRequired,
    request: {
      params: IdParamSchema,
      body: {
        required: true,
        ...jsonContent(UpdateWorldRequestSchema),
      },
    },
    responses: {
      200: { description: 'World updated.', ...jsonContent(WorldResponseSchema) },
      401: errorResponse('Unauthenticated.'),
      404: errorResponse('World not found or owned by another user.'),
      409: errorResponse('World name already exists for this user.'),
      422: errorResponse('Validation failed.'),
      429: errorResponse('Rate limited.'),
      500: errorResponse('Unexpected internal error.'),
    },
  });

  registry.registerPath({
    method: 'delete',
    path: `${API_BASE_PATH}/worlds/{id}`,
    operationId: 'deleteWorld',
    tags: ['Worlds'],
    summary: 'Delete a world and all its trackers',
    security: authRequired,
    request: {
      params: IdParamSchema,
    },
    responses: {
      200: { description: 'World deleted.', ...jsonContent(DeleteWorldResponseSchema) },
      401: errorResponse('Unauthenticated.'),
      404: errorResponse('World not found or owned by another user.'),
      422: errorResponse('Invalid world ID.'),
      429: errorResponse('Rate limited.'),
      500: errorResponse('Unexpected internal error.'),
    },
  });

  // -------------------------------------------------------------------------
  // Trackers (FR-05, FR-06, FR-07, FR-08, FR-15)
  // -------------------------------------------------------------------------
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/trackers`,
    operationId: 'listTrackers',
    tags: ['Trackers'],
    summary: 'List trackers for the dashboard',
    security: authRequired,
    request: {
      query: TrackersQuerySchema,
    },
    responses: {
      200: {
        description: 'Trackers ordered READY first, then soonest ready_at, with server_time.',
        ...jsonContent(TrackersListResponseSchema),
      },
      401: errorResponse('Unauthenticated.'),
      422: errorResponse('Invalid filter parameters.'),
      500: errorResponse('Unexpected internal error.'),
    },
  });

  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/worlds/{id}/trackers`,
    operationId: 'createTracker',
    tags: ['Trackers'],
    summary: 'Create a tracker in a world',
    security: authRequired,
    request: {
      params: IdParamSchema,
      body: {
        required: true,
        ...jsonContent(CreateTrackerRequestSchema),
      },
    },
    responses: {
      201: { description: 'Tracker created.', ...jsonContent(TrackerResponseSchema) },
      401: errorResponse('Unauthenticated.'),
      404: errorResponse('World or active catalog item not found.'),
      422: errorResponse('Validation failed (duration bounds, future planted_at, unknown field).'),
      429: errorResponse('Tracker quota exceeded or rate limited.'),
      500: errorResponse('Unexpected internal error.'),
    },
  });

  registry.registerPath({
    method: 'patch',
    path: `${API_BASE_PATH}/trackers/{id}`,
    operationId: 'updateTracker',
    tags: ['Trackers'],
    summary: 'Edit tracker label, duration, or planted_at',
    security: authRequired,
    request: {
      params: IdParamSchema,
      body: {
        required: true,
        ...jsonContent(UpdateTrackerRequestSchema),
      },
    },
    responses: {
      200: { description: 'Tracker updated.', ...jsonContent(TrackerResponseSchema) },
      401: errorResponse('Unauthenticated.'),
      404: errorResponse('Tracker not found or owned by another user.'),
      422: errorResponse('Validation failed.'),
      429: errorResponse('Rate limited.'),
      500: errorResponse('Unexpected internal error.'),
    },
  });

  registry.registerPath({
    method: 'delete',
    path: `${API_BASE_PATH}/trackers/{id}`,
    operationId: 'deleteTracker',
    tags: ['Trackers'],
    summary: 'Delete a tracker',
    security: authRequired,
    request: {
      params: IdParamSchema,
    },
    responses: {
      200: { description: 'Tracker deleted.', ...jsonContent(DeleteTrackerResponseSchema) },
      401: errorResponse('Unauthenticated.'),
      404: errorResponse('Tracker not found or owned by another user.'),
      422: errorResponse('Invalid tracker ID.'),
      429: errorResponse('Rate limited.'),
      500: errorResponse('Unexpected internal error.'),
    },
  });

  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/trackers/{id}/harvest`,
    operationId: 'harvestTracker',
    tags: ['Trackers'],
    summary: 'Harvest a READY tracker (providers restart immediately)',
    security: authRequired,
    request: {
      params: IdParamSchema,
      body: {
        required: true,
        ...jsonContent(EmptyActionBodySchema),
      },
    },
    responses: {
      200: { description: 'Tracker harvested.', ...jsonContent(TrackerResponseSchema) },
      401: errorResponse('Unauthenticated.'),
      404: errorResponse('Tracker not found or owned by another user.'),
      409: errorResponse('Tracker is not READY or already harvested.'),
      422: errorResponse('Validation failed.'),
      429: errorResponse('Rate limited.'),
      500: errorResponse('Unexpected internal error.'),
    },
  });

  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/trackers/{id}/replant`,
    operationId: 'replantTracker',
    tags: ['Trackers'],
    summary: 'Replant a harvested farm tracker',
    security: authRequired,
    request: {
      params: IdParamSchema,
      body: {
        required: true,
        ...jsonContent(EmptyActionBodySchema),
      },
    },
    responses: {
      200: { description: 'Tracker replanted.', ...jsonContent(TrackerResponseSchema) },
      401: errorResponse('Unauthenticated.'),
      404: errorResponse('Tracker not found or owned by another user.'),
      409: errorResponse('Tracker is not a harvested farmable tracker.'),
      422: errorResponse('Validation failed.'),
      429: errorResponse('Rate limited.'),
      500: errorResponse('Unexpected internal error.'),
    },
  });

  // -------------------------------------------------------------------------
  // Push notifications (FR-09)
  // -------------------------------------------------------------------------
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/push/public-key`,
    operationId: 'getPushPublicKey',
    tags: ['Push'],
    summary: 'Get VAPID public key for Web Push subscription',
    security: authRequired,
    responses: {
      200: { description: 'VAPID public key.', ...jsonContent(PushPublicKeyResponseSchema) },
      401: errorResponse('Unauthenticated.'),
      500: errorResponse('Unexpected internal error.'),
    },
  });

  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/push/subscriptions`,
    operationId: 'createPushSubscription',
    tags: ['Push'],
    summary: 'Save a Web Push subscription for the current user',
    security: authRequired,
    request: {
      body: {
        required: true,
        ...jsonContent(CreatePushSubscriptionRequestSchema),
      },
    },
    responses: {
      201: { description: 'Subscription saved.', ...jsonContent(PushSubscriptionResponseSchema) },
      401: errorResponse('Unauthenticated.'),
      422: errorResponse('Invalid subscription (non-https endpoint, unknown field, etc.).'),
      429: errorResponse('Push subscription cap exceeded or rate limited.'),
      500: errorResponse('Unexpected internal error.'),
    },
  });

  registry.registerPath({
    method: 'delete',
    path: `${API_BASE_PATH}/push/subscriptions/{id}`,
    operationId: 'deletePushSubscription',
    tags: ['Push'],
    summary: 'Remove a Web Push subscription',
    security: authRequired,
    request: {
      params: IdParamSchema,
    },
    responses: {
      200: {
        description: 'Subscription removed.',
        ...jsonContent(DeletePushSubscriptionResponseSchema),
      },
      401: errorResponse('Unauthenticated.'),
      404: errorResponse('Subscription not found or owned by another user.'),
      422: errorResponse('Invalid subscription ID.'),
      429: errorResponse('Rate limited.'),
      500: errorResponse('Unexpected internal error.'),
    },
  });

  // -------------------------------------------------------------------------
  // Admin catalog (FR-13)
  // -------------------------------------------------------------------------
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/admin/catalog`,
    operationId: 'listAdminCatalog',
    tags: ['Admin'],
    summary: 'List all catalog items including inactive ones',
    security: authRequired,
    responses: {
      200: { description: 'All catalog items.', ...jsonContent(AdminCatalogListResponseSchema) },
      401: errorResponse('Unauthenticated.'),
      403: errorResponse('Forbidden (admin only).'),
      500: errorResponse('Unexpected internal error.'),
    },
  });

  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/admin/catalog`,
    operationId: 'createAdminCatalogItem',
    tags: ['Admin'],
    summary: 'Add a catalog item',
    security: authRequired,
    request: {
      body: {
        required: true,
        ...jsonContent(CreateAdminCatalogItemRequestSchema),
      },
    },
    responses: {
      201: {
        description: 'Catalog item created.',
        ...jsonContent(AdminCatalogItemResponseSchema),
      },
      401: errorResponse('Unauthenticated.'),
      403: errorResponse('Forbidden (admin only).'),
      409: errorResponse('Catalog item with the same kind and name already exists.'),
      422: errorResponse('Validation failed.'),
      429: errorResponse('Rate limited.'),
      500: errorResponse('Unexpected internal error.'),
    },
  });

  registry.registerPath({
    method: 'patch',
    path: `${API_BASE_PATH}/admin/catalog/{id}`,
    operationId: 'updateAdminCatalogItem',
    tags: ['Admin'],
    summary: 'Edit catalog item duration, metadata, or active status',
    security: authRequired,
    request: {
      params: IdParamSchema,
      body: {
        required: true,
        ...jsonContent(UpdateAdminCatalogItemRequestSchema),
      },
    },
    responses: {
      200: {
        description: 'Catalog item updated.',
        ...jsonContent(AdminCatalogItemResponseSchema),
      },
      401: errorResponse('Unauthenticated.'),
      403: errorResponse('Forbidden (admin only).'),
      404: errorResponse('Catalog item not found.'),
      409: errorResponse('Catalog item with the same kind and name already exists.'),
      422: errorResponse('Validation failed.'),
      429: errorResponse('Rate limited.'),
      500: errorResponse('Unexpected internal error.'),
    },
  });

  const generator = new OpenApiGeneratorV31(registry.definitions);

  return generator.generateDocument({
    openapi: OPENAPI_VERSION,
    info: {
      title: 'GrowTracks API',
      version: CONTRACT_VERSION,
      description:
        'Same-origin REST API contract generated from Zod schemas in @growtracks/contract. All timestamps are integer epoch seconds UTC; IDs are ULIDs; writes reject unknown fields.',
    },
    servers: [{ url: '/', description: 'Same-origin deployment' }],
  });
}
