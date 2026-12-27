# PRD: GrowTracks

Status: v1.0 (planning). Owner: Product Manager role. Settled decisions: `DECISIONS.md`. Terms: `GLOSSARY.md`.

## 1. Summary

GrowTracks is a free, public, mobile-first web app (PWA) for Growtopia players who run many farms and providers. The user registers worlds and what is growing in them; GrowTracks counts down, marks each tracker **READY**, and sends a push notification, so nobody has to enter every world to check.

## 2. Problem

Players with many farm worlds and providers must visit each world to see what is ready. That wastes time and leads to late harvests. The game exposes no API for world state, so any solution must rely on timers the player enters.

## 3. Goals and non-goals

**Goals**
- G1. One dashboard shows every tracker, what is READY, and what is next.
- G2. A push notification arrives within about two minutes of a tracker becoming READY.
- G3. Adding a tracker takes under 30 seconds using catalog defaults.
- G4. Total running cost is $0.

**Non-goals**
- Reading real world state from the game, bots, or any automation of Growtopia.
- Economy tools (profit, prices, trading).
- Native mobile apps (revisit after the MVP proves useful).

## 4. Users

- **Farmer** (primary): many farm worlds, plants in bulk, wants to harvest on time.
- **Provider owner**: collects from providers on repeating cycles.
- **Admin** (one person, the project owner): keeps catalog durations correct.

## 5. Core concepts

A **World** belongs to one user. A world has many **Trackers**. A tracker is one item (a **farmable** or a **provider**) with `planted_at`, `duration_seconds`, and server-computed `ready_at`. A farm tracker ends at harvest and can be replanted. A provider tracker starts a new cycle at harvest. The **Catalog** lists items with default durations.

## 6. Functional requirements

Acceptance criteria (AC) are the contract with QA. Each is testable as written.

### FR-01 Authentication
- AC1. Given a signed-out visitor, when they choose Discord or Google and approve, then they land on the dashboard signed in.
- AC2. Given a callback with a missing or wrong `state`, when it is processed, then login is rejected and no session exists.
- AC3. Given a signed-in user, when they log out, then the session is invalid server-side immediately.
- AC4. Given a person who signed in with Discord and later uses Google, then a separate account is created (no auto-merge).

### FR-02 Account
- AC1. Settings shows display name and language (EN/ID); changing language persists on the account.
- AC2. Given a signed-in user, when they confirm "Delete my account", then all their worlds, trackers, push subscriptions, sessions, and identities are permanently deleted and they are signed out.

### FR-03 Catalog
- AC1. Given the item picker, when the user searches by name or switches between Farmable and Provider, then matching active items appear with default durations.
- AC2. Given an item deactivated by the admin, then it is absent from the picker but existing trackers still show its name.

### FR-04 Worlds
- AC1. Given a new world name, when saved, then it is normalized (trimmed, uppercase) and validated by the rules in `DECISIONS.md` D-021.
- AC2. Given a world whose normalized name already exists for this user, when saved, then the API returns `conflict`. Another user may use the same name.
- AC3. Given a world with trackers, when the user confirms deletion, then the world and its trackers are deleted.

### FR-05 Create tracker
- AC1. Given a world and a catalog item, when the user saves with the default duration, then `duration_seconds` equals the catalog default, `planted_at` is now, and `ready_at = planted_at + duration_seconds`.
- AC2. Given a custom duration, when it is within the min/max bounds in `DECISIONS.md` D-022, then it is accepted; outside the bounds it returns `validation_failed`.
- AC3. Given a backdated `planted_at` (not in the future, 60 s tolerance), when `ready_at` is already past, then the tracker is READY immediately.
- AC4. Given the same item twice in one world, then both trackers are allowed; an optional label (max 40 chars) tells them apart.

### FR-06 Edit and delete tracker
- AC1. Given an edit of label, duration, or `planted_at`, when saved, then `ready_at` is recomputed; if it moves into the future, `notified_at` is cleared.
- AC2. Given a delete, when confirmed, then the tracker is removed.

### FR-07 Dashboard
- AC1. Given trackers across worlds, then READY ones are listed first, then by soonest `ready_at`.
- AC2. Countdowns update live with no network calls, and flip to READY at `ready_at` using the server-time offset.
- AC3. The user can filter by world, kind (farm/provider), and status; the header shows the READY count.
- AC4. Given no trackers, then an empty state leads to adding the first one.

