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

## Endpoint plan (draft; Architect finalizes in Phase 1)

| Method and path | Purpose | FR |
|---|---|---|
| GET `/health` | Liveness | NFR |
| GET `/auth/{provider}/start` | Begin OAuth (discord, google) | FR-01 |
| GET `/auth/{provider}/callback` | Finish OAuth | FR-01 |
| POST `/auth/logout` | End session | FR-01 |
| GET `/me` | Profile and settings | FR-02 |
| PATCH `/me` | Update locale | FR-02, FR-12 |
| DELETE `/me` | Delete account | FR-02 |
| GET `/catalog?kind=&q=` | Search active items | FR-03 |
| GET `/worlds` | List worlds | FR-04 |
| POST `/worlds` | Create world | FR-04 |
| PATCH `/worlds/{id}` | Rename world | FR-04 |
| DELETE `/worlds/{id}` | Delete world and trackers | FR-04 |
| GET `/trackers?status=&kind=&world_id=` | Dashboard data | FR-07 |
| POST `/worlds/{id}/trackers` | Create tracker | FR-05, FR-15 |
| PATCH `/trackers/{id}` | Edit label, duration, `planted_at` | FR-06 |
| DELETE `/trackers/{id}` | Delete tracker | FR-06 |
| POST `/trackers/{id}/harvest` | Harvest (provider restarts) | FR-08 |
| POST `/trackers/{id}/replant` | Replant a harvested farm | FR-08 |
| GET `/push/public-key` | VAPID public key | FR-09 |
| POST `/push/subscriptions` | Save subscription | FR-09 |
| DELETE `/push/subscriptions/{id}` | Remove subscription | FR-09 |
| GET `/admin/catalog` | List all items | FR-13 |
| POST `/admin/catalog` | Add item | FR-13 |
| PATCH `/admin/catalog/{id}` | Edit duration, activate or deactivate | FR-13 |

Phase 1 exit requires a traceability table: every FR maps to endpoints, and every endpoint maps back to an FR.
