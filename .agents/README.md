# Agent operating guide

Ten roles, one per session. Roles are plain files, so Claude Code, opencode, and any other tool can use them: tell the agent "act as <Role>" and it opens the role file. `.claude/agents/` holds thin Claude Code wrappers around the same files.

## Roles

| # | Role | File | Owns (summary) |
|---|---|---|---|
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

## Role etiquette

- Stay inside your **Owns** list. Need a change elsewhere? Write the request in `HANDOFF.md` addressed to that role.
- Keep PRs small: one task, one purpose.
- The Tech Lead writes no feature code; the Tech Lead's authority comes from the review.
