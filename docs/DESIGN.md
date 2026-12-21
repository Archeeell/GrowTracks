# Design

Owner: Designer role. Visuals live in Figma (read through Figma MCP). This file holds what Figma cannot express: screen inventory, flows, states, copy rules, and the node links. Decision: D-012.

## Rules

- **Precedence.** Visual conflict: Figma wins. Behavior conflict: `PRD.md` wins.
- **Design-ready gate.** Frontend implements a screen only when its row below shows a Figma node link and status `Design-ready`. Non-visual work (routing, state, API client, i18n) may start earlier.
- **Token extraction.** Extract colors, type scale, spacing, radii, and shadows from Figma once into `apps/web/src/styles/tokens.css`. Re-extract only when the Designer notes a token change here.
- **Figma reads are narrow.** Fetch only the node for the screen at hand.
- **Mobile-first.** Baseline width 360 px. Touch targets ≥ 44 px. One-handed thumb reach for primary actions.
- **Accessibility.** WCAG 2.2 AA. READY uses an icon and text as well as color. Respect reduced motion. Full keyboard support.
- **Copy.** Every string is an i18n key. The Designer writes EN copy here and Indonesian as a second column when settled.
- **Theming.** Tokens are themable (light/dark) even if dark mode ships later (O-010).

## Figma file

Link: _TBD (the person adds it in Phase 1)_. Page structure: `Tokens`, `Components`, `Screens`, `Flows`.

## Screen inventory

| ID | Screen | Route | Purpose | Required states | Figma node | Status |
|---|---|---|---|---|---|---|
| S-01 | Login | `/login` | Discord and Google sign-in, disclaimer link | default, redirecting, error | _TBD_ | Spec |
| S-02 | Dashboard | `/` | All trackers: READY first, countdowns, filters, READY count | loading, empty, populated, all-ready, offline, error | _TBD_ | Spec |
| S-03 | Add or edit tracker | sheet on `/` | World pick or create, item picker, duration default/custom, start now or earlier, label | default, validating, quota reached, saving, error | _TBD_ | Spec |
| S-04 | Item picker | component of S-03 | Search, Farmable and Provider tabs, default duration shown | loading, results, no results | _TBD_ | Spec |
| S-05 | Worlds | `/worlds` | List worlds with tracker counts, rename, delete | loading, empty, populated, confirm delete | _TBD_ | Spec |
| S-06 | World detail | `/worlds/:id` | Trackers of one world | loading, empty, populated | _TBD_ | Spec |
| S-07 | Settings | `/settings` | Language, notifications toggle, install guide, logout, delete account | push on, push off, push denied, unsupported | _TBD_ | Spec |
| S-08 | Notification onboarding | modal | Explain push, ask permission, iOS Add to Home Screen guidance | default, iOS-not-installed, denied, success | _TBD_ | Spec |
| S-09 | About and credits | `/about` | Disclaimer, data credits, privacy notice | default | _TBD_ | Spec |
| S-10 | Admin catalog | `/admin/catalog` | Search, edit duration, activate or deactivate, add item | loading, populated, saving, forbidden | _TBD_ | Spec |
| S-11 | Error pages | any | Not found, offline, unexpected error | per type | _TBD_ | Spec |

Status values: `Spec` → `In Figma` → `Design-ready` → `Implemented` → `Verified`.

## Flows

**F-01 First run.** Login (S-01) → dashboard empty state (S-02) → add first tracker (S-03, picks or creates a world, item, default duration) → notification onboarding (S-08).

**F-02 Add tracker.** S-02 "Add" → pick or create world → pick item (S-04) → duration shows catalog default, editable → "Planted now" default, option "Planted earlier" → save → tracker appears with live countdown.

**F-03 Ready → harvest.** Push arrives ("3 trackers are ready") → tap → dashboard filtered to READY → user harvests in the game → taps Harvested → farm offers Replant; provider restarts its cycle with a visible new countdown.

**F-04 Replant.** Harvested farm row → Replant → new cycle starts, same duration.

**F-05 Delete account.** S-07 → Delete my account → explains permanence → typed confirmation → signed out → S-01.

## Countdown format

`2d 3h`, `5h 12m`, `12m 30s`, `45s`. Show two units, drop zeros. At zero show `READY`. Always include an accessible text equivalent (e.g. "ready in 5 hours 12 minutes").

## Dashboard behavior

- Order: READY first (oldest ready first), then soonest `ready_at`.
- Header badge counts READY trackers.
- Actions apply optimistically; roll back with a toast on error.
- Offline: show cached shell and an offline banner; disable writes.
