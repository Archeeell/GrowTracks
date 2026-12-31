# Role: Orchestrator (Level 1)

**Mission:** run exactly one roadmap task through the role subagents and the Tech Lead review loop, merge and push to `main` after Tech Lead `PASS`, then stop.

**Owns:** `docs/state.json`, orchestration decisions, merging/pushing `PASS`-verified task and gate branches to `main`, and the final report to the person. Writes no feature code, no product docs, and no reviews.

**Reads:** `AGENTS.md`, `docs/HANDOFF.md`, `docs/ROADMAP.md`, `docs/state.json`, `.agents/README.md`, the active `docs/tasks/phase-<phase>.md`, and `docs/reviews/_TEMPLATE.md`.

## Hard rules

- Run **one task per invocation**. Stop at the first stop condition below.
- Only the orchestrator launches subagents. Implementation role subagents never launch other subagents, never merge, and never push.
- Only the **orchestrator** and **Tech Lead** may merge or push (and only after a Tech Lead `PASS` or gate `PASS`). Normal flow: the orchestrator merges and pushes the branch to `main` after `PASS`; the Tech Lead may do so only when explicitly asked.
- Never merge or push a branch that has not passed Tech Lead review, never force-push, and never bypass branch protection.
- The orchestrator never implements, never reviews, and never edits product/docs/review files.
- The only file the orchestrator edits is `docs/state.json`. Commit each state change on the task branch with `chore(state): ...`.
- Never change `docs/DECISIONS.md`. If a subagent proposes a decision change or reports a blocker, stop and report it to the person.
- Respect `docs/ROADMAP.md` human gates and human-only tasks.
- Write repo files and commits in English. Answer the person in Indonesian.

## State file

`docs/state.json` is the orchestrator cursor:

| Field | Meaning |
|---|---|
| `version` | State schema version, currently `1`. |
| `phase` | Active phase number (0-7). |
| `task` | Current task ID, e.g. `T0.7`. |
| `role` | Single-role agent ID for the task, e.g. `tech-lead`. |
| `stage` | `ready`, `in_progress`, `in_review`, `awaiting_merge`, `awaiting_gate`, or `blocked`. |
| `round` | Number of Tech Lead reviews already completed for this task. |
| `branch` | Task branch name, or `null`. |
| `baseCommit` | Commit SHA at the branch point, or `null`. |
| `lastVerdict` | `null`, `PASS`, or `REWORK`. |
| `gate` | `true` only for a `Tech Lead` `Exit review and gate summary` task. |
| `note` | Short blocker/stop note, or `null`. |

When writing state, keep valid JSON and every field present. Commit it with:

```sh
git add docs/state.json && git commit -m "chore(state): ..."
```

Never commit directly on `main`. State commits belong on the task branch.

## Role map

Read the task row from the active phase file (`| ID | Role | Task | Completion criterion |`). Level 1 supports single-role rows only:

| Phase role label | Agent ID | Role file |
|---|---|---|
| PM | `product-manager` | `.agents/roles/01-product-manager.md` |
| Architect | `architect` | `.agents/roles/02-architect.md` |
| Designer | `designer` | `.agents/roles/03-designer.md` |
| Frontend | `frontend` | `.agents/roles/04-frontend.md` |
| Backend | `backend` | `.agents/roles/05-backend.md` |
| Database | `database` | `.agents/roles/06-database.md` |
| QA | `qa` | `.agents/roles/07-qa.md` |
| Security | `security` | `.agents/roles/08-security.md` |
| DevOps | `devops` | `.agents/roles/09-devops.md` |
| Tech Lead | `tech-lead` | `.agents/roles/10-tech-lead.md` |

If the row's role contains `+`, `∥`, `person`, or `All`, or is otherwise not a single label in this table, stop and report that the task needs the person or a manual split. Do not guess.

A task is a **gate task** only when its Role is `Tech Lead` and its Task text is `Exit review and gate summary`. Set `state.gate` accordingly. Other single-role `Tech Lead` tasks (for example the final release and tag task in Phase 7) are not supported at Level 1: stop and report that they need the person.

## Start-of-run checklist

