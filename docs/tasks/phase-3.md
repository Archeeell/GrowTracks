# Phase 3: Frontend core

**Goal:** every MVP screen except admin and push, matching Figma.
**Order:** Frontend (some tasks parallel with Phase 2 on mocks) → QA → Tech Lead.
**Human needs:** compare the build with Figma on your phone.

| ID | Role | Task | Completion criterion |
|---|---|---|---|
| T3.1 | Frontend | PWA shell, routing, API client, i18n scaffold, token file | App installs; shell loads offline; strings via keys |
| T3.2 | Frontend | S-01 Login and session handling | Matches node; AC FR-01 UI parts pass |
| T3.3 | Frontend | S-02 Dashboard with live countdown and ordering | ACs FR-07 pass with fake clock |
| T3.4 | Frontend | S-03 and S-04 Add or edit tracker and item picker | ACs FR-05 and FR-06 UI parts pass |
| T3.5 | Frontend | S-05 and S-06 Worlds and world detail | AC FR-04 UI parts pass |
| T3.6 | Frontend | S-07 Settings, language switch, account deletion flow | ACs FR-02 and FR-12 pass |
| T3.7 | Frontend | S-09 About, S-11 error pages, offline state | AC FR-14 and FR-11 offline parts pass |
| T3.8 | QA | Playwright E2E journeys 1, 2, 4 on the real UI (with DevOps re-adding the CI `e2e` job); accessibility pass on S-01 to S-03 | Journeys green in CI; no open a11y Blocker |
| T3.9 | Tech Lead | Exit review and gate summary | Phase 3 exit criteria marked with evidence |
