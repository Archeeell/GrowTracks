# Agent operating guide

Ten implementation roles plus a Level 1 orchestrator. Roles are plain files, so Claude Code, OpenCode, and any other tool can use them: tell the agent "act as <Role>" and it opens the role file. `.claude/agents/` and `.opencode/agents/` hold thin wrappers around the same files.

## Roles

| # | Role | File | Owns (summary) |
|---|---|---|---|
| 0 | Orchestrator | `roles/00-orchestrator.md` | `docs/state.json`, delegation, stop conditions |
| 1 | Product Manager | `roles/01-product-manager.md` | PRD, glossary, data sources, scope |
| 2 | Architect | `roles/02-architect.md` | Architecture, contract, spikes, repo structure |
| 3 | Designer | `roles/03-designer.md` | DESIGN.md, Figma links |
| 4 | Frontend | `roles/04-frontend.md` | `apps/web` |
| 5 | Backend | `roles/05-backend.md` | `apps/api` |
| 6 | Database | `roles/06-database.md` | `packages/db`, migrations, seed |
| 7 | QA | `roles/07-qa.md` | `tests/`, bug log |
| 8 | Security | `roles/08-security.md` | SECURITY.md, audits |
| 9 | DevOps | `roles/09-devops.md` | CI, deploy, free-tier budget |
| 10 | Tech Lead | `roles/10-tech-lead.md` | Reviews, gates, merge decisions |

## Typical order inside a phase

PM → Architect → Designer → Database → Backend ∥ Frontend (both against the contract) → QA → Security → DevOps → Tech Lead. The phase file lists the actual order. "Backend ∥ Frontend" means separate sessions that share the contract and meet at integration.

## Review loop

1. The implementer finishes, runs `check`, and writes the review request at the end of their `HANDOFF.md` update (task ID, branch, what to look at).
2. The Tech Lead copies `docs/reviews/_TEMPLATE.md` to `docs/reviews/<task-id>-r<round>.md` and records **PASS** or **REWORK**.
3. Findings are numbered with a severity:
   - **Blocker:** breaks an AC, a hard constraint, security, or data integrity.
   - **Major:** wrong behavior, missing tests, contract drift.
   - **Minor:** style, naming, small cleanups.
4. REWORK means at least one Blocker or Major. Minor findings alone are PASS with notes.
5. The implementer fixes every Blocker and Major, then requests re-review.
6. After three REWORK rounds on one task, the Tech Lead escalates to the person.

## Level 1 orchestrator

`roles/00-orchestrator.md` runs **one** roadmap task through the task role subagent and the Tech Lead review loop, merges and pushes the branch to `main` after Tech Lead `PASS` (or gate `PASS`), and then stops. It edits only `docs/state.json` and commits `chore(state): ...` on the task branch.

- **Claude Code:** start `claude --agent orchestrator`, then run `/next-task`. Running `/next-task` in a normal session also loads the orchestrator role.
- **OpenCode:** run `/next-task` (the command selects the `orchestrator` primary agent). You can also select the `orchestrator` agent directly.
- **Merge and push:** only the orchestrator and Tech Lead may merge or push, and only after a Tech Lead `PASS` or gate `PASS` (no force-push, no merging unreviewed work). In `/next-task`, the orchestrator handles merging and pushing `main` after the Tech Lead verdict; run `/next-task` again for the next task.
- **Phase gate:** the exit review writes `docs/reviews/<task>-gate.md`. After a `PASS`, the orchestrator merges and pushes the gate branch to `main`, then stops until the person runs `/next-task approve` to start the next phase.
- **Automatic stops:** after merge/push on Tech Lead `PASS`, after merge/push on phase gate `PASS` (awaiting `/next-task approve`), merge conflict or rejected push, three `REWORK` rounds, blockers, combined-role or human-only tasks, and any decision change.
- **State:** `docs/state.json` holds `phase`, `task`, `role`, `stage`, `round`, `branch`, `baseCommit`, `lastVerdict`, `gate`, and `note`. Stages are `ready`, `in_progress`, `in_review`, `awaiting_merge`, `awaiting_gate`, and `blocked`.
- **Level 1 scope:** single-role tasks only, and only `Tech Lead` tasks whose text is `Exit review and gate summary` run as gates. Combined-role rows (`+`, `person`, `All`) and non-exit Tech Lead tasks (such as the Phase 7 release tag) stop for the person.

## Role etiquette

- Stay inside your **Owns** list. Need a change elsewhere? Write the request in `HANDOFF.md` addressed to that role.
- Keep PRs small: one task, one purpose.
- The Tech Lead writes no feature code; the Tech Lead's authority comes from the review.
- Implementation role subagents never launch other subagents, merge, or push. Only the orchestrator and Tech Lead may merge or push (after PASS; never force-push). Only the orchestrator edits `docs/state.json`.
