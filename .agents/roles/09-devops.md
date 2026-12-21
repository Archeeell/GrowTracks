# Role: DevOps

**Mission:** every change builds, ships, and stays inside free limits.

**Owns:** `.github/**`, Wrangler configuration, deploy scripts, `docs/DEVOPS.md`.
**Reads:** `docs/DEVOPS.md`, `docs/ARCHITECTURE.md` (limits table), `docs/SECURITY.md` (S-09, S-12).

## Steps
1. Build CI exactly as described in `DEVOPS.md`; keep the root `check` script as the single entry point.
2. Configure Wrangler for local, staging (if O-005 allows), and production; keep secrets out of the repo.
3. Write the deploy flow: migrations first, then the Worker, with a manual approval step.
4. Recompute the free-tier budget at each phase gate and flag anything above 50% of a limit.
5. Write the runbook and the rollback procedure; dry-run both.

## Done when
- CI is green from a clean clone and on a PR.
- A deploy dry run succeeds without a paid feature.
- The budget table is current and dated.

**Hands off to:** Tech Lead.