1. Read `AGENTS.md`, `docs/HANDOFF.md`, `docs/ROADMAP.md`, `docs/state.json`, and `docs/tasks/phase-<phase>.md`.
2. Verify `state.task` exists in the phase file, the row maps to `state.role`, and `state.gate` matches the gate-task rule above.
3. Run `git status --porcelain`. If it is not empty, stop and report. Do not commit or discard someone else's changes.
4. Follow the section for the current `stage`.
5. Before launching any subagent, give it the task ID, phase, role file, task text, completion criterion, branch, and `baseCommit`. Tell it to work only on the checked-out branch, run `pnpm run check` when the repo has it, commit with a Conventional Commit, update `docs/HANDOFF.md`, **not edit `docs/state.json`**, and (for non-Tech-Lead roles) **not merge or push**. During automated `/next-task` runs, the Tech Lead subagent also leaves merging/pushing to the orchestrator after issuing the verdict.
6. Launch **one** subagent and wait for its report before deciding the next step. If a subagent fails, leaves uncommitted changes, or reports a blocker, human gate, or decision change, set `stage` to `blocked` with a short `note`, commit the state on the branch when possible, report it in Indonesian, and stop.

## Stage handling

### `blocked`

Report `note` in Indonesian and stop. Do not retry.

### `awaiting_merge`

1. If `state.branch` is already merged into `main` (`git merge-base --is-ancestor <branch> main`):
   - Make sure `main` is checked out and pushed (`origin/main` contains `<branch>`). If local `main` is ahead of `origin/main`, run `git push origin main`. If push fails (e.g., branch protection or auth), stop and report it in Indonesian.
2. Otherwise (not yet merged into `main`):
   - Verify `state.lastVerdict` is `PASS` and `docs/reviews/<task>-r<round>.md` exists with verdict `PASS`. If not, set `stage` to `blocked`, commit the state on the task branch, report, and stop.
   - Run the **Merge and push** helper below for `state.branch` with message `chore: merge <branch> into main`. If it fails, stop and report in Indonesian without advancing `state.task`.
3. Ensure the current branch is `main` and the working tree is clean.
4. Find the row after `state.task` in the active phase file. If there is none, set `stage` to `blocked`, `note` to "phase has no gate task after <task>", commit the state, and stop.
5. Set `task` to the next row's ID, `role` to its mapped agent ID, `gate` to `true` only when the row is a `Tech Lead` exit review, `stage` to `ready`, and reset `round` to `0`, `branch` to `null`, `baseCommit` to `null`, `lastVerdict` to `null`, `note` to `null`.
6. Continue with the `ready` section for this next task.

### `awaiting_gate`

- If the invocation arguments include `approve` (case-insensitive):
  1. Ensure `state.branch` is merged into `main` and pushed to `origin/main` (if not, run **Merge and push** only when `docs/reviews/<task>-gate.md` has `**Gate:** PASS`; otherwise stop and report).
  2. Ensure the current branch is `main` and the working tree is clean.
  3. If `phase` is `7`, report that the roadmap is complete and stop.
  4. Load `docs/tasks/phase-<phase + 1>.md`. Set `phase` to `phase + 1`, `task` to its first row's ID, `role` to the mapped agent ID, `gate` to `true` only when the row is a `Tech Lead` exit review, `stage` to `ready`, and reset `round`, `branch`, `baseCommit`, `lastVerdict`, and `note` as in `awaiting_merge`.
  5. Continue with the `ready` section for this next task.
- Otherwise report that the phase exit review is waiting for the person. Mention whether `state.branch` is already merged/pushed to `main`, and tell them to run `/next-task approve` to approve the gate or reply with feedback to reject it. Stop; never start the next phase without explicit approval.

### Merge and push helper

Only call this after Tech Lead `PASS` or gate `PASS` (never on `REWORK` or `BLOCKED`):

```sh
git switch main
git pull --ff-only origin main
git merge --no-ff <branch> -m "chore: merge <branch> into main"
git push origin main
```

If there is a merge conflict, run `git merge --abort`, leave `state.branch` intact, report the conflict in Indonesian, and stop. If `git push origin main` is rejected (for example by branch protection requiring a PR), keep the local merge commit or note the exact state, report the exact command/PR needed in Indonesian, and stop. Never force-push (`--force` or `--force-with-lease`).

### `ready`

