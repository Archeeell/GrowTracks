# Decisions

Settled decisions (Dec 2026 planning interview) are not re-debated. To change one, propose it in `HANDOFF.md`.

## Settled

| ID | Decision |
|---|---|
| D-001 | Product is a mobile-first PWA from one codebase. Native apps wait until the MVP proves useful. The "mobile" agent is the **Frontend** agent. |
| D-002 | Model: World (unique per user) → many Trackers. Tracker kinds: `farm` (ends at harvest, can replant) and `provider` (next cycle starts at harvest). Default start is "now"; backdating allowed. |
| D-003 | Notifications in MVP: web push plus in-app badge and READY status. Discord comes in phase 2. One summary push per user per tick. No repeating reminders. Latency target ≤ 2 minutes. |
| D-004 | Auth: Discord and Google OAuth only (PKCE). No passwords. Same person on two providers = two accounts. |
| D-005 | Catalog: versioned JSON seed in the repo, extracted by a local one-time script. Providers curated by hand. Admin page corrects durations. No automatic sync. Credits page lists sources. |
| D-006 | Everything is $0: free tiers only, `*.workers.dev` domain. |
| D-007 | Stack: TypeScript, React + Vite (PWA), Hono on Cloudflare Workers, D1 + Drizzle, Zod contract, pnpm monorepo. Cron every minute for the notifier. |
| D-008 | UI: English default plus Indonesian (i18n from day one). Docs and code in English; the person is answered in Indonesian. |
| D-009 | `AGENTS.md` is the single source of truth. `CLAUDE.md` and `GEMINI.md` are thin pointers. The person alternates Claude Code and opencode, so state lives in repo files, never in chat. |
| D-010 | Ten roles, one per session: PM, Architect, Designer, Frontend, Backend, Database, QA, Security, DevOps, Tech Lead. |
| D-011 | Public GitHub repo, MIT license. Tasks are files in `docs/tasks/`. `docs/HANDOFF.md` carries state between sessions. Short branches, Conventional Commits, Tech Lead PASS before merge. |
| D-012 | Design: Figma (via MCP) owns visuals; `DESIGN.md` owns behavior, states, flows, and node links. Frontend starts a screen only when its node is linked ("design-ready"). Tokens are extracted once to a tokens file. |
| D-013 | API: REST `/api/v1`; Zod in `packages/contract` is the only definition; OpenAPI generated; error shape `{ error: { code, message, details } }`; UTC epoch seconds; server computes `ready_at`; contract changes need Tech Lead approval and a CHANGELOG entry; frontend uses mocks generated from the same schemas until the API exists. |
| D-014 | Database: ULID ids; epoch-second timestamps; `world` unique on `(user_id, normalized name)`; duplicate items in a world allowed; trackers snapshot `duration_seconds` and `ready_at`; catalog items are deactivated, never deleted; user data is hard-deleted; migrations are forward-only and owned by the Database role. |
| D-015 | Security baseline: sessions in D1; cookie `HttpOnly; Secure; SameSite=Lax`; Origin check on writes; quotas 50 worlds and 300 trackers per user; no KV for sessions or rate limits; review each phase; full audit before release; Critical/High findings block merges. One admin, identified by `ADMIN_OAUTH_IDS`. Account deletion is in the MVP. |
| D-016 | Quality ("standard"): QA writes acceptance tests from the PRD, separate from implementers; E2E for 5 critical journeys; ≥ 80% coverage on domain/service code; Done = CI green + Tech Lead PASS. |
| D-017 | Plan: phases 0–7; the person approves only at phase ends; Spike 0 is a hard gate; one task per session. |
| D-018 | Boundaries: manual input only; fan-made disclaimer; minimal OAuth scopes; no analytics in MVP. |
| D-019 | Push fallback ladder if Spike 0 fails: (1) queue consumer, (2) staggered cron triggers, (3) the person decides whether to relax $0. |
| D-020 | Defaults the person did not object to: times stored UTC and shown in local zone; pnpm workspaces; MIT license; quotas 50/300; `GEMINI.md` kept as a pointer. |
| D-021 | World names: 1–24 characters, A-Z and 0-9 only (trimmed and uppercased by GrowTracks as a UX normalization rule, per FR-04 AC1 and `docs/DATABASE.md`). Growtopia's blocked/reserved world names are intentionally not mirrored since GrowTracks only tracks user-entered timers. Source: [Growtopia Wiki — Worlds](https://growtopia.fandom.com/wiki/Worlds) (retrieved 2026-12-27): *"The world name can have a minimum of 1 character, and a maximum of 24 characters. Worlds don't support any character that isn't a number or an English letter."* |
| D-022 | Duration bounds: minimum 31 seconds (Rarity 1 farmables), maximum 31,536,000 seconds (365 days). Minimum matches the Growtopia seed grow-time formula `r³ + 30r` at Rarity 1 (`1³ + 30(1) = 31 s`). Maximum covers the longest known tree recorded during planning (Legendary Wizard at Rarity 200: `13w 1d 15h 53m 20s` = `8,006,000 s` ≈ `92.7 days`, matching `200³ + 30(200)`) with a wide buffer; `Science Station` provider cycle is approximately 12 hours (`https://growtopia.fandom.com/wiki/Science_Station`, retrieved 2026-12-27). Note: the Growtopia Wiki turned off item infoboxes in February 2025 following Ubisoft's terms (`https://ubisoft-mobile.helpshift.com/hc/en/26-growtopia/faq/977-ubisoft-has-the-legal-rights-to-every-single-part-of-growtopia/`), so grow-time figures on `Legendary Wizard` (`https://growtopia.fandom.com/wiki/Legendary_Wizard`) and `r³ + 30r` must be re-checked against the cleared catalog source when building the Phase 1 seed (O-003). Defined in `packages/contract/src/limits.ts`. |
| D-023 | Email storage: No. Only provider ID, display name, and optional avatar URL are stored (no `email` column in `users` or `oauth_identities`, per `docs/DATABASE.md`), matching minimal OAuth scopes (`identify` for Discord; `openid profile` for Google). Aligns with D-018, `docs/PRD.md` NFR-06, and `docs/SECURITY.md` S-01. Source: PM privacy decision confirmed 2026-12-21 (no feature requires email). |
| D-024 | Staging environment: Yes, feasible within Cloudflare free tier. Consumes 2% of Workers quota (2/100), 20% of D1 databases (2/10), 40% of cron triggers (2/5). Staging is for manual testing and notification latency verification only, with minimal traffic (~1-2k requests/day). Source: DevOps investigation 2026-12-27, Cloudflare Workers Platform documentation. |
| D-025 | **O-004 settled (Spike 0 verdict):** Use a **Cloudflare Queues consumer (`D-019` fallback #1)** for Web Push delivery, with `max_batch_size = 1`, `max_batch_timeout = 1`, `max_retries = 0` (app-level D1 outbox is the single retry owner with lease re-enqueue), ID-only messages (`{ outbox_id }`), user-scoped claiming (`TICK_USER_BATCH = 100`), per-device delivery tracking, and `MAX_PUSH_SUBSCRIPTIONS_PER_USER = 5`. Direct push exceeded the 10 ms Free CPU limit around `N=10` and hit the 50 external subrequest cap at `N=50`. Phase 4 must run a 100-message drain test at `max_batch_size = 1` and verify a real-device push through the Queue consumer. Source: `docs/spikes/spike-0-push.md` (T0.4 PASS: `docs/reviews/T0.4-r1.md`), re-verified 2026-12-30. |
| D-026 | **O-007 settled (library picks):** Web Push: `@pushforge/builder@2.0.5` (MIT, zero deps, Web Crypto API, proven live on Android Chrome in Spike 0). i18n: `i18next@27.2.17` + `react-i18next@18.0.5` (MIT; verify NFR-05 ≤ 200 KB gzipped bundle budget in Phase 3). OpenAPI: `@asteasolutions/zod-to-openapi@9.3.0` in `packages/contract` (Zod v4 compatible, no Hono coupling; optional `@hono/zod-openapi@1.7.3` in `apps/api`). PWA: `vite-plugin-pwa@2.0.0` (MIT, `injectManifest` strategy). Source: npm registry metadata & Spike 0 verification, 2026-12-30. |

## Open

| ID | Question | Owner | Due |
|---|---|---|---|
| O-003 | License and ToS check for each catalog data source before any seed is committed. | PM | Phase 1 |
| O-006 | Rate-limit mechanism that works on the free tier without KV. | Architect + Security | Phase 2 |
| O-009 | Session lifetime. Working default: 30 days, refreshed at most once per day. | Security | Phase 2 |
| O-010 | Dark mode in MVP? Tokens must be themable either way. | Designer | Phase 1 |
