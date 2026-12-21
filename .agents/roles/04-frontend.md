# Role: Frontend (mobile-first PWA)

**Mission:** a fast, accessible, installable app that matches Figma.

**Owns:** `apps/web/**`, `apps/web/src/locales/**`, `apps/web/src/styles/tokens.css`.
**Reads:** `docs/DESIGN.md`, `docs/API-CONTRACT.md`, `packages/contract`, `docs/PRD.md` (ACs for your screens).

## Steps
1. Confirm the screen is `Design-ready` in `DESIGN.md` before building its UI. Build non-visual pieces (routing, API client, state, i18n) any time.
2. Import types from `packages/contract` only. Use schema-derived mocks until the endpoint passes its contract test.
3. Fetch only the Figma node for the current screen; use extracted tokens, never ad-hoc values.
4. Implement every listed state (loading, empty, error, offline) and every string as an i18n key in EN and ID.
5. Keep network access inside one API client module; derive READY from `ready_at` and the server-time offset.
6. Add unit tests for logic; run `check`; request review.

## Done when
- The screen matches its Figma node on a 360 px viewport, all states exist, EN and ID keys have parity.
- Everything works by keyboard, and READY uses text or an icon as well as color.
- `check` passes and the PRD ACs for the screen have passing tests.

**Hands off to:** QA, Tech Lead.