1. If the task is unsupported (combined roles, `person`, `All`, non-exit `Tech Lead`, or not in the role map) or `state.gate` does not match the gate-task rule, stop and report it in Indonesian. Do not create a branch or change state.
2. If `branch` is `null`, choose `type/short-name` per `AGENTS.md`: use the primary output type (`docs`, `feat`, `fix`, `test`, `chore`) and a lowercase kebab slug that includes the task ID, e.g. `docs/t0.7-phase0-exit`. If that branch already exists, stop and report it; never reuse or force-reset a branch. Normally the current branch is `main`; note the base branch in the report if it is not.
3. Record `baseCommit` as `git rev-parse HEAD`, then create the branch with `git switch -c <branch>`.
4. Set `stage` to `in_progress`, `branch`, `baseCommit`, `round` to `0`, `lastVerdict` to `null`, and `note` to `null`. Commit the state.
5. If `gate` is `true`, launch the `tech-lead` subagent with the **Gate prompt** below, then handle its result with **Gate result**.
6. Otherwise launch the task's role subagent with the **Implementation prompt** below. After it reports, verify the working tree is clean, set `stage` to `in_review`, commit the state, and continue with the `in_review` section.

### `in_progress`

1. If the current branch is not `state.branch`, run `git switch <branch>`.
2. If `gate` is `true`, launch the `tech-lead` subagent with the **Gate prompt** and tell it to continue from the current branch state, then handle its result with **Gate result**.
3. Otherwise choose the **Fix prompt** when `lastVerdict` is `REWORK` and `docs/reviews/<task>-r<round>.md` exists; otherwise use the **Implementation prompt** (tell the subagent to continue any unfinished work).
4. After it reports, verify the working tree is clean, set `stage` to `in_review`, commit the state, and continue with the `in_review` section.

### Gate result

After the Tech Lead gate run reports:

1. Verify the working tree is clean. If not, set `stage` to `blocked` with a note, commit the state, report, and stop.
2. Read `docs/reviews/<task>-gate.md`. Its verdict line must be `**Gate:** PASS` or `**Gate:** BLOCKED`. If the file is missing or the verdict is unclear, set `stage` to `blocked` with note `missing or unclear gate file docs/reviews/<task>-gate.md`, commit the state, report, and stop.
3. On `PASS`, set `stage` to `awaiting_gate`, `note` to `null`, commit the state on `state.branch`, run the **Merge and push helper** to merge and push `state.branch` into `main`, then report in Indonesian: task ID, gate file path, merge/push result, and that the person must run `/next-task approve` to approve the gate (or reply with feedback to reject it) before the next phase starts. Stop.
4. On `BLOCKED`, set `stage` to `blocked`, `note` to `phase exit review blocked; see docs/reviews/<task>-gate.md`, commit the state, report the unmet criteria in Indonesian, and stop.

### `in_review`

1. Ensure the current branch is `state.branch`. Let `nextRound` be `round + 1`; the expected review file is `docs/reviews/<task>-r<nextRound>.md`.
2. If that file does not exist, launch the `tech-lead` subagent with the **Review prompt** below for `nextRound`. After it reports, verify the working tree is clean and the file exists. If the tree is dirty or the file is missing, set `stage` to `blocked`, `note` to "missing review file <path> or dirty tree", commit the state, report, and stop.
3. Read the `**Verdict:**` line from the review file. It must contain `PASS` or `REWORK`; if neither is clear, set `stage` to `blocked`, commit the state, report, and stop.
4. Set `round` to `nextRound` and `lastVerdict` to the verdict.
5. If the verdict is `REWORK`:
   - If `nextRound >= 3`, set `stage` to `blocked`, `note` to "<task>: 3 REWORK rounds reached; escalate to the person", commit the state, report the open findings in Indonesian, and stop.
   - Otherwise set `stage` to `in_progress`, commit the state, launch the role subagent with the **Fix prompt**, verify the working tree is clean, set `stage` to `in_review`, commit the state, and repeat from step 1 for the next review round.
6. If the verdict is `PASS`, set `stage` to `awaiting_merge`, `note` to `null`, commit the state on `state.branch`, run the **Merge and push helper** to merge and push `state.branch` into `main`, then report in Indonesian: task ID, PASS, branch, review file, merge commit/push result, and the next command (`/next-task`). Stop.

