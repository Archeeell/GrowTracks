# Review: fix-ci-e2e-job round 1

- **Reviewer:** Tech Lead
- **Branch / PR:** `fix/ci-e2e-job` (`407f067`, `7409031`), branched from `docs/t0.6-security-review` at `8fccb44` (`docs/t0.6-security-review` has since been merged locally into `main` at `c761235` including `c1e7bf6` + `13660e7`, not yet pushed to `origin/main`)
- **Verdict:** PASS

## Checked against
- [x] Task completion criterion (T0.6 finding **L-2**: remove broken `e2e` job with no Playwright / `test:e2e`, keep other jobs and unrelated T0.6 findings untouched, align E2E schedule docs, keep `T0.7` as next task)
- [x] PRD acceptance criteria (no product behavior or PRD AC changed; E2E schedule remains aligned with `docs/ROADMAP.md:21-22,24`)
- [x] Contract and `API-CONTRACT.md` rules (`packages/contract` untouched)
- [x] `SECURITY.md` baseline rows touched (`check` including `pnpm audit --audit-level=high` and `secret-scan` Gitleaks job completely untouched; unrelated T0.6 findings M-1, M-2, M-3, L-1, L-3, L-4, L-5 preserved)
- [x] Tests present, `check` green locally (`pnpm run check`: Prettier, ESLint, `tsc` across all 5 workspaces, Vitest 1 file / 4 tests, build — all passed; `.github/workflows/ci.yml` validated with Python `yaml.safe_load`, no tabs, LF endings, trailing newline)
- [x] Docs updated (`docs/DEVOPS.md`, `docs/TESTING.md`, `docs/tasks/phase-2.md`, `docs/tasks/phase-3.md`, `docs/HANDOFF.md`)

## Findings
| # | Severity | File:line | Finding | Required change |
|---|---|---|---|---|
| 1 | Minor | `docs/HANDOFF.md:108` | Minor wording drift: says `re-add when E2E tests are added` without naming Phase 3 (`T3.8`) or the valid trigger replacement (unlike lines 20 and 102 which are explicit). | Non-blocking; optionally align to match line 102 during rebase/reconciliation. |
| 2 | Minor | `docs/DEVOPS.md:32` | Mentions re-adding the `e2e` job "to run on PRs touching `apps/` and always at phase exits", but does not explicitly preserve the `[phase-exit]` title convention (removed with `.github/workflows/ci.yml:66`) or note that the `e2e` job must also watch `tests/e2e/` / `packages/`. | Non-blocking; when restoring `e2e` in Phase 3 (`T3.8`), confirm the trigger covers `apps/**`, `packages/**`, `tests/e2e/**`, and phase-exit PRs. |
| 3 | Minor | `docs/HANDOFF.md` (git stacking) | Branch `fix/ci-e2e-job` branches from `8fccb44`, while `docs/t0.6-security-review` (`c1e7bf6` + `13660e7`) has since been merged locally into `main` at `c761235`. Merging `fix/ci-e2e-job` into `main` will cause an expected conflict in `docs/HANDOFF.md` (`Current state`, `Next task`, `Done since the last gate`). | Non-blocking for PASS; **before merge**, rebase `fix/ci-e2e-job` onto `main` (`c761235`) and reconcile `docs/HANDOFF.md` so `docs/reviews/T0.6-r1.md`, M-2 resolution, and T0.6 minor fixes are preserved alongside `docs/reviews/fix-ci-e2e-job-r1.md`. |

