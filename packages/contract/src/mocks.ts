import {
  AdminCatalogItemResponseSchema,
  AdminCatalogListResponseSchema,
  CatalogListResponseSchema,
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
  WorldResponseSchema,
  WorldsListResponseSchema,
  type AdminCatalogItem,
  type AdminCatalogItemResponse,
  type AdminCatalogListResponse,
  type CatalogItem,
  type CatalogListResponse,
  type DeleteMeResponse,
  type DeletePushSubscriptionResponse,
  type DeleteTrackerResponse,
  type DeleteWorldResponse,
  type ErrorCode,
  type ErrorResponse,
  type HealthResponse,
  type LogoutResponse,
  type Me,
  type MeResponse,
  type NotificationQueueMessage,
  type PushPublicKeyResponse,
  type PushSubscription,
  type PushSubscriptionResponse,
  type Tracker,
  type TrackerResponse,
  type TrackersListResponse,
  type World,
  type WorldResponse,
  type WorldsListResponse,
} from './schemas.js';

/**
 * Schema-derived deterministic mock fixtures for Frontend development and contract tests.
 * Every exported mock is parsed through its Zod schema at module load time so drift fails fast.
 */

export const MOCK_SERVER_TIME = 1_766_300_000;

export const MOCK_IDS = {
  user: '01JGMV8K9P2Q4R6S8T0V2W4X01',
  worldFarm: '01JGMV8K9P2Q4R6S8T0V2W4X11',
  worldProvider: '01JGMV8K9P2Q4R6S8T0V2W4X12',
  catalogLaserGrid: '01JGMV8K9P2Q4R6S8T0V2W4X21',
  catalogScienceStation: '01JGMV8K9P2Q4R6S8T0V2W4X22',
  catalogInactive: '01JGMV8K9P2Q4R6S8T0V2W4X23',
  trackerReady: '01JGMV8K9P2Q4R6S8T0V2W4X31',
  trackerActive: '01JGMV8K9P2Q4R6S8T0V2W4X32',
  trackerHarvested: '01JGMV8K9P2Q4R6S8T0V2W4X33',
  pushSub: '01JGMV8K9P2Q4R6S8T0V2W4X41',
  outbox: '01JGMV8K9P2Q4R6S8T0V2W4X51',
} as const;

export const mockHealthResponse: HealthResponse = HealthResponseSchema.parse({
  status: 'ok',
  server_time: MOCK_SERVER_TIME,
});

export const mockLogoutResponse: LogoutResponse = LogoutResponseSchema.parse({
  ok: true,
});

export const mockMe: Me = {
  id: MOCK_IDS.user,
  display_name: 'MockFarmer',
  avatar_url: null,
  locale: 'en',
  is_admin: false,
  created_at: MOCK_SERVER_TIME - 86_400 * 30,
};

export const mockMeResponse: MeResponse = MeResponseSchema.parse({
  user: mockMe,
});

export const mockDeleteMeResponse: DeleteMeResponse = DeleteMeResponseSchema.parse({
  deleted: true,
});

export const mockCatalogItems: CatalogItem[] = [
  {
    id: MOCK_IDS.catalogLaserGrid,
    kind: 'farmable',
    name: 'Laser Grid',
    game_item_id: 5666,
    default_duration_seconds: 14_400,
  },
  {
    id: MOCK_IDS.catalogScienceStation,
    kind: 'provider',
    name: 'Science Station',
    game_item_id: 928,
    default_duration_seconds: 43_200,
  },
];

export const mockCatalogListResponse: CatalogListResponse = CatalogListResponseSchema.parse({
  items: mockCatalogItems,
});

export const mockAdminCatalogItems: AdminCatalogItem[] = [
  ...mockCatalogItems.map((item) => ({
    ...item,
    is_active: true,
    source: 'local-itemsdat',
    created_at: MOCK_SERVER_TIME - 86_400 * 7,
    updated_at: MOCK_SERVER_TIME - 86_400 * 2,
    updated_by: MOCK_IDS.user,
  })),
  {
    id: MOCK_IDS.catalogInactive,
    kind: 'farmable',
    name: 'Legacy Sample Block',
    game_item_id: null,
    default_duration_seconds: 3_600,
    is_active: false,
    source: 'manual-curation',
    created_at: MOCK_SERVER_TIME - 86_400 * 14,
    updated_at: MOCK_SERVER_TIME - 86_400,
    updated_by: MOCK_IDS.user,
  },
];

export const mockAdminCatalogListResponse: AdminCatalogListResponse =
  AdminCatalogListResponseSchema.parse({
    items: mockAdminCatalogItems,
  });

