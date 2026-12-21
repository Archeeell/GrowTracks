# Phase 5: Admin and catalog tools

**Goal:** the admin keeps durations correct; credits are visible.
**Order:** Backend → Frontend → QA → Security → Tech Lead.
**Human needs:** set `ADMIN_OAUTH_IDS` to your own ID.

| ID | Role | Task | Completion criterion |
|---|---|---|---|
| T5.1 | Backend | Admin guard from `ADMIN_OAUTH_IDS`; `/admin/catalog` endpoints | AC FR-13 AC2 passes for every route |
| T5.2 | Frontend | S-10 Admin catalog screen | AC FR-13 AC1 and AC3 pass |
| T5.3 | Frontend | About page renders credits from `DATA-SOURCES.md` | AC FR-14 passes |
| T5.4 | Database | Provider catalog curated and seeded with sources | Every entry has a source key |
| T5.5 | QA | Acceptance tests for admin; abuse case 5 | Tests green |
| T5.6 | Security | Admin review (S-10) | No open Critical/High |
| T5.7 | Tech Lead | Exit review and gate summary | Phase 5 exit criteria marked with evidence |
