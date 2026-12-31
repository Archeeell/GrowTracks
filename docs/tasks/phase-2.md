# Phase 2: Backend core

**Goal:** the API works end to end except push and admin.
**Order:** Database (adjustments) → Backend → QA → Security → Tech Lead.
**Human needs:** Discord OAuth app and Google OAuth client; values in `.dev.vars`.

| ID | Role | Task | Completion criterion |
|---|---|---|---|
| T2.1 | Backend | Hono app skeleton, error format, security headers, request validation | Error shape and headers covered by tests |
| T2.2 | Backend | OAuth login, callback, logout, sessions (S-01, S-02) | AC FR-01 passes |
| T2.3 | Backend | `GET/PATCH/DELETE /me`, account deletion | AC FR-02 passes, cascade test green |
| T2.4 | Backend | Catalog read endpoint | AC FR-03 passes |
| T2.5 | Backend | Worlds CRUD with unique names and quotas | ACs FR-04 and FR-15 pass |
| T2.6 | Backend | Trackers create, edit, delete with `ready_at` rules | ACs FR-05 and FR-06 pass |
| T2.7 | Backend | Harvest and replant, idempotent | AC FR-08 passes including repeat-request test |
| T2.8 | Architect + Security | Choose rate-limit mechanism without KV (O-006); settle session lifetime (O-009) | Decision recorded; implemented |
| T2.9 | QA | Acceptance, contract, and integration tests covering API flows for journeys 1, 2, 4 (Playwright E2E starts in Phase 3 `T3.8`) | Tests green in CI |
| T2.10 | Security | Phase review; abuse cases 1 to 7 | Results recorded; no open Critical/High |
| T2.11 | Tech Lead | Exit review and gate summary | Phase 2 exit criteria marked with evidence |