## Verification details
1. **CI diff scope (`.github/workflows/ci.yml`):** `git diff 8fccb44..fix/ci-e2e-job -- .github/workflows/ci.yml` confirms only lines 59–89 (the `e2e` job) were removed. `check` (6 steps, including `pnpm audit --audit-level=high`) and `secret-scan` (2 steps, SHA-pinned `gitleaks/gitleaks-action@44c470...`) are byte-for-byte unchanged. Confirmed across all 6 `package.json` files (`root`, `apps/web`, `apps/api`, `packages/contract`, `packages/db`, `tools/catalog-import`) that no Playwright dependency and no `test:e2e` script exist.
2. **YAML validity:** `python -c "import yaml; ..."` parsed `.github/workflows/ci.yml` cleanly (`jobs: ['check', 'secret-scan']`, `check_steps: 6`, `secret_scan_steps: 2`). Note: PyYAML parses the YAML 1.1 key `on:` as boolean `True`; GitHub Actions expects `on:`. File uses spaces only (`has tabs: false`), LF line endings (`CRLF count: 0`), 59 lines, trailing newline present.
3. **Leftover references check:**
   - `grep "pull_request\.files" docs/`: only historical findings in `docs/reviews/T0.3-r1.md:22` and `docs/reviews/T0.6-security.md:75`, plus the explanatory history lines in `docs/HANDOFF.md:19-20,108`. Zero active workflow or doc instructions recommend it.
   - `tests/e2e/README.md:1` already says Phase 3+ (QA role); no conflict.
   - Zero conflicting Phase 2 Playwright E2E expectations remain across `docs/`.
4. **Cross-doc consistency:**
   - `docs/DEVOPS.md:32` — defers Playwright E2E to Phase 3 (`T3.8`, `tests/e2e/`) with explicit valid-trigger options. Consistent with `docs/ROADMAP.md:21`.
   - `docs/TESTING.md:20` — Playwright E2E added from Phase 3 `T3.8` onward (journeys 1, 2, 4 in Phase 3; 3 and 5 in Phase 4). Consistent with `docs/DECISIONS.md:24` (`D-016`), `docs/ROADMAP.md:21-22,24`, and `docs/tasks/phase-4.md:14` (`T4.6`).
   - `docs/tasks/phase-2.md:17` (`T2.9`) — scoped to acceptance, contract, and integration tests covering API flows for journeys 1, 2, 4; notes Playwright E2E starts in Phase 3 `T3.8`. Consistent with `docs/ROADMAP.md:20`.
   - `docs/tasks/phase-3.md:16` (`T3.8`) — Playwright E2E journeys 1, 2, 4 on the real UI, explicitly assigning DevOps to re-add the CI `e2e` job; completion criterion updated to `Journeys green in CI; no open a11y Blocker`. Consistent with `docs/ROADMAP.md:21`.
   - `docs/HANDOFF.md:14` — `T0.7 (Tech Lead)` remains the next task after review/merge.
5. **Tracking restoration of `e2e` CI job:** Clearly tracked in `docs/HANDOFF.md:9,20,24,102` (Phase 3 `T3.8`, valid trigger options named: `paths:` filter, `git diff --name-only`, or SHA-pinned `dorny/paths-filter`).
6. **Git hygiene:**
   - Branch base verified: `git merge-base docs/t0.6-security-review fix/ci-e2e-job` = `8fccb44ad93a6ff7f15846e6a4fb7ea14747a6e8`.
   - Commit messages follow Conventional Commits:
     - `407f067 fix(ci): remove broken e2e job until Playwright tests exist`
     - `7409031 docs: align E2E schedule across DevOps, testing, and phase docs`
   - Note: `docs/t0.6-security-review` (`c1e7bf6` + `13660e7`) was **already merged locally** into `main` at `c761235` (ahead of `origin/main` at `2065536`) while this review ran, and `fix/ci-e2e-job` remains branched from `8fccb44`.

## Notes
- **Note on diff command:** The review prompt cited `docs/t0.6-security-review..fix/ci-e2e-job`; because `docs/t0.6-security-review` moved forward (`c1e7bf6`, `13660e7`) and was merged into local `main` (`c761235`), the exact two-commit diff of this branch is `8fccb44..fix/ci-e2e-job` (6 files changed: `.github/workflows/ci.yml`, `docs/DEVOPS.md`, `docs/HANDOFF.md`, `docs/TESTING.md`, `docs/tasks/phase-2.md`, `docs/tasks/phase-3.md`).
- **0 Blockers, 0 Majors, 3 Minors** (all non-blocking).
- **Merge gate:** Do **not** merge without user approval. When approved: rebase `fix/ci-e2e-job` onto `main` (`c761235`), resolving the expected `docs/HANDOFF.md` conflict while keeping `T0.6-r1.md`, M-2 resolution, T0.6 minor fixes, and `fix-ci-e2e-job-r1.md`, then merge `fix/ci-e2e-job` → `main`.
