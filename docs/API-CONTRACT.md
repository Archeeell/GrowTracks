# API contract rules

The schemas in `packages/contract` are the definition. This file holds the rules and the endpoint plan. Owner: Architect. Decision: D-013.

## Rules

- REST over HTTPS, JSON bodies, prefix `/api/v1`. Same-origin only (no CORS).
- Authentication: session cookie. Mutating requests require JSON `Content-Type` and a matching `Origin`.
- IDs are ULID strings. Timestamps are integer epoch seconds UTC.
- Lists are bounded by quotas (≤ 300 trackers, ≤ 50 worlds), so no pagination in v1.
- Every tracker-bearing response includes `server_time`.
- Writes reject unknown fields.
- Contract changes: Architect drafts, Tech Lead approves, `CHANGELOG.md` records them under "Contract", and the generated OpenAPI is regenerated in the same PR.
- Frontend runs against mocks generated from the same Zod schemas until the real endpoint passes its contract test.

## Errors

```json
{ "error": { "code": "validation_failed", "message": "Duration is too long.", "details": { "field": "duration_seconds" } } }
```

| code | HTTP | When |
|---|---|---|
| `unauthenticated` | 401 | No or invalid session |
| `forbidden` | 403 | Authenticated but not allowed (admin routes, other users' data) |
| `not_found` | 404 | Missing, or owned by someone else |
| `validation_failed` | 422 | Schema or bounds violation |
| `conflict` | 409 | Duplicate world, harvest when not READY |
| `quota_exceeded` | 429 | World or tracker quota reached |
| `rate_limited` | 429 | Request rate limit (mechanism: O-006) |
| `internal` | 500 | Unexpected; no details leaked |

`message` is English for logs. Clients localize by `code`.

## Tracker object

```json
{
  "id": "01J…", "world_id": "01J…",
  "catalog_item": { "id": "01J…", "name": "…", "kind": "farmable" },
  "label": null,
  "planted_at": 1766300000, "duration_seconds": 14400, "ready_at": 1766314400,
  "status": "active", "harvested_at": null
}
```

## Endpoint reference (v1)

Generated source of truth: `packages/contract/openapi/openapi.json` (OpenAPI 3.1.0, 18 paths, 24 operations, base prefix `/api/v1`).

Auth column values: `public` (no session required) or `session` (`__Host-gt_session` cookie; `admin` also requires membership in `ADMIN_OAUTH_IDS` per S-10).

### Bidirectional traceability: Endpoint → FR

Every OpenAPI operation maps to its primary FR(s) and any secondary/cross-cutting FRs (`FR-15` AC2 covers strict request-body validation and unknown-field rejection on all 11 write endpoints that accept JSON bodies).

| Method and path | `operationId` | Auth | Purpose | Primary FR | Secondary FR / NFR |
|---|---|---|---|---|---|
| `GET /api/v1/health` | `getHealth` | public | Liveness check and `server_time` | NFR (no user FR) | NFR-01, NFR-07, NFR-08 |
| `GET /api/v1/auth/{provider}/start` | `startOAuth` | public | Begin OAuth PKCE flow (`discord`, `google`) | FR-01 (AC1, AC2, AC4) | NFR-06, NFR-08 (S-01) |
| `GET /api/v1/auth/{provider}/callback` | `finishOAuth` | public | Complete OAuth, verify `state`, set session cookie | FR-01 (AC1, AC2, AC4) | NFR-06, NFR-08 (S-01, S-02) |
| `POST /api/v1/auth/logout` | `logout` | session | Revoke current session immediately | FR-01 (AC3) | FR-15 (AC2), NFR-08 (S-02, S-03) |
| `GET /api/v1/me` | `getMe` | session | Current user profile, `locale`, and `is_admin` | FR-02 (AC1), FR-12 (AC1) | NFR-06 |
| `PATCH /api/v1/me` | `updateMe` | session | Update persisted `locale` (`en` \| `id`) | FR-02 (AC1), FR-12 (AC1) | FR-15 (AC2), NFR-08 (S-03, S-05) |
| `DELETE /api/v1/me` | `deleteMe` | session | Permanently delete account and all owned data | FR-02 (AC2) | NFR-08 (S-03, S-14) |
| `GET /api/v1/catalog?kind=&q=` | `listCatalog` | public | Search active catalog items with default durations | FR-03 (AC1, AC2) | FR-05 (AC1 defaults) |
| `GET /api/v1/worlds` | `listWorlds` | session | List worlds owned by the current user | FR-04 (AC1, AC2) | FR-07 (AC3 world filter) |
| `POST /api/v1/worlds` | `createWorld` | session | Create world (trimmed, uppercased, D-021) | FR-04 (AC1, AC2), FR-15 (AC1, AC2) | NFR-08 (S-03, S-05, S-06) |
| `PATCH /api/v1/worlds/{id}` | `updateWorld` | session | Rename world (normalized, D-021) | FR-04 (AC1, AC2) | FR-15 (AC2), NFR-08 (S-03, S-04, S-05) |
| `DELETE /api/v1/worlds/{id}` | `deleteWorld` | session | Delete world and cascade its trackers | FR-04 (AC3) | NFR-08 (S-03, S-04) |
| `GET /api/v1/trackers?status=&kind=&world_id=` | `listTrackers` | session | Dashboard data ordered READY first, with `server_time` | FR-07 (AC1–AC4), FR-10 (AC1) | FR-03 (AC2 embedded item name) |
| `POST /api/v1/worlds/{id}/trackers` | `createTracker` | session | Create tracker with default or custom duration (D-022) | FR-05 (AC1–AC4), FR-15 (AC1, AC2) | FR-13 (AC3 snapshot), NFR-08 (S-03–S-06) |
| `PATCH /api/v1/trackers/{id}` | `updateTracker` | session | Edit `label`, `duration_seconds`, or `planted_at` | FR-06 (AC1) | FR-15 (AC2), NFR-08 (S-03–S-05) |
| `DELETE /api/v1/trackers/{id}` | `deleteTracker` | session | Delete tracker | FR-06 (AC2) | NFR-08 (S-03, S-04) |
| `POST /api/v1/trackers/{id}/harvest` | `harvestTracker` | session | Harvest READY tracker (providers restart cycle) | FR-08 (AC1–AC3) | FR-15 (AC2), NFR-08 (S-03, S-04) |
| `POST /api/v1/trackers/{id}/replant` | `replantTracker` | session | Replant harvested farm tracker | FR-08 (AC2) | FR-15 (AC2), NFR-08 (S-03, S-04) |
| `GET /api/v1/push/public-key` | `getPushPublicKey` | session | Fetch VAPID public key for browser subscribe | FR-09 (AC1) | NFR-08 (S-11) |
| `POST /api/v1/push/subscriptions` | `createPushSubscription` | session | Store HTTPS push subscription (cap 5/user, D-025) | FR-09 (AC1) | FR-15 (AC2), NFR-08 (S-03, S-05, S-11) |
| `DELETE /api/v1/push/subscriptions/{id}` | `deletePushSubscription` | session | Remove push subscription | FR-09 (AC1) | NFR-08 (S-03, S-04, S-11) |
| `GET /api/v1/admin/catalog` | `listAdminCatalog` | session (admin) | List all catalog items including inactive | FR-13 (AC1, AC2) | NFR-08 (S-10) |
| `POST /api/v1/admin/catalog` | `createAdminCatalogItem` | session (admin) | Add new catalog item | FR-13 (AC1, AC2) | FR-15 (AC2), NFR-08 (S-03, S-05, S-10) |
| `PATCH /api/v1/admin/catalog/{id}` | `updateAdminCatalogItem` | session (admin) | Edit duration/metadata, activate or deactivate | FR-13 (AC1–AC3) | FR-15 (AC2), NFR-08 (S-03, S-05, S-10) |

> **Exception note (`GET /api/v1/health`):** Infrastructure liveness and deployment smoke-check endpoint (`NFR-01`, `NFR-07`, `NFR-08`). It intentionally serves no user-facing FR.
>
> **Internal async contract (non-HTTP):** `NotificationQueueMessage` (`{ outbox_id }`, D-025, `ARCHITECTURE.md` §4B) is registered in `packages/contract/openapi/openapi.json` as a component schema for the Cloudflare Queues producer → consumer handoff supporting **FR-09 (AC2–AC4)**, **NFR-01**, and **NFR-07**.

### Bidirectional traceability: FR → Endpoints

Every functional requirement in `docs/PRD.md` (`FR-01` through `FR-15`) maps to its backing endpoint(s). Requirements fulfilled purely by static assets, service worker, or client UI are explicitly noted rather than assigned artificial API routes.

| FR | Requirement | ACs | Backing endpoint(s) | Non-endpoint / notes |
|---|---|---|---|---|
| **FR-01** | Authentication | AC1–AC4 | `GET /api/v1/auth/{provider}/start`, `GET /api/v1/auth/{provider}/callback`, `POST /api/v1/auth/logout` | Separate accounts per provider (no auto-merge); callback validates signed `state` + PKCE cookie |
| **FR-02** | Account | AC1–AC2 | `GET /api/v1/me`, `PATCH /api/v1/me`, `DELETE /api/v1/me` | `DELETE /api/v1/me` cascades deletion of worlds, trackers, push subscriptions, sessions, and identities |
| **FR-03** | Catalog | AC1–AC2 | `GET /api/v1/catalog`, `GET /api/v1/trackers` | `GET /api/v1/catalog` filters active items by `kind` & `q`; deactivated items still appear via embedded `catalog_item` on `GET /api/v1/trackers` (AC2) |
| **FR-04** | Worlds | AC1–AC3 | `GET /api/v1/worlds`, `POST /api/v1/worlds`, `PATCH /api/v1/worlds/{id}`, `DELETE /api/v1/worlds/{id}` | Name normalized (trim, uppercase) and validated per D-021; `409 conflict` scoped per `user_id` |
| **FR-05** | Create tracker | AC1–AC4 | `POST /api/v1/worlds/{id}/trackers` (picker defaults from `GET /api/v1/catalog`) | Server computes `ready_at`; custom duration bounded by D-022; `planted_at` allows 60 s future tolerance; optional `label` max 40 chars |
| **FR-06** | Edit and delete tracker | AC1–AC2 | `PATCH /api/v1/trackers/{id}`, `DELETE /api/v1/trackers/{id}` | Editing recomputes `ready_at` and clears `notified_at` if moved into the future |
| **FR-07** | Dashboard | AC1–AC4 | `GET /api/v1/trackers` (world filter list from `GET /api/v1/worlds`) | Returns `server_time` for zero-poll live countdowns; READY sorted first; empty array triggers empty state |
| **FR-08** | Harvest and replant | AC1–AC3 | `POST /api/v1/trackers/{id}/harvest`, `POST /api/v1/trackers/{id}/replant` | `409 conflict` if not READY or invalid state; provider harvest restarts cycle immediately |
| **FR-09** | Push notifications | AC1–AC5 | `GET /api/v1/push/public-key`, `POST /api/v1/push/subscriptions`, `DELETE /api/v1/push/subscriptions/{id}` | AC2–AC4 (summary push, once per cycle, `404`/`410` auto-prune) run in Cron tick + Queue consumer (`NotificationQueueMessage`, D-025); AC5 denied state falls back to FR-10 |
| **FR-10** | In-app signals | AC1 | `GET /api/v1/trackers` | No dedicated endpoint; header READY badge and `(N) GrowTracks` document title derive client-side from `trackers` + `server_time` |
| **FR-11** | PWA | AC1–AC2 | _(no dedicated API endpoint; push opt-in uses FR-09 endpoints)_ | Client/SW-only (`apps/web`): web manifest, `/sw.js` offline app shell, disabled writes offline, iOS Add to Home Screen onboarding (S-08) |
| **FR-12** | Internationalization | AC1–AC2 | `GET /api/v1/me`, `PATCH /api/v1/me` | Persists `locale` (`en` \| `id`); UI string bundles and EN/ID key-parity test live in `apps/web` (errors localized by `code`) |
| **FR-13** | Admin catalog | AC1–AC3 | `GET /api/v1/admin/catalog`, `POST /api/v1/admin/catalog`, `PATCH /api/v1/admin/catalog/{id}` | Non-admin returns `403 forbidden`; AC3 snapshot effect applies to subsequent `POST /api/v1/worlds/{id}/trackers` |
| **FR-14** | About, credits, privacy | AC1 | _(no dedicated API endpoint)_ | Static public page `/about` (S-09) in `apps/web` rendering fan-made disclaimer, `docs/DATA-SOURCES.md` credits, and privacy notice |
| **FR-15** | Quotas and validation | AC1–AC2 | AC1: `POST /api/v1/worlds`, `POST /api/v1/worlds/{id}/trackers`; AC2: all 11 JSON write endpoints (`POST /api/v1/auth/logout`, `PATCH /api/v1/me`, `POST /api/v1/worlds`, `PATCH /api/v1/worlds/{id}`, `POST /api/v1/worlds/{id}/trackers`, `PATCH /api/v1/trackers/{id}`, `POST /api/v1/trackers/{id}/harvest`, `POST /api/v1/trackers/{id}/replant`, `POST /api/v1/push/subscriptions`, `POST /api/v1/admin/catalog`, `PATCH /api/v1/admin/catalog/{id}`) | AC1 returns `429 quota_exceeded` at 50 worlds / 300 trackers (push cap 5/user per D-025); AC2 enforces strict Zod schemas rejecting unknown fields (`422 validation_failed`); query/param schemas are also strictly validated on reads/deletes |

### Coverage summary

- **Endpoints in OpenAPI:** 24 operations across 18 paths — 23 map directly to FRs; 1 (`GET /api/v1/health`) is explicitly marked as an NFR operational liveness exception.
- **FRs in PRD:** 15 (`FR-01`–`FR-15`) — 13 map directly to `/api/v1` endpoints; 2 (`FR-11` PWA, `FR-14` About/credits/privacy) are explicitly documented as client/static-only with no dedicated API endpoint.