export const mockAdminCatalogItemResponse: AdminCatalogItemResponse =
  AdminCatalogItemResponseSchema.parse({
    item: mockAdminCatalogItems[0],
  });

export const mockWorlds: World[] = [
  {
    id: MOCK_IDS.worldFarm,
    name: 'MAINLGRID',
    created_at: MOCK_SERVER_TIME - 86_400 * 10,
  },
  {
    id: MOCK_IDS.worldProvider,
    name: 'SCIENCELAB',
    created_at: MOCK_SERVER_TIME - 86_400 * 5,
  },
];

export const mockWorldsListResponse: WorldsListResponse = WorldsListResponseSchema.parse({
  worlds: mockWorlds,
});

export const mockWorldResponse: WorldResponse = WorldResponseSchema.parse({
  world: mockWorlds[0],
});

export const mockDeleteWorldResponse: DeleteWorldResponse = DeleteWorldResponseSchema.parse({
  deleted: true,
  id: MOCK_IDS.worldFarm,
});

export const mockTrackers: Tracker[] = [
  {
    id: MOCK_IDS.trackerReady,
    world_id: MOCK_IDS.worldFarm,
    catalog_item: {
      id: MOCK_IDS.catalogLaserGrid,
      name: 'Laser Grid',
      kind: 'farmable',
    },
    label: 'North row',
    planted_at: MOCK_SERVER_TIME - 15_000,
    duration_seconds: 14_400,
    ready_at: MOCK_SERVER_TIME - 600,
    status: 'active',
    harvested_at: null,
  },
  {
    id: MOCK_IDS.trackerActive,
    world_id: MOCK_IDS.worldProvider,
    catalog_item: {
      id: MOCK_IDS.catalogScienceStation,
      name: 'Science Station',
      kind: 'provider',
    },
    label: null,
    planted_at: MOCK_SERVER_TIME - 3_600,
    duration_seconds: 43_200,
    ready_at: MOCK_SERVER_TIME + 39_600,
    status: 'active',
    harvested_at: null,
  },
  {
    id: MOCK_IDS.trackerHarvested,
    world_id: MOCK_IDS.worldFarm,
    catalog_item: {
      id: MOCK_IDS.catalogLaserGrid,
      name: 'Laser Grid',
      kind: 'farmable',
    },
    label: 'South row',
    planted_at: MOCK_SERVER_TIME - 30_000,
    duration_seconds: 14_400,
    ready_at: MOCK_SERVER_TIME - 15_600,
    status: 'harvested',
    harvested_at: MOCK_SERVER_TIME - 1_200,
  },
];

export const mockTrackersListResponse: TrackersListResponse = TrackersListResponseSchema.parse({
  server_time: MOCK_SERVER_TIME,
  trackers: mockTrackers,
});

export const mockTrackerResponse: TrackerResponse = TrackerResponseSchema.parse({
  server_time: MOCK_SERVER_TIME,
  tracker: mockTrackers[0],
});

export const mockDeleteTrackerResponse: DeleteTrackerResponse = DeleteTrackerResponseSchema.parse({
  deleted: true,
  id: MOCK_IDS.trackerReady,
  server_time: MOCK_SERVER_TIME,
});

export const mockPushPublicKeyResponse: PushPublicKeyResponse = PushPublicKeyResponseSchema.parse({
  public_key:
    'BEl62iUYgUivxIkv69yViEuiBIa-Ib9-SkvMeAtA3LFgDzkrxZJjSgSnfckjBJuBkr3qBUYIHBQFLXYp5Nksh8U',
});

export const mockPushSubscription: PushSubscription = {
  id: MOCK_IDS.pushSub,
  created_at: MOCK_SERVER_TIME - 86_400,
  last_success_at: MOCK_SERVER_TIME - 300,
};

export const mockPushSubscriptionResponse: PushSubscriptionResponse =
  PushSubscriptionResponseSchema.parse({
    subscription: mockPushSubscription,
  });

export const mockDeletePushSubscriptionResponse: DeletePushSubscriptionResponse =
  DeletePushSubscriptionResponseSchema.parse({
    deleted: true,
    id: MOCK_IDS.pushSub,
  });

export const mockNotificationQueueMessage: NotificationQueueMessage =
  NotificationQueueMessageSchema.parse({
    outbox_id: MOCK_IDS.outbox,
  });

export function makeMockErrorResponse(
  code: ErrorCode,
  message: string,
  details?: Record<string, unknown>,
): ErrorResponse {
  return ErrorBodySchema.parse({
    error: details ? { code, message, details } : { code, message },
  });
}
