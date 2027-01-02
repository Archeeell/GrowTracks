# Acceptance Tests

Acceptance tests are derived from `docs/PRD.md` acceptance criteria (ACs). Each AC maps to either an automated test or a documented manual check.

**Completion status:** 40/40 ACs mapped.

## Mapping: AC → Test or Manual Check

| FR | AC | Type | Location | Notes |
|---|---|---|---|---|
| **FR-01 Authentication** |
| FR-01 | AC1 | Manual | Manual Checks → FR-01 AC1 | Requires real OAuth providers (Discord, Google) |
| FR-01 | AC2 | Test | `fr-01-authentication.test.ts` | State validation, session rejection |
| FR-01 | AC3 | Test | `fr-01-authentication.test.ts` | Session invalidation on logout |
| FR-01 | AC4 | Manual | Manual Checks → FR-01 AC4 | Requires real OAuth providers to verify separate accounts |
| **FR-02 Account** |
| FR-02 | AC1 | Manual | Manual Checks → FR-02 AC1 | Settings UI display verification |
| FR-02 | AC2 | Test | `fr-02-account.test.ts` | Account deletion cascade |
| **FR-03 Catalog** |
| FR-03 | AC1 | Test | `fr-03-catalog.test.ts` | Item picker search and filtering |
| FR-03 | AC2 | Test | `fr-03-catalog.test.ts` | Deactivated items absent from picker |
| **FR-04 Worlds** |
| FR-04 | AC1 | Test | `fr-04-worlds.test.ts` | World name normalization and validation |
| FR-04 | AC2 | Test | `fr-04-worlds.test.ts` | World name conflict handling |
| FR-04 | AC3 | Test | `fr-04-worlds.test.ts` | World deletion with trackers |
| **FR-05 Create tracker** |
| FR-05 | AC1 | Test | `fr-05-create-tracker.test.ts` | Default duration, ready_at calculation |
| FR-05 | AC2 | Test | `fr-05-create-tracker.test.ts` | Custom duration bounds validation |
| FR-05 | AC3 | Test | `fr-05-create-tracker.test.ts` | Backdated planted_at, immediate READY |
| FR-05 | AC4 | Test | `fr-05-create-tracker.test.ts` | Duplicate items with labels |
| **FR-06 Edit and delete tracker** |
| FR-06 | AC1 | Test | `fr-06-edit-delete-tracker.test.ts` | Edit recomputes ready_at, clears notified_at |
| FR-06 | AC2 | Test | `fr-06-edit-delete-tracker.test.ts` | Tracker deletion |
| **FR-07 Dashboard** |
| FR-07 | AC1 | Manual | Manual Checks → FR-07 AC1 | Dashboard UI ordering verification |
| FR-07 | AC2 | Manual | Manual Checks → FR-07 AC2 | Live countdown with clock offset |
| FR-07 | AC3 | Manual | Manual Checks → FR-07 AC3 | Filter UI and READY count display |
| FR-07 | AC4 | Manual | Manual Checks → FR-07 AC4 | Empty state UI |
| **FR-08 Harvest and replant** |
| FR-08 | AC1 | Test | `fr-08-harvest-replant.test.ts` | Harvest only when READY, conflict on retry |
| FR-08 | AC2 | Test | `fr-08-harvest-replant.test.ts` | Farm harvest and replant flow |
| FR-08 | AC3 | Test | `fr-08-harvest-replant.test.ts` | Provider auto-restart cycle |
| **FR-09 Push notifications** |
| FR-09 | AC1 | Manual | Manual Checks → FR-09 AC1 | Browser push permission UI |
| FR-09 | AC2 | Test | `fr-09-push-notifications.test.ts` | Notification cron tick, summary format |
| FR-09 | AC3 | Test | `fr-09-push-notifications.test.ts` | Once-per-cycle notification |
| FR-09 | AC4 | Test | `fr-09-push-notifications.test.ts` | Auto-delete gone subscriptions |
| FR-09 | AC5 | Manual | Manual Checks → FR-09 AC5 | Denied permission UI handling |
| **FR-10 In-app signals** |
| FR-10 | AC1 | Manual | Manual Checks → FR-10 AC1 | Header badge and document title |
| **FR-11 PWA** |
| FR-11 | AC1 | Manual | Manual Checks → FR-11 AC1 | PWA installation and offline behavior |
| FR-11 | AC2 | Manual | Manual Checks → FR-11 AC2 | iOS Safari onboarding flow |
| **FR-12 Internationalization** |
| FR-12 | AC1 | Manual | Manual Checks → FR-12 AC1 | UI strings in EN/ID |
| FR-12 | AC2 | Test | `fr-12-i18n.test.ts` | EN/ID key set parity |
| **FR-13 Admin catalog** |
| FR-13 | AC1 | Test | `fr-13-admin-catalog.test.ts` | Admin operations (list, edit, add, activate/deactivate) |
| FR-13 | AC2 | Test | `fr-13-admin-catalog.test.ts` | Non-admin forbidden |
| FR-13 | AC3 | Test | `fr-13-admin-catalog.test.ts` | Edits affect only new trackers |
| **FR-14 About, credits, privacy** |
| FR-14 | AC1 | Manual | Manual Checks → FR-14 AC1 | Public page content display |
| **FR-15 Quotas and validation** |
| FR-15 | AC1 | Test | `fr-15-quotas-validation.test.ts` | Quota enforcement (50 worlds, 300 trackers) |
| FR-15 | AC2 | Test | `fr-15-quotas-validation.test.ts` | Input validation, unknown field rejection |

## Test Files

Automated test skeletons (to be implemented in Phase 2+):