### FR-08 Harvest and replant
- AC1. Harvest is allowed only when the tracker is READY; otherwise the API returns `conflict` (no double effect on retries).
- AC2. Given a farm tracker, when harvested, then it becomes `harvested` and offers Replant (new cycle: `planted_at` = now, same duration, `notified_at` cleared).
- AC3. Given a provider tracker, when harvested, then the next cycle starts immediately (`planted_at` = now, `notified_at` cleared).

### FR-09 Push notifications
- AC1. Given a supported browser or installed PWA, when the user enables notifications, then a subscription is stored; disabling removes it.
- AC2. Given one or more trackers becoming READY, then the user receives one push per cron tick that summarizes the count and up to three world names.
- AC3. Each tracker notifies at most once per cycle.
- AC4. Given a push service response that says the subscription is gone, then it is deleted automatically.
- AC5. Given denied permission, then the app keeps working with in-app signals and Settings explains how to enable push.

### FR-10 In-app signals
- AC1. The header shows a READY count badge; the document title carries the count, e.g. `(3) GrowTracks`.

### FR-11 PWA
- AC1. The app is installable and its shell loads offline with a clear offline state; mutating actions are disabled offline.
- AC2. Given iOS Safari outside an installed PWA, then onboarding explains Add to Home Screen as the requirement for push.

### FR-12 Internationalization
- AC1. UI is available in English (default) and Indonesian; no hard-coded user-facing strings.
- AC2. A test fails when EN and ID key sets differ.

### FR-13 Admin catalog
- AC1. Given the configured admin, then they can list, edit duration, activate or deactivate, and add items.
- AC2. Given a non-admin, then every admin endpoint returns `forbidden`.
- AC3. Edits affect only trackers created afterwards.

### FR-14 About, credits, privacy
- AC1. A public page shows the fan-made disclaimer, data credits from `DATA-SOURCES.md`, and a privacy notice.

### FR-15 Quotas and validation
- AC1. At 50 worlds or 300 trackers per user, creating more returns `quota_exceeded` with a localized message.
- AC2. Every write input is validated against the contract; unknown fields are rejected.

## 7. Non-functional requirements

| ID | Requirement |
|---|---|
| NFR-01 | Notification latency p95 ≤ 2 minutes after `ready_at`. |
| NFR-02 | Stays inside free tiers at 500 daily active users (budget in `DEVOPS.md`). |
| NFR-03 | Usable at 360 px width; touch targets ≥ 44 px. |
| NFR-04 | WCAG 2.2 AA on login, dashboard, add-tracker. READY is never conveyed by color alone. |
| NFR-05 | Dashboard Lighthouse mobile performance ≥ 90; initial JS ≤ 200 KB gzipped (Architect may refine). |
| NFR-06 | Store only provider ID, display name, and optional avatar URL. No analytics or telemetry. |
| NFR-07 | A failed tick loses no notification (outbox retries ≥ 3). Duplicates are tolerated, losses are not. |
| NFR-08 | `SECURITY.md` baseline met. |
| NFR-09 | Last two versions of Chrome, Edge, Firefox, Safari; push on iOS 16.4+ installed PWA. |

## 8. Later (not in MVP)

Discord notifications, world folders or groups, sharing with friends, statistics, import/export, native apps, repeating reminders, account linking.

## 9. Risks

| ID | Risk | Mitigation |
|---|---|---|
| R1 | Free-plan CPU (10 ms) and subrequest (50) limits throttle push fan-out | Spike 0, batching, queue fallback (`ARCHITECTURE.md`) |
| R2 | iOS push needs an installed PWA | Onboarding flow (FR-11) |
| R3 | Catalog data licensing or ToS issues | `DATA-SOURCES.md` check before seeding (O-003) |
| R4 | Free-tier terms change | Re-verify limits at each phase gate |
| R5 | User-entered timers drift from the game | Editable `planted_at` and duration |
| R6 | Context lost between Claude Code and opencode | `HANDOFF.md` discipline |

## 10. MVP is done when

Every AC above passes, Phase 7 exit criteria in `ROADMAP.md` are met, and the person approves the launch.