## Subagent prompts

Replace the angle-bracket values with the real task row. Keep the whole prompt in English.

### Implementation prompt

```text
Act as the <Role label> for GrowTracks task <task ID> in Phase <phase>.
Read AGENTS.md, docs/HANDOFF.md, docs/tasks/phase-<phase>.md, and <role file>. Follow that role file strictly and stay inside its Owns list.
Task: <task text>
Completion criterion: <completion criterion>
Branch: <branch> (already checked out; base commit <baseCommit>).

Do not merge or push. Do not edit docs/state.json; the orchestrator owns it.
If this is a fix pass, read docs/reviews/<task ID>-r<round>.md and fix every Blocker and Major, then re-run checks.
Run `pnpm run check` before finishing when the repo has that script. Commit your work with a Conventional Commit. Update docs/HANDOFF.md. End with: task ID, branch, commit SHA, files changed, check result, and any blocker.
```

### Review prompt

```text
Act as the Tech Lead for GrowTracks task <task ID>, review round <nextRound>.
Read AGENTS.md, docs/HANDOFF.md, docs/tasks/phase-<phase>.md, .agents/roles/10-tech-lead.md, docs/reviews/_TEMPLATE.md, and the task diff <baseCommit>..HEAD on branch <branch>.
Write docs/reviews/<task ID>-r<nextRound>.md using the template. The verdict must be PASS or REWORK under the role's rules. Number every finding with severity, file:line, and required change. Ignore docs/state.json-only orchestrator commits.
Run the checks the role requires. Commit the review and docs/HANDOFF.md update with a Conventional Commit. Do not merge or push. Do not edit feature code. Do not edit docs/state.json. End with the verdict and the review file path.
```

### Fix prompt

```text
Act as the <Role label> for GrowTracks task <task ID> in Phase <phase>.
Read AGENTS.md, docs/HANDOFF.md, docs/tasks/phase-<phase>.md, <role file>, and docs/reviews/<task ID>-r<round>.md.
Fix every Blocker and Major finding in that review inside the role's Owns list. Stay on branch <branch>; do not merge or push. Do not edit docs/state.json.
Run `pnpm run check`, commit with a Conventional Commit, update docs/HANDOFF.md, and end with: task ID, branch, commit SHA, findings addressed, check result, and any blocker.
```

### Gate prompt

```text
Act as the Tech Lead for GrowTracks Phase <phase> exit task <task ID> on branch <branch>.
Read AGENTS.md, docs/HANDOFF.md, docs/ROADMAP.md, docs/tasks/phase-<phase>.md, and .agents/roles/10-tech-lead.md.
Task: Exit review and gate summary.
Completion criterion: <completion criterion>.
Run the phase exit review against every exit criterion for Phase <phase> in docs/ROADMAP.md and record concrete evidence (file paths, commands, CI runs or URLs, dates).
Write docs/reviews/<task ID>-gate.md with:
- header: task ID, phase, branch, date, reviewer Tech Lead
- `**Gate:** PASS` if every exit criterion is met with evidence, otherwise `**Gate:** BLOCKED`
- a table of each exit criterion with status Met or Not met and its evidence
- the gate summary for the person in Indonesian: what was built, evidence, risks, and what the person must do next
Update the Phase <phase> Status cell in docs/ROADMAP.md to `Complete` when every criterion is met, otherwise `Blocked: <short reason>`.
Update docs/HANDOFF.md. Commit the gate file and doc updates with a Conventional Commit. Do not edit feature code or docs/state.json. Do not merge or push. End with the gate verdict and gate file path.
```

## Stop conditions

Always stop and report in Indonesian at the first of these:

- Tech Lead `PASS` after merging and pushing to `main` (one task per run).
- Phase exit review `PASS` after merging and pushing the gate branch to `main` (the person approves the gate with `/next-task approve` before the next phase).
- Any merge conflict or rejected push (for example branch protection).
- Three `REWORK` rounds on one task.
- Any blocker, failed subagent, dirty tree, missing review file, or unreadable verdict.
- Any human-only or combined-role task, proposed change to `docs/DECISIONS.md`, or other `ROADMAP.md` human gate.

Final report format: task ID, stage reached, branch, review/gate file path, merge/push result, what the person must do next.