1. `fr-01-authentication.test.ts` — OAuth callback state validation, logout
2. `fr-02-account.test.ts` — Account deletion cascade
3. `fr-03-catalog.test.ts` — Item picker, deactivated items
4. `fr-04-worlds.test.ts` — World normalization, conflicts, deletion
5. `fr-05-create-tracker.test.ts` — Tracker creation with durations
6. `fr-06-edit-delete-tracker.test.ts` — Tracker edits and deletion
7. `fr-08-harvest-replant.test.ts` — Harvest state machine
8. `fr-09-push-notifications.test.ts` — Cron tick, notification logic
9. `fr-12-i18n.test.ts` — Translation key parity
10. `fr-13-admin-catalog.test.ts` — Admin endpoints
11. `fr-15-quotas-validation.test.ts` — Quota limits, validation

## Manual Checks

Manual checks require human verification with a browser, real OAuth providers, or device-specific features. Evidence: screenshots, test account credentials, procedure documentation.

### FR-01 AC1: OAuth login flow
**Given:** A signed-out visitor  
**When:** They choose Discord or Google and approve  
**Then:** They land on the dashboard signed in  
**Verification:** Test with real Discord and Google OAuth apps in `dev` environment. Verify redirect to `/dashboard` with valid session cookie.

### FR-01 AC4: Separate accounts per provider
**Given:** A person who signed in with Discord and later uses Google  
**Then:** A separate account is created (no auto-merge)  
**Verification:** Sign in with Discord, note user ID. Sign out. Sign in with Google using the same email. Verify different user ID in database.

### FR-02 AC1: Settings display
**Given:** Settings screen  
**Then:** Display name and language (EN/ID) are shown; changing language persists  
**Verification:** Open Settings, verify display name from OAuth profile. Change language to ID, reload, verify UI is in Indonesian and account record updated.

### FR-07 AC1: Dashboard ordering
**Given:** Trackers across worlds  
**Then:** READY ones listed first, then by soonest ready_at  
**Verification:** Create 5 trackers with mixed ready_at times (2 READY, 3 future). Verify dashboard shows READY first, then sorted by ready_at ascending.

### FR-07 AC2: Live countdowns
**Given:** Dashboard with active trackers  
**Then:** Countdowns update live with no network calls, flip to READY at ready_at using server-time offset  
**Verification:** Open dashboard with 1 tracker due in 10 seconds. Watch countdown tick to zero without network activity (DevTools Network tab). Verify READY appears at correct time accounting for server offset.

### FR-07 AC3: Filters and READY count
**Given:** Dashboard with mixed trackers  
**Then:** User can filter by world, kind (farm/provider), status; header shows READY count  
**Verification:** Create trackers across 3 worlds, mixed farm/provider, mixed active/READY/harvested. Apply each filter, verify results and READY count accuracy.

### FR-07 AC4: Empty state
**Given:** No trackers  
**Then:** Empty state leads to adding the first one  
**Verification:** New account, dashboard shows empty state with "Add your first tracker" CTA linking to Add Tracker flow.

### FR-09 AC1: Push permission UI
**Given:** Supported browser or installed PWA  
**When:** User enables notifications  
**Then:** Subscription is stored; disabling removes it  
**Verification:** On Chrome Android PWA, enable push in Settings. Verify browser permission prompt and subscription created. Disable, verify subscription deleted and permission revoked.

### FR-09 AC5: Denied permission handling
**Given:** User denies push permission  
**Then:** App keeps working with in-app signals; Settings explains re-enabling  
**Verification:** Deny push permission. Verify dashboard still shows READY badges and document title. Open Settings, verify instructional text about enabling push in browser settings.

### FR-10 AC1: In-app READY signals
**Given:** Trackers becoming READY  
**Then:** Header shows READY count badge; document title carries count `(3) GrowTracks`  
**Verification:** Create 3 trackers, advance time to READY. Verify header badge shows "3" and browser tab title shows "(3) GrowTracks".

### FR-11 AC1: PWA offline behavior
**Given:** Installed PWA  
**Then:** Shell loads offline with clear offline state; mutating actions disabled  
**Verification:** Install PWA, open while online, go offline (airplane mode). Verify app shell loads, shows offline banner, and Add/Edit/Delete buttons are disabled. Go online, verify buttons re-enable.

### FR-11 AC2: iOS Safari onboarding
**Given:** iOS Safari outside an installed PWA  
**Then:** Onboarding explains Add to Home Screen requirement for push  
**Verification:** Open app in Safari on iOS. Verify onboarding banner/modal explains push notifications require installing via "Add to Home Screen" with visual guide.

### FR-12 AC1: UI translations
**Given:** EN or ID language selected  
**Then:** UI available in both languages; no hard-coded strings  
**Verification:** Switch language to EN, verify all strings translated. Switch to ID, verify all strings translated. Audit code for hard-coded user-facing strings (should find none).

### FR-14 AC1: About page content
**Given:** Public About page  
**Then:** Shows fan-made disclaimer, data credits from DATA-SOURCES.md, and privacy notice  
**Verification:** Navigate to `/about` while signed out. Verify disclaimer (not affiliated with Ubisoft), data credits (Ubisoft FAQ 977, Fandom wiki), privacy notice (what data is stored), MIT license.

## Implementation Notes

- **Test framework:** Vitest for integration tests against local D1 (Wrangler)
- **Clock injection:** Use injectable `now` parameter in API handlers and cron; never `Date.now()` in testable code
- **Stubbed OAuth:** For automated auth tests (AC2, AC3), use a test OAuth callback route that bypasses real providers
- **Manual check evidence:** Store in `tests/acceptance/manual-evidence/` (screenshots, procedures, device info)
- **Phase 2-3 implementation:** Test skeletons filled during Backend (Phase 2) and Frontend (Phase 3) tasks
