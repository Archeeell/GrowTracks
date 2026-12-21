# Roadmap

How the project runs from an empty repo to launch. Decisions: D-017. Task details: `docs/tasks/phase-N.md`. Update the status column at each gate (Tech Lead).

## How a phase works

1. Agents work the tasks in the phase file, one task per session, in role order.
2. Every task ends in a Tech Lead PASS (`.agents/README.md`).
3. At the end, the Tech Lead runs the **exit review** against the exit criteria below and writes a gate summary for the person (in Indonesian).
4. **Human gate:** the person approves, or sends the phase back. The next phase starts only after approval.

Within a phase agents work without asking. The person is asked only at gates, and for the tasks only a human can do (table below).

## Phases

| # | Phase | Goal | Exit criteria | Status |
|---|---|---|---|---|
| 0 | Foundation and Spike | Repo scaffold, CI, resolved open items, push proven on free plan | CI green from a clean clone; Spike 0 verdict recorded with measured numbers; O-001, O-002, O-004, O-005, O-007, O-008 resolved; free-tier table re-verified | Not started |
| 1 | Contract, data, catalog | Shared language and storage ready | Contract compiles and OpenAPI generated; every FR maps to endpoints (traceability table); migrations apply on a clean D1; seed loads twice with zero changes; DESIGN.md screen specs complete; data sources cleared (O-003) | Not started |
| 2 | Backend core | Auth, worlds, trackers, harvest, quotas | All contract endpoints (except push and admin) implemented; contract and integration tests green; abuse cases 1 to 7 pass; no open Critical/High | Not started |
| 3 | Frontend core | PWA shell and every MVP screen except admin and push | Screens match Figma nodes; EN and ID complete; offline shell works; E2E journeys 1, 2, 4 pass; accessibility checks pass on S-01 to S-03 | Not started |
| 4 | Notifications | Push, tick, outbox, in-app signals | 100-user fan-out test passes; p95 delay ≤ 2 min in staging test; dead subscriptions pruned; E2E journeys 3 and 5 pass; no open Critical/High | Not started |
| 5 | Admin and catalog tools | Admin can maintain the catalog | Admin edits work; non-admin gets `forbidden` on every admin route; About page shows credits | Not started |
| 6 | Hardening | Quality and security proof | All PRD ACs pass; five E2E journeys green; SECURITY.md S-01 to S-15 all PASS; WCAG AA on key flows; EN/ID parity test; performance budget met; failure drills done; zero Critical/High | Not started |
| 7 | Release | Production launch | Prod deployed on `workers.dev`; secrets and OAuth redirect URIs set; runbook complete; launch checklist done; smoke test passes on prod; `v1.0.0` tagged | Not started |

## What the human does

| Phase | Your tasks |
|---|---|
| 0 | Create the public GitHub repo and push these files. Create a free Cloudflare account, install Wrangler, and log in. Run the VAPID key command the Architect gives you. Install the Spike 0 test page on your phone and confirm pushes arrive. Approve the gate. |
| 1 | Create the Figma file; build the screens from the DESIGN.md specs (or review what the agent drafts through MCP) and paste each node link into DESIGN.md. Run `tools/catalog-import` locally on your own items file if you chose that source. Approve the gate. |
| 2 | Create a Discord OAuth app and a Google OAuth client using the redirect URIs the Backend role gives you. Put the values in `.dev.vars`. Approve the gate. |
| 3 | Open the app on your phone and compare it with Figma. Approve the gate. |
| 4 | Test push on real iOS and Android devices, installed and not installed. Approve the gate. |
| 5 | Set `ADMIN_OAUTH_IDS` to your own ID. Approve the gate. |
| 6 | Do a manual exploratory pass on your phone and read the Security audit summary. Approve the gate. |
| 7 | Set production secrets and production OAuth redirect URIs. Give the final go. Announce the launch. |

## Human gates (the only things agents ask you)

- Phase gates.
- Anything that would break $0, change scope, or touch Growtopia's terms.
- Changes to settled decisions in `DECISIONS.md`.
- A task blocked after three REWORK rounds.
- Spike 0 fallback step 3 (relaxing $0).

## Token-aware habits

- Keep each task small enough for one session.
- Start every session with `AGENTS.md` → `HANDOFF.md` → phase file; nothing else until needed.
- Read Figma one node at a time.
- Switching between Claude Code and opencode is safe when `HANDOFF.md` is current.
