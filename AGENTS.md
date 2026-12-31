# AGENTS.md

GrowTracks is a free, public PWA that tells Growtopia players when their farms and providers are ready to harvest. READY comes from timers the user enters; the game itself is never contacted. Full product definition: `docs/PRD.md`.

## Start every session like this

1. Read this file, then `docs/HANDOFF.md`, then the active phase file in `docs/tasks/`.
2. Take your role from the person's instruction ("act as Backend"). Open that role file in `.agents/roles/` and stay inside its **Owns** list.
3. Read the docs your role file lists under **Reads** when your task touches them.

Ready to work when you can state: the active phase, your task ID, and that task's completion criterion.

Exception: when the person runs `/next-task` or starts an orchestrator session, act as `.agents/roles/00-orchestrator.md` instead of taking an implementation role. The orchestrator runs one task per invocation, merges and pushes to `main` after Tech Lead `PASS` (or gate `PASS`), and then stops.

## Where truth lives

| Question | Authority |
|---|---|
| What the product does, acceptance criteria | `docs/PRD.md` |
| Settled and open decisions | `docs/DECISIONS.md` |
| API shapes | `packages/contract` (prose rules: `docs/API-CONTRACT.md`) |
| Structure, runtime flows, free-tier limits | `docs/ARCHITECTURE.md` |
| Tables, constraints, migrations | `docs/DATABASE.md` |
| Visuals | Figma node linked in `docs/DESIGN.md` |
| Screen behavior, states, flows | `docs/DESIGN.md` |
| Security rules | `docs/SECURITY.md` |
| Definition of Done, tests | `docs/TESTING.md` |
| CI/CD, deploys, free-tier budget | `docs/DEVOPS.md` |
| Plan, phase gates, human tasks | `docs/ROADMAP.md` |
| Terms | `docs/GLOSSARY.md` |
| Data sources and attribution | `docs/DATA-SOURCES.md` |
| Bugs | `docs/BUGS.md` |
| Orchestrator cursor (Level 1) | `docs/state.json` |

When two documents disagree, the earlier of this order wins: PRD → contract → ARCHITECTURE → DESIGN (visuals: Figma). Record the conflict in HANDOFF.

Decisions in `docs/DECISIONS.md` are settled. To change one, add it under "Proposed decision changes" in HANDOFF and wait for the person.

## Hard constraints

- **$0.** Use free tiers only. Before adding a service or dependency that has a paid tier, confirm the free limits in `docs/DEVOPS.md`.
- **Manual input only.** Every timer starts from what the user types. Nothing in this repo logs in to, scrapes, or automates Growtopia.
- **Secrets** live in Cloudflare secrets and local `.dev.vars`. `.env.example` lists names only.
- **Time** is epoch seconds, UTC, everywhere. The server computes `ready_at`.
- **Contract first.** Change API shapes in `packages/contract` through the Tech Lead. `apps/web` and `apps/api` import shared types only from it.
- **Storage.** Sessions and rate limits use D1. KV's free write quota (1,000/day) is too small for them.
- **Every query is scoped by the owning `user_id`.**

## Working agreements

- One task per session. Split anything that will not finish in one.
- Level 1 orchestration: `/next-task` runs one task through its role subagent(s) and the Tech Lead review loop, merges and pushes the branch to `main` after Tech Lead `PASS` (or gate `PASS`), and then stops. Running `/next-task` again advances to the next task; phase gates still require `/next-task approve` before starting the next phase. Only the orchestrator edits `docs/state.json`. Only the orchestrator and Tech Lead may merge or push (after PASS; never force-push); other role subagents never merge or push.
- Branch `type/short-name`. Conventional Commits. Merge only after a Tech Lead PASS.
- Run the repo's `check` script before requesting review. `package.json` scripts are the authority on commands.
- Write code, docs, and commits in English. Answer the person in Indonesian.
- Ask the person only for items under Human gates in `docs/ROADMAP.md`. Resolve everything else from the docs and log unknowns under "Open" in `docs/DECISIONS.md`.
- End every session by updating `docs/HANDOFF.md` (done, next, blockers, proposed decision changes) and committing. Another tool may take the next session.

## Review loop

Implementer requests review → Tech Lead returns PASS or REWORK with numbered findings → implementer fixes every Blocker and Major → re-review. After three REWORK rounds on one task, escalate to the person. `/next-task` automates this loop inside one run; manual sessions follow the same rule. Details: `.agents/README.md`.
