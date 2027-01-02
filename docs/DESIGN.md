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

Link: [GrowTracks Figma Make](https://www.figma.com/make/KWIuY2I6PjKTqg5WCwD2d7/main--ui-ux-pro-max-skills-). 

**Important:** This is a Figma Make file (interactive React prototype), not a traditional Figma Design file. Make files contain actual React source code and design tokens, but do not support traditional per-screen node ID extraction via Figma MCP tools like `get_metadata` or `get_design_context`.

### Frontend extraction workflow for Make files

Since Make files are React projects, Frontend should access designs through:

1. **Visual reference:** Open the Make file URL in browser to interact with the live prototype and see all states
2. **Design tokens:** Use the extracted `apps/web/src/styles/tokens.css` (already extracted from Make's source)
3. **Component structure:** Reference the screen component file names noted in the inventory table (Login.tsx, Dashboard.tsx, etc.) as a guide for how screens are organized in the Make project
4. **Live inspection:** Use browser DevTools on the running Make prototype to inspect spacing, layout, and interactions
5. **Screenshots:** Take screenshots of each screen state from the Make prototype for static reference during implementation

The screen inventory table below references Make source files (e.g., `Login.tsx`) rather than traditional node IDs. The file key `KWIuY2I6PjKTqg5WCwD2d7` is used only for accessing the full Make project in browser.

## Decision: O-010 Dark mode in MVP

**Decision: Yes, tokens are themable from day one.**

**Rationale:**
1. Mobile users expect dark mode for OLED battery savings and night usage
2. Setting up themable tokens now costs zero extra time vs. adding later (which requires refactoring all hardcoded colors)
3. D-012 already mandates "Tokens are themable (light/dark) even if dark mode ships later"
4. Implementation: semantic color roles in `tokens.css` with CSS custom properties, theme toggle in Settings (S-07) with system preference default
5. MVP includes both light and dark themes; user can toggle in Settings

**Status:** Settled. Dark mode ships in MVP with themable tokens extracted from Figma.

## Token specifications

**Extract once to `apps/web/src/styles/tokens.css` as CSS custom properties. Re-extract only when Designer notes changes here.**

**Extraction status (2027-01-02):** Tokens extracted from Figma Make (`KWIuY2I6PjKTqg5WCwD2d7/src/index.css`) to `apps/web/src/styles/tokens.css`. All color roles (light/dark), typography, spacing, radii, shadows, and transitions implemented as CSS custom properties. Includes WCAG 2.2 AA compliant contrast ratios and reduced motion support.

### Color roles (semantic, themable)

**Light theme:**
- `--color-background`: Page background (white or near-white)
- `--color-surface`: Card/sheet background (white or slightly elevated)
- `--color-surface-variant`: Secondary surface (light gray)
- `--color-primary`: Brand accent for CTAs and focus states (blue or teal)
- `--color-primary-hover`: Hover state for primary
- `--color-on-primary`: Text on primary (white)
- `--color-secondary`: Secondary actions (muted blue/gray)
- `--color-text-primary`: Body text (near-black, 87% opacity)
- `--color-text-secondary`: Supporting text (medium gray, 60% opacity)
- `--color-text-tertiary`: Hint text (medium gray, 60% opacity minimum for WCAG AA; was 38% = 2.68:1 ratio, now 60% ≥ 4.5:1)
- `--color-ready`: READY indicator (#166534; contrast ratio 7.13:1 on white background; meets WCAG 2.2 AA 4.5:1 normal text)
- `--color-ready-bg`: READY background (#dcfce7; #166534 on #dcfce7 = 6.49:1 contrast ratio)
- `--color-warning`: Warning states (amber)
- `--color-error`: Error text and destructive actions (#991b1b; contrast ratio 8.31:1 on white background; meets WCAG 2.2 AA 4.5:1 normal text)
- `--color-error-bg`: Error banner background (light red)
- `--color-border`: Default borders (light gray, 12% opacity)
- `--color-border-focus`: Focused input borders (primary)
- `--color-divider`: Divider lines (lighter gray, 6% opacity)
- `--color-overlay`: Modal overlay (black, 50% opacity)

**Dark theme:**
- `--color-background`: Page background (near-black, e.g., #0a0a0a)
- `--color-surface`: Card/sheet background (dark gray, e.g., #1a1a1a)
- `--color-surface-variant`: Secondary surface (medium dark gray)
- `--color-primary`: Brand accent (brighter blue/teal for contrast)
- `--color-primary-hover`: Hover state
- `--color-on-primary`: Text on primary (black or very dark gray)
- `--color-secondary`: Secondary actions (muted blue/gray)
- `--color-text-primary`: Body text (near-white, 87% opacity)
- `--color-text-secondary`: Supporting text (medium gray, 60% opacity)
- `--color-text-tertiary`: Hint text (medium gray, 60% opacity minimum for WCAG AA; was 38% = 2.68:1 ratio, now 60% ≥ 4.5:1)
- `--color-ready`: READY indicator (#4ade80; contrast ratio 11.36:1 on #0a0a0a background; meets WCAG 2.2 AA 4.5:1 normal text)
- `--color-ready-bg`: READY background (dark green, low opacity, e.g., #16a34a at 20% opacity on #1a1a1a)
- `--color-warning`: Warning states (amber, adjusted for contrast)
- `--color-error`: Error text (#f87171; contrast ratio 7.16:1 on #0a0a0a background; meets WCAG 2.2 AA 4.5:1 normal text)
- `--color-error-bg`: Error banner background (dark red, low opacity)
- `--color-border`: Default borders (light gray, 12% opacity on dark)
- `--color-border-focus`: Focused input borders (primary)
- `--color-divider`: Divider lines (lighter gray, 6% opacity)
- `--color-overlay`: Modal overlay (black, 70% opacity)

**Contrast requirement:** All text/background pairs must meet WCAG 2.2 AA (4.5:1 for normal text, 3:1 for large text ≥18pt or bold ≥14pt).

### Type scale

- `--font-family-base`: System font stack (e.g., `-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif`)
- `--font-size-xs`: 12px / 0.75rem (hints, labels)
- `--font-size-sm`: 14px / 0.875rem (secondary text, captions)
- `--font-size-base`: 16px / 1rem (body text, buttons)
- `--font-size-lg`: 18px / 1.125rem (subheadings)
- `--font-size-xl`: 20px / 1.25rem (headings)
- `--font-size-2xl`: 24px / 1.5rem (screen headings)
- `--font-weight-normal`: 400
- `--font-weight-medium`: 500
- `--font-weight-semibold`: 600
- `--font-weight-bold`: 700
- `--line-height-tight`: 1.25 (headings)
- `--line-height-normal`: 1.5 (body text)
- `--line-height-relaxed`: 1.75 (long-form text)

### Spacing scale (8px base)

- `--spacing-xs`: 4px / 0.25rem
- `--spacing-sm`: 8px / 0.5rem
- `--spacing-md`: 16px / 1rem
- `--spacing-lg`: 24px / 1.5rem
- `--spacing-xl`: 32px / 2rem
- `--spacing-2xl`: 48px / 3rem
- `--spacing-3xl`: 64px / 4rem

### Radii

- `--radius-sm`: 4px (inputs, small buttons)
- `--radius-md`: 8px (cards, buttons)
- `--radius-lg`: 12px (sheets, modals)
- `--radius-xl`: 16px (prominent cards)
- `--radius-full`: 9999px (pills, badges)

### Shadows

- `--shadow-sm`: Subtle elevation for inputs (e.g., `0 1px 2px rgba(0,0,0,0.05)`)
- `--shadow-md`: Card elevation (e.g., `0 4px 6px rgba(0,0,0,0.1)`)
- `--shadow-lg`: Sheet/modal elevation (e.g., `0 10px 15px rgba(0,0,0,0.15)`)
- `--shadow-xl`: Floating action button (e.g., `0 20px 25px rgba(0,0,0,0.2)`)

### Transitions

- `--transition-fast`: 150ms ease (hover, focus states)
- `--transition-normal`: 250ms ease (sheets, modals)
- `--transition-slow`: 350ms ease (page transitions)
- `--transition-spring`: cubic-bezier(0.34, 1.56, 0.64, 1) for bounce effects (optional)

**Reduced motion:** Respect `@media (prefers-reduced-motion: reduce)` by setting all transition durations to 0ms or removing animations.

### Touch targets

- Minimum touch target: 44px × 44px (NFR-03, WCAG 2.2 AA)
- Recommended spacing between adjacent touch targets: 8px (`--spacing-sm`)

### Breakpoints

- Mobile-first baseline: 360px
- Small tablet: 640px
- Tablet: 768px
- Desktop: 1024px (optional, low priority for MVP)

## Screen inventory

| ID | Screen | Route | Purpose | Required states | Figma reference | Status |
|---|---|---|---|---|---|---|
| S-01 | Login | `/login` | Discord and Google sign-in, disclaimer link | default, redirecting, error | Make: `Login.tsx` | Design-ready |
| S-02 | Dashboard | `/` | All trackers: READY first, countdowns, filters, READY count | loading, empty, populated, all-ready, offline, error | Make: `Dashboard.tsx` | Design-ready |
| S-03 | Add or edit tracker | sheet on `/` | World pick or create, item picker, duration default/custom, start now or earlier, label | default, validating, quota reached, saving, error | Make: `TrackerSheet.tsx` | Design-ready |
| S-04 | Item picker | component of S-03 | Search, Farmable and Provider tabs, default duration shown | loading, results, no results | _TBD_ | Spec |
| S-05 | Worlds | `/worlds` | List worlds with tracker counts, rename, delete | loading, empty, populated, confirm delete | _TBD_ | Spec |
| S-06 | World detail | `/worlds/:id` | Trackers of one world | loading, empty, populated | _TBD_ | Spec |
| S-07 | Settings | `/settings` | Language, notifications toggle, install guide, logout, delete account | push on, push off, push denied, unsupported | _TBD_ | Spec |
| S-08 | Notification onboarding | modal | Explain push, ask permission, iOS Add to Home Screen guidance | default, iOS-not-installed, denied, success | _TBD_ | Spec |
| S-09 | About and credits | `/about` | Disclaimer, data credits, privacy notice | default | _TBD_ | Spec |
| S-10 | Admin catalog | `/admin/catalog` | Search, edit duration, activate or deactivate, add item | loading, populated, saving, forbidden | _TBD_ | Spec |
| S-11 | Error pages | any | Not found, offline, unexpected error | per type | _TBD_ | Spec |

Status values: `Spec` → `In Figma` → `Design-ready` → `Implemented` → `Verified`.

**Figma reference format:** "Make: ComponentName.tsx" indicates the screen exists as a React component in the Figma Make project. Frontend implements from the live prototype URL, extracted tokens, and this specification.

**All screens have complete state and copy specifications below in "Detailed screen specifications" section.**

## Accessibility guidelines

### WCAG 2.2 AA compliance (NFR-04)

**Color and contrast:**
- All text/background pairs meet 4.5:1 for normal text, 3:1 for large text (≥18pt or bold ≥14pt)
- READY status uses icon + text + green color (never color alone)
- Error states use icon + text + red color
- Link text distinguishable by underline or additional visual indicator beyond color
- Both light and dark themes meet contrast requirements

**Keyboard navigation:**
- All interactive elements reachable via Tab/Shift+Tab
- Logical focus order matching visual layout
- Visible focus indicators with 3:1 contrast against background (--color-border-focus)
- Skip links for main content on pages with navigation
- Modal/sheet focus traps: focus moves to first focusable element on open, returns to trigger on close
- Escape key closes modals and sheets
- Enter/Space activate buttons and toggles
- Arrow keys navigate option lists and tabs

**Screen reader support:**
- Semantic HTML: `<button>`, `<nav>`, `<main>`, `<article>`, `<form>`, proper heading hierarchy
- ARIA landmarks: `role="banner"`, `role="main"`, `role="navigation"`, `role="complementary"`
- ARIA live regions: `role="alert"` for errors, `role="status"` for success messages, `aria-live="polite"` for countdowns
- Buttons with descriptive labels: "Delete world [name]" not just "Delete"
- Form inputs with associated `<label>` or `aria-label`
- Required fields marked with `aria-required="true"`
- Validation errors linked with `aria-describedby` and `aria-invalid="true"`
- Loading states announced with `aria-busy="true"` or `aria-live` region
- Icon buttons with `aria-label` (e.g., close button: `aria-label="Close"`)
- Expandable sections with `aria-expanded="true|false"`
- Toggle switches with `role="switch"` and `aria-checked="true|false"`
- Tab groups with `role="tablist"`, `role="tab"`, `role="tabpanel"`, `aria-selected`

**Touch targets (NFR-03):**
- Minimum 44px × 44px for all tappable elements
- 8px spacing between adjacent touch targets
- Primary actions in thumb-reach zone (bottom third of screen)

**Motion and animation:**
- Respect `@media (prefers-reduced-motion: reduce)`: disable transitions or reduce to 0ms
- Countdown ticking does not auto-scroll or move focus
- No auto-playing videos or carousels
- Sheet/modal animations are brief (≤350ms)

**Forms:**
- Label placement: above or to the left of inputs
- Placeholder text not used as sole label
- Error messages appear below the field, linked with `aria-describedby`
- Inline validation on blur, not on every keystroke (reduces noise)
- Submit button disabled during save, with loading spinner and `aria-busy="true"`

**Images and icons:**
- Decorative icons with `aria-hidden="true"` or empty `alt=""`
- Meaningful icons with `aria-label` or adjacent visible text
- READY checkmark icon paired with "READY" text
- Loading spinners with `aria-label="Loading"` or within live region

**Language:**
- `<html lang="en">` or `<html lang="id">` based on user preference
- Copy is concise, plain language (8th grade reading level target)
- Avoid jargon; use "tracker" consistently, define "READY" on first use

**Testing checklist (Phase 3):**
- [ ] Keyboard-only navigation through all flows
- [ ] Screen reader testing (NVDA on Windows, VoiceOver on iOS/macOS)
- [ ] Color contrast validation with axe DevTools or Lighthouse
- [ ] Touch target size validation on 360px mobile
- [ ] Reduced motion testing with browser/OS setting enabled
- [ ] Focus indicator visibility in both themes

## Flows

**F-01 First run.** Login (S-01) → dashboard empty state (S-02) → add first tracker (S-03, picks or creates a world, item, default duration) → notification onboarding (S-08).

**F-02 Add tracker.** S-02 "Add" → pick or create world → pick item (S-04) → duration shows catalog default, editable → "Planted now" default, option "Planted earlier" → save → tracker appears with live countdown.

**F-03 Ready → harvest.** Push arrives ("3 trackers are ready") → tap → dashboard filtered to READY → user harvests in the game → taps Harvested → farm offers Replant; provider restarts its cycle with a visible new countdown.

**F-04 Replant.** Harvested farm row → Replant → new cycle starts, same duration.

**F-05 Delete account.** S-07 → Delete my account → explains permanence → typed confirmation → signed out → S-01.

## Detailed screen specifications

### S-01: Login (`/login`)

**Purpose:** OAuth sign-in entry point with provider choice and disclaimer access.

**States and copy:**
- **default:** Heading "Welcome to GrowTracks" | Subheading "Track your Growtopia farms and providers" | Button "Sign in with Discord" | Button "Sign in with Google" | Link "About this app" (→ S-09)
- **redirecting:** Same layout with loading spinner overlay | Text "Redirecting to [provider]..."
- **error:** Same layout with error banner | Text "Sign in failed. Please try again." | Dismiss button

**Interaction:** Tapping a provider button calls `GET /api/v1/auth/{provider}/start`, redirects to OAuth consent, returns to `GET /api/v1/auth/{provider}/callback`, then lands on S-02 with session cookie set (FR-01 AC1). Error state shown if callback `state` validation fails (FR-01 AC2).

**Accessibility:** Focus order: Discord → Google → About link. Error banner with `role="alert"`.

---

### S-02: Dashboard (`/`)

**Purpose:** Primary view showing all trackers ordered READY first, with live countdowns, filters, and READY count badge. Primary hub with navigation to Worlds, Settings, and About.

**Navigation pattern:** Bottom navigation bar (mobile-first, thumb-reach optimized) with 3 tabs:
- **Dashboard** (icon: grid/home, current screen)
- **Worlds** (icon: globe/folder, navigates to S-05)
- **Settings** (icon: gear/cog, navigates to S-07)

Additional navigation: "About" link in Settings (S-07), accessible via bottom nav → Settings → About link.

**Rationale:** Bottom nav chosen over header menu because (1) S-02 is the most frequent screen and hub, (2) mobile-first design prioritizes thumb reach (bottom third of screen), (3) persistent visibility of primary navigation supports quick world/settings access. Three-item bottom nav avoids overcrowding on 360px baseline while providing direct access to most-used screens.

**States and copy:**
- **loading:** Bottom nav bar | Header with app name | Skeleton cards (3 rows)
- **empty:** Bottom nav bar (Dashboard tab active) | Header "GrowTracks" | READY badge (0) | Empty state illustration | Heading "No trackers yet" | Text "Add your first farm or provider to get started" | Button "Add Tracker" (opens S-03)
- **populated:** Bottom nav bar (Dashboard tab active) | Header "GrowTracks" | READY badge `(N)` where N > 0 (hidden if 0) | Filter row: dropdown "All Worlds" | toggle group "All / Farms / Providers" | toggle group "All / Active / READY / Harvested" (status filter) | Tracker cards (see card spec below) | Floating action button "+" (opens S-03)
- **filtered results empty:** Bottom nav bar | Header | Filters applied | Empty state illustration | Heading "No trackers match your filters" | Text "Try adjusting your filters or add a new tracker" | Button "Clear Filters" (resets to All/All/All)
- **all-ready:** Same as populated; all visible trackers show READY state with green indicator
- **offline:** Same as populated with banner at top | Icon + text "You're offline. Some features are unavailable." | Write actions disabled (Add, Harvest, Replant, Edit, Delete)
- **error:** Bottom nav bar | Header with retry button | Error message "Failed to load trackers" | Button "Try again"

**Tracker card (active):**
- Icon (seed for farmable, gear for provider) + Item name | World name in secondary text
- Countdown or "READY" with checkmark icon (green, 500 weight)
- Label (if present, tertiary text, truncated 40 chars max)
- Actions: "Harvest" button (enabled only when READY, FR-08 AC1) | "Edit" icon button | "Delete" icon button

**Tracker card (harvested farm):**
- Same layout | Status text "Harvested" (muted) | No countdown
- Action: "Replant" button (FR-08 AC2)

**Interaction:** 
- Tap "Harvest" on READY tracker → `POST /api/v1/trackers/{id}/harvest` → farm becomes harvested, provider restarts cycle (FR-08 AC3)
- Tap "Replant" → `POST /api/v1/trackers/{id}/replant` → new cycle starts (planted_at = now, same duration)
- Tap "Edit" → opens S-03 in edit mode
- Tap "Delete" → inline confirm "Delete this tracker?" with "Cancel" | "Delete" buttons
- Filters apply client-side from `GET /api/v1/trackers?world_id=&kind=&status=` cached response: world filter (All or specific world ID), kind filter (All / Farms / Providers), status filter (All / Active / READY / Harvested) per FR-07 AC3
- Filter interaction: changing any filter updates visible trackers immediately; "filtered results empty" state shows if no trackers match the active filter combination
- Bottom nav tap: Dashboard tab already active (no navigation), Worlds tab navigates to S-05, Settings tab navigates to S-07
- Countdowns tick down every second using `server_time` offset; flip to READY at exact `ready_at` (FR-07 AC2)
- Optimistic updates: actions apply immediately, roll back with toast on API error (FR-07 AC3)

**Accessibility:** Bottom nav with `role="navigation"` and `aria-label="Main navigation"`. Active tab has `aria-current="page"`. Header badge announced as "N trackers ready". Each countdown includes `aria-label="ready in 5 hours 12 minutes"` or `aria-label="ready now"`. READY state uses icon + text + color (NFR-04). Bottom nav items have 44px × 44px touch targets.

---

### S-03: Add or edit tracker (bottom sheet on `/`)

**Purpose:** Create or edit a tracker with world selection, item picker, duration, start time, and optional label.

**States and copy:**
- **default (add):** Sheet heading "Add Tracker" | Close button (X) | World section: label "World" | dropdown or "Create new world" link | Item section: label "Item" | button "Choose item" (opens S-04) | Duration section: label "Duration" | read-only field showing catalog default (e.g. "12 hours") | link "Custom duration" (expands to editable field with validation) | Planted section: label "Planted" | radio "Now" (default) | radio "Earlier" (expands to date/time picker, max 60s future tolerance) | Label section: label "Label (optional)" | text input (40 char max, placeholder "e.g., FARMWORLD1") | Button "Save"
- **default (edit):** Sheet heading "Edit Tracker" | Same fields pre-filled | World and item are read-only | Duration, planted, and label are editable
- **validating:** Same layout | duration field shows validation error "Duration must be between 31 seconds and 365 days" (D-022) or planted field shows "Cannot be in the future"
- **quota reached:** Same layout with error banner | Text "You've reached the limit of 50 worlds" or "You've reached the limit of 300 trackers" (FR-15 AC1) | Save button disabled
- **saving:** Same layout | Save button shows spinner, disabled
- **error:** Same layout with error banner | Text "Failed to save tracker. Please try again." | Dismiss button | Save button enabled

**Create world inline flow:**
- Tap "Create new world" → inline expansion | text input with label "World name (1-24 characters, A-Z and 0-9)" | "Cancel" | "Create" buttons
- Input normalizes (trim, uppercase) on blur (D-021, FR-04 AC1)
- On save: `POST /api/v1/worlds` → adds to world dropdown, selects it
- Conflict (name exists for user): error "A world with this name already exists" (FR-04 AC2)

**Custom duration flow:**
- Tap "Custom duration" → field becomes editable | format hint "e.g., 6h 30m or 390 minutes"
- **Supported formats (English only, regardless of UI language):**
  - **Compound:** "6h 30m", "1d 2h", "2h 15m 30s", "1 day 2 hours 30 minutes"
  - **Single unit with abbreviations:** "390m", "23400s", "12h", "2d"
  - **Single unit with full words:** "6 hours", "390 minutes", "23400 seconds", "2 days"
  - **Mixed abbreviations and words:** "1 day 2h", "6h 30 minutes"
  - **Units:** seconds (s, sec, second, seconds), minutes (m, min, minute, minutes), hours (h, hr, hour, hours), days (d, day, days)
  - **Case-insensitive:** "6H 30M", "2 DAYS", "12h" all accepted
  - **Flexible spacing:** "6h30m", "6h 30m", "6 h 30 m" all accepted
- **Indonesian language note:** Only English format keywords are accepted ("6h 30m", "2 days"). Indonesian UI strings translate labels and errors, but the parser only recognizes English duration units. Future enhancement: accept "6 jam 30 menit" syntax in Phase 2+.
- **Validation on blur:** Parse to seconds → check 31 ≤ seconds ≤ 31,536,000 (D-022)
- **Valid examples:** "6h 30m" (23,400s), "390 minutes" (23,400s), "1 day 2 hours" (93,600s), "45s" (45s), "12h" (43,200s)
- **Invalid input examples with errors:**
  - Empty or whitespace-only → "Duration is required"
  - "abc" or "hello" → "Invalid duration format. Use formats like: 6h 30m, 390 minutes, or 2 days"
  - "30s" (< 31s) → "Duration must be at least 31 seconds"
  - "400 days" (> 365d) → "Duration must be no more than 365 days"
  - "6 jam" (Indonesian) → "Invalid duration format. Use formats like: 6h 30m, 390 minutes, or 2 days"
  - "-5h" (negative) → "Invalid duration format. Use formats like: 6h 30m, 390 minutes, or 2 days"

**Interaction:**
- Item picker (S-04) returns selected item → shows name + default duration
- Save (add): `POST /api/v1/worlds/{id}/trackers` with `catalog_item_id`, `duration_seconds`, `planted_at`, optional `label` (FR-05)
- Save (edit): `PATCH /api/v1/trackers/{id}` with changed fields (FR-06 AC1)
- Sheet dismisses on save success, dashboard updates optimistically
- If `ready_at` already past on save, tracker is READY immediately (FR-05 AC3)

**Accessibility:** Focus trap in sheet. Close button first in tab order. Required fields marked with `aria-required="true"`. Validation errors with `aria-describedby` linking to error text.

---

### S-04: Item picker (component within S-03 sheet)

**Purpose:** Search and select catalog items (farmables or providers) with default durations visible.

**States and copy:**
- **loading:** Tabs "Farmables" | "Providers" (selected based on caller) | Search field placeholder "Search items..." | Spinner with text "Loading catalog..."
- **results:** Same tabs | Search field | List of items: name + secondary text "Default: 12 hours" | Tap selects and returns to S-03
- **no results:** Same tabs | Search field | Empty state "No items match your search" | Text "Try a different search term"

**Interaction:**
- Calls `GET /api/v1/catalog?kind=[farmable|provider]&q=[search]` on mount and search input (debounced 300ms)
- Items are active only (FR-03 AC1); deactivated items absent
- Tap item → returns `{ id, name, kind, default_duration_seconds }` to S-03

**Accessibility:** Search field with `aria-label="Search catalog items"`. List items keyboard-navigable with Enter to select.

---

### S-05: Worlds (`/worlds`)

**Purpose:** List user's worlds with tracker counts; rename or delete worlds.

**States and copy:**
- **loading:** Header "Worlds" | Back button | Skeleton list (3 rows)
- **empty:** Header "Worlds" | Back button | Empty state "No worlds yet" | Text "Worlds are created when you add trackers" | Button "Go to Dashboard"
- **populated:** Header "Worlds" | Back button | List of world cards: world name | secondary text "N trackers" | "Rename" icon button | "Delete" icon button
- **confirm delete:** Modal overlay | Heading "Delete [World Name]?" | Text "This will delete the world and all N trackers in it. This cannot be undone." | Buttons "Cancel" | "Delete" (destructive style)

**Interaction:**
- List from `GET /api/v1/worlds` (FR-04)
- Tap world name → navigate to S-06 with `world_id`
- Tap "Rename" → inline edit: text input with current name | "Cancel" | "Save" buttons → `PATCH /api/v1/worlds/{id}` with normalized name (D-021)
- Tap "Delete" → show confirm delete modal → `DELETE /api/v1/worlds/{id}` on confirm (FR-04 AC3)
- Conflict on rename: "A world with this name already exists"

**Accessibility:** Modal with focus trap and `role="alertdialog"`. Delete button with `aria-label="Delete world [name]"`.

---

### S-06: World detail (`/worlds/:id`)

**Purpose:** Show all trackers for a single world.

**States and copy:**
- **loading:** Header with world name | Back button | Skeleton tracker cards
- **empty:** Header with world name | Back button | Empty state "No trackers in this world" | Button "Add Tracker"
- **populated:** Header with world name | Back button | Tracker cards (same as S-02 populated) | Floating "+" button

**Interaction:**
- Calls `GET /api/v1/trackers?world_id={id}` (FR-07 filter)
- Trackers ordered READY first, then by `ready_at` (same as S-02)
- All tracker actions (Harvest, Replant, Edit, Delete) work same as S-02

**Accessibility:** Same as S-02 tracker accessibility.

---

### S-07: Settings (`/settings`)

**Purpose:** Display name, language preference, theme toggle, push notification toggle, PWA install guide, logout, account deletion.

**States and copy:**
- **push on:** Header "Settings" | Back button | Section "Account": display name (read-only, from OAuth profile per FR-02 AC1) | Section "Appearance": toggle "Dark mode" with system preference default (`prefers-color-scheme`) per D-027 | Section "Language": dropdown with "English" | "Indonesian" options (persisted via `PATCH /api/v1/me` per FR-02 AC1) | Section "Notifications": toggle ON with label "Push notifications enabled" | Section "Install": text "Add GrowTracks to your home screen for the best experience" with platform-specific instructions | Section "About": link "About GrowTracks" (navigates to S-09) | Button "Log Out" | Button "Delete My Account" (destructive style, bottom)
- **push off:** Same; Notifications toggle OFF with label "Push notifications disabled" | Tap toggle → triggers S-08 onboarding flow
- **push denied:** Same; Notifications toggle OFF and disabled | Help text "Notifications are blocked. Enable them in your browser settings."
- **unsupported:** Same; Notifications toggle absent | Help text "Push notifications are not supported on this browser. Install the app for notifications." (shows iOS Add to Home Screen guidance if iOS Safari)

**Interaction:**
- Display name shown from session (read-only, sourced from OAuth provider per FR-02 AC1)
- Theme toggle: switches between light and dark mode; persists to localStorage; applies immediately by toggling CSS custom properties; defaults to system preference (`prefers-color-scheme: dark`) on first visit per D-027
- Language change: `PATCH /api/v1/me` with `locale: "en" | "id"` → reloads UI strings (FR-02 AC1, FR-12)
- Push toggle ON → OFF: `DELETE /api/v1/push/subscriptions/{id}` using stored subscription ID → clears local subscription
- Push toggle OFF → ON: triggers S-08 modal (FR-09 AC1)
- "Log Out": confirmation "Are you sure?" → `POST /api/v1/auth/logout` → redirect to S-01 (FR-01 AC3)
- "Delete My Account": navigate to inline confirmation view (see below)

**Delete account flow (inline expansion):**
- Heading "Delete My Account" | Warning text "This will permanently delete your account, all worlds, trackers, and settings. This cannot be undone." | Label "Type DELETE to confirm" | text input | Buttons "Cancel" | "Delete My Account"
- Input must exactly match "DELETE" (case-sensitive) to enable delete button
- On confirm: `DELETE /api/v1/me` → all data deleted (FR-02 AC2) → signed out → redirect to S-01

**Accessibility:** Toggle with `role="switch"` and `aria-checked`. Delete account input with `aria-describedby` linking to warning text.

---

### S-08: Notification onboarding (modal)

**Purpose:** Explain push notifications, request permission, guide iOS users through Add to Home Screen.

**States and copy:**
- **default (non-iOS):** Modal heading "Stay notified" | Text "We'll notify you when your trackers are ready, usually within 2 minutes." | Buttons "Not now" | "Enable Notifications"
- **iOS-not-installed (iOS Safari, not installed PWA):** Modal heading "Install GrowTracks first" | Text "To receive notifications on iOS, add GrowTracks to your home screen:" | Numbered steps: "1. Tap the Share button in Safari" | "2. Scroll and tap 'Add to Home Screen'" | "3. Open GrowTracks from your home screen" | "4. Enable notifications in Settings" | Button "Got it"
- **denied:** Modal heading "Notifications blocked" | Text "You've blocked notifications. To enable them:" | Platform-specific instructions | Button "Close"
- **success:** Modal heading "You're all set!" | Checkmark icon | Text "You'll receive notifications when your trackers are ready." | Button "Done"

**Interaction:**
- Tap "Enable Notifications" (non-iOS) → calls `Notification.requestPermission()` → if granted: calls `GET /api/v1/push/public-key`, subscribes via PushManager, `POST /api/v1/push/subscriptions` with endpoint + keys → shows success state (FR-09 AC1)
- If permission denied → shows denied state (FR-09 AC5)
- iOS detection: check `userAgent` and `standalone` mode; if iOS Safari not installed, show iOS-not-installed state (FR-11 AC2)

**Accessibility:** Modal with focus trap and `role="dialog"`. Success state with `role="status"` for screen reader announcement.

---

### S-09: About and credits (`/about`)

**Purpose:** Public page with fan-made disclaimer, data source credits, and privacy notice.

**State:**
- **default:** Header "About GrowTracks" | Section "Disclaimer": fan-made disclaimer text from `docs/DATA-SOURCES.md` (FR-14 AC1) | Section "Data Sources": credits text with Ubisoft acknowledgment and Fandom wiki attribution | Section "Privacy": privacy notice (minimal data collection per NFR-06) | Section "License": "GrowTracks is open source under the MIT license" with GitHub link | Button "Back" or "Sign In" if public visitor

**Copy (EN):**
- **Disclaimer heading:** "Fan-Made Project"
- **Disclaimer text:** "GrowTracks is a fan-made companion app and is not affiliated with, endorsed by, or associated with Ubisoft or Growtopia. This is a non-commercial project created to help players track their farms and providers. GrowTracks does not access, modify, or automate Growtopia in any way. All timers are entered manually by you."
- **Trademark notice:** "Growtopia is a registered trademark of Ubisoft. All game data, assets, and intellectual property are owned by Ubisoft."
- **Data Sources heading:** "Credits"
- **Data sources text:** "Item data (names, grow times) is derived from local items.dat files, used under the terms of Ubisoft's FAQ 977 for non-commercial companion apps. Factual information (world name rules, duration formulas) is sourced from the Growtopia Fandom Wiki under CC-BY-SA."
- **Privacy heading:** "Your Privacy"
- **Privacy text:** "GrowTracks stores your profile data (provider ID, display name, and optional avatar URL from Discord or Google), your worlds, your trackers, and push notification subscriptions. We do not collect email addresses, analytics, or telemetry. You can delete your account and all data at any time from Settings."
- **License heading:** "Open Source"
- **License text:** "GrowTracks is released under the MIT License. View the source code on GitHub: [github.com/Archeeell/GrowTracks]"

**Interaction:** No API calls. Static content rendered from docs. Public route (no auth required).

**Accessibility:** Semantic HTML with proper heading hierarchy (`<h1>`, `<h2>`).

---

### S-10: Admin catalog (`/admin/catalog`)

**Purpose:** Admin-only page to search, edit durations, activate/deactivate items, and add new items.

**States and copy:**
- **loading:** Header "Catalog Management" | Back button | Spinner
- **populated:** Header "Catalog Management" | Back button | Search field "Search catalog..." | Table: columns "Name" | "Kind" | "Duration" | "Status" | "Actions" | Rows with item data + "Edit" | "Deactivate"/"Activate" buttons | Button "Add New Item" (opens inline form)
- **saving:** Same layout | Edited row shows spinner | Action buttons disabled
- **forbidden:** Header "Catalog Management" | Error "Access denied" | Text "You do not have permission to access this page." | Button "Go to Dashboard"

**Add item inline form:**
- Heading "Add Catalog Item" | Fields: "Name" (1-80 chars) | "Kind" dropdown (Farmable | Provider) | "Duration" (natural language, 31s–365d) | "Source" (max 64 chars, e.g., "wiki", "local-itemsdat") | Buttons "Cancel" | "Add"

**Edit item inline form:**
- Same as add form; name and kind are read-only | Additional toggle "Active" (activates/deactivates)

**Interaction:**
- List from `GET /api/v1/admin/catalog` (includes inactive items, FR-13 AC1)
- Non-admin: returns `403 forbidden` → shows forbidden state (FR-13 AC2)
- Search filters client-side by name
- Edit: inline form → `PATCH /api/v1/admin/catalog/{id}` with changed fields (FR-13 AC1)
- Activate/Deactivate: `PATCH /api/v1/admin/catalog/{id}` with `is_active: true|false`
- Add: `POST /api/v1/admin/catalog` with all fields
- Changes affect only new trackers (FR-13 AC3); existing trackers snapshot the old duration

**Accessibility:** Table with proper `<thead>`, `<tbody>`, `scope` attributes. Inline forms with labels.

---

### S-11: Error pages (various routes)

**States and copy:**

**404 Not Found:**
- Heading "Page not found"
- Text "The page you're looking for doesn't exist."
- Button "Go to Dashboard" (if signed in) or "Go to Sign In" (if not)

**Offline (global error boundary catch when offline):**
- Heading "You're offline"
- Text "Check your connection and try again."
- Button "Retry"

**500 Internal Error (global error boundary catch):**
- Heading "Something went wrong"
- Text "We're sorry, an unexpected error occurred. Please try again."
- Button "Reload" | Link "Contact support" (if applicable)

**Interaction:** 
- 404: static page, no API calls
- Offline: detected via `navigator.onLine` or failed fetch; write actions disabled in dashboard (FR-11 AC1)
- 500: error boundary catches unhandled exceptions; logs to console; offers reload

**Accessibility:** Headings with `role="alert"` for screen reader announcement.

---

## Expanded flows

### F-01: First run (happy path)
1. User lands on S-01 (not signed in)
2. Taps "Sign in with Discord" → redirecting state → OAuth consent on Discord
3. Approves → callback returns to GrowTracks → session cookie set → navigates to S-02
4. S-02 loads, calls `GET /api/v1/trackers` → empty array → shows empty state
5. User taps "Add Tracker" → S-03 opens (bottom sheet)
6. User taps "Create new world" → inline form expands → types "FARM" → taps "Create" → `POST /api/v1/worlds` → world created
7. User taps "Choose item" → S-04 opens (Farmables tab selected)
8. Types "dirt" in search → results show "Dirt Seed - Default: 31 seconds"
9. Taps "Dirt Seed" → returns to S-03 with item selected, duration shows "31 seconds"
10. "Planted" defaults to "Now", user leaves it
11. Taps "Save" → `POST /api/v1/worlds/{world_id}/trackers` → tracker created → S-03 closes
12. S-02 updates optimistically, shows tracker with 31s countdown ticking down
13. S-08 modal appears (notification onboarding, first add trigger)
14. User taps "Enable Notifications" → browser permission prompt → user allows → `GET /api/v1/push/public-key` → PushManager subscribe → `POST /api/v1/push/subscriptions` → success state shown
15. Modal closes, user sees dashboard with 1 tracker counting down

**Traceability:** FR-01 AC1, FR-04 AC1, FR-05 AC1, FR-07 AC2, FR-07 AC4, FR-09 AC1

### F-01: First run (error paths)

**E1: OAuth state mismatch**
1-2. Same as happy path
3. Callback `state` parameter doesn't match session → `GET /api/v1/auth/{provider}/callback` returns error → S-01 shows error state "Sign in failed. Please try again."

**E2: World name conflict**
1-6. Same as happy path through "Create new world"
7. User types "FARM" → taps "Create" → `POST /api/v1/worlds` returns `409 conflict` (user already has a world named "FARM")
8. Inline form shows error "A world with this name already exists"
9. User types "FARM2" → taps "Create" → succeeds → continues

**E3: Quota reached (worlds)**
1-6. Same as happy path; user already has 50 worlds
7. User types "FARM51" → taps "Create" → `POST /api/v1/worlds` returns `429 quota_exceeded`
8. S-03 shows quota reached banner "You've reached the limit of 50 worlds" → Save button disabled

**E4: Quota reached (trackers)**
1-10. Same as happy path; user already has 300 trackers
11. Taps "Save" → `POST /api/v1/worlds/{id}/trackers` returns `429 quota_exceeded`
12. S-03 shows quota reached banner "You've reached the limit of 300 trackers" → Save button disabled

**E5: Custom duration out of bounds**
1-9. Same as happy path through item selection
10. User taps "Custom duration" → field becomes editable → types "15 seconds"
11. On blur, validation triggers → shows error "Duration must be between 31 seconds and 365 days"
12. User corrects to "60 seconds" → validation passes → continues

**E6: Notification permission denied**
1-13. Same as happy path through S-08 modal appearing
14. User taps "Enable Notifications" → browser permission prompt → user blocks
15. S-08 shows denied state "Notifications blocked" with platform-specific instructions
16. User taps "Close" → modal dismisses → dashboard shows, notifications remain off

**Traceability:** FR-01 AC2, FR-04 AC2, FR-05 AC2, FR-09 AC5, FR-15 AC1, FR-15 AC2

---

### F-02: Add tracker (existing user)
1. User on S-02 (populated with existing trackers)
2. Taps "+" floating action button → S-03 opens
3. World dropdown shows existing worlds → selects "FARM"
4. Taps "Choose item" → S-04 opens → switches to "Providers" tab
5. Types "science" → results show "Science Station - Default: 12 hours"
6. Taps "Science Station" → returns to S-03
7. Duration shows "12 hours", user leaves default
8. User taps "Earlier" radio → date/time picker expands → sets planted time to 2 hours ago
9. User adds label "MAIN PROVIDER"
10. Taps "Save" → `POST /api/v1/worlds/{world_id}/trackers` with `planted_at` 2 hours ago → `ready_at` computed as `planted_at + 12 hours` (10 hours from now)
11. S-03 closes → S-02 updates → new tracker appears in list with countdown "10h 0m"

**Traceability:** FR-05 AC1, FR-05 AC4

### F-02: Add tracker (error: already READY)
1-9. Same as happy path
10. User sets planted time to 15 hours ago (> 12 hour duration)
11. Taps "Save" → `ready_at` computed as already past → tracker created with READY status immediately
12. S-02 updates → new tracker shows "READY" with green checkmark icon

**Traceability:** FR-05 AC3

---

### F-03: Ready → harvest (happy path)
1. Cron tick runs, user has 3 trackers READY
2. Queue consumer sends push notification "3 trackers are ready" with up to 3 world names
3. User taps push → app opens or comes to foreground → navigates to S-02
4. URL includes filter (optional implementation): `/?status=ready` → dashboard filters to show only READY trackers
5. User sees 3 READY trackers at top of list
6. User harvests in Growtopia game (outside GrowTracks)
7. User returns to GrowTracks → taps "Harvest" on first tracker (a farm)
8. `POST /api/v1/trackers/{id}/harvest` → tracker status becomes `harvested`, shows "Harvested" text, "Replant" button appears
9. User taps "Harvest" on second tracker (a provider)
10. `POST /api/v1/trackers/{id}/harvest` → provider cycle restarts (planted_at = now), new countdown begins immediately
11. Badge updates from (3) to (1)

**Traceability:** FR-08 AC1, FR-08 AC2, FR-08 AC3, FR-09 AC2, FR-09 AC3, FR-10 AC1

### F-03: Ready → harvest (error: not READY)
1. User on S-02, sees tracker with countdown "5m 30s"
2. User taps "Harvest" (button should be disabled, but test idempotency)
3. `POST /api/v1/trackers/{id}/harvest` returns `409 conflict` "Tracker is not ready"
4. Toast appears "Cannot harvest: tracker is not ready" → no state change

**Traceability:** FR-08 AC1

### F-03: Ready → harvest (error: offline)
1. User on S-02, sees 2 READY trackers
2. Network goes offline → offline banner appears at top "You're offline. Some features are unavailable."
3. "Harvest" buttons are disabled (write actions blocked offline)
4. User regains connection → offline banner dismisses → buttons re-enabled

**Traceability:** FR-11 AC1

---

### F-04: Replant (happy path)
1. User on S-02, sees harvested farm tracker with "Replant" button
2. Taps "Replant" → `POST /api/v1/trackers/{id}/replant`
3. Tracker restarts: planted_at = now, duration unchanged, notified_at cleared, status = active
4. Countdown begins from full duration (e.g., "12h 0m")

**Traceability:** FR-08 AC2

---

### F-05: Delete account (happy path)
1. User navigates to S-07 (Settings)
2. Scrolls to bottom → taps "Delete My Account" (destructive button)
3. Inline confirmation view expands
4. Sees warning "This will permanently delete your account, all worlds, trackers, and settings. This cannot be undone."
5. Types "DELETE" in confirmation input
6. "Delete My Account" button becomes enabled
7. Taps "Delete My Account" → `DELETE /api/v1/me`
8. Backend deletes all user data: worlds, trackers, push subscriptions, sessions, oauth_identities (FR-02 AC2)
9. Session invalidated → user signed out → redirected to S-01

**Traceability:** FR-02 AC2

### F-05: Delete account (error: wrong confirmation)
1-5. Same as happy path
6. User types "delete" (lowercase) → button remains disabled
7. User corrects to "DELETE" → button enables → continues

---

### F-06: Edit tracker (happy path)
1. User on S-02, taps "Edit" on a tracker
2. S-03 opens in edit mode: sheet heading "Edit Tracker" | world and item read-only
3. User changes label from "FARM1" to "FARM1 REBUILT"
4. User taps "Custom duration" → changes from "6 hours" to "7 hours"
5. Taps "Save" → `PATCH /api/v1/trackers/{id}` with `label` and `duration_seconds`
6. Backend recomputes `ready_at = planted_at + new duration_seconds`
7. If new `ready_at` is in future, `notified_at` cleared (FR-06 AC1)
8. S-03 closes → S-02 updates → tracker shows new label and adjusted countdown

**Traceability:** FR-06 AC1

---

### F-07: Offline shell (PWA)
1. User installs PWA or visits in browser
2. Service worker caches app shell (HTML, CSS, JS, icons)
3. User goes offline (airplane mode or no connection)
4. User opens GrowTracks → service worker serves cached shell → S-02 loads from cache
5. Offline banner appears "You're offline. Some features are unavailable."
6. Read-only data visible (last cached trackers)
7. Write actions disabled (Add, Edit, Delete, Harvest, Replant buttons disabled or hidden)
8. User regains connection → online event fires → banner dismisses → fetch updates → write actions re-enabled

**Traceability:** FR-11 AC1

---

### F-08: Admin edits catalog
1. Admin user navigates to S-10 (`/admin/catalog`)
2. `GET /api/v1/admin/catalog` succeeds (admin check passes) → shows populated state
3. Admin searches "dirt" → filters to "Dirt Seed"
4. Taps "Edit" → inline form expands → sees duration "31 seconds"
5. Changes duration to "35 seconds" → taps "Save"
6. `PATCH /api/v1/admin/catalog/{id}` with `default_duration_seconds: 35`
7. Row updates → shows "35 seconds"
8. Next user who creates a tracker with "Dirt Seed" gets 35s default (FR-13 AC3)
9. Existing trackers keep their snapshotted 31s duration (unchanged)

**Traceability:** FR-13 AC1, FR-13 AC3

### F-08: Non-admin access attempt
1. Non-admin user navigates to S-10 (`/admin/catalog`)
2. `GET /api/v1/admin/catalog` returns `403 forbidden` (not in ADMIN_OAUTH_IDS)
3. S-10 shows forbidden state "Access denied" with "Go to Dashboard" button

**Traceability:** FR-13 AC2

---

### F-09: Push notification auto-cleanup
1. User has push subscription stored
2. User clears browser data or uninstalls PWA → subscription endpoint becomes invalid
3. Next cron tick runs → Queue consumer attempts push → push service returns `404` or `410 Gone`
4. Consumer calls `DELETE /api/v1/push/subscriptions/{id}` → subscription removed (FR-09 AC4)
5. User won't receive pushes until they re-enable notifications in Settings

**Traceability:** FR-09 AC4

---

## Countdown format

`2d 3h`, `5h 12m`, `12m 30s`, `45s`. Show two units, drop zeros. At zero show `READY`. Always include an accessible text equivalent (e.g. "ready in 5 hours 12 minutes").

## Dashboard behavior

- Order: READY first (oldest ready first), then soonest `ready_at`.
- Header badge counts READY trackers.
- Actions apply optimistically; roll back with a toast on error.
- Offline: show cached shell and an offline banner; disable writes.
