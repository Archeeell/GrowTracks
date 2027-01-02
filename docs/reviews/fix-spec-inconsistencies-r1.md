# Review: fix-spec-inconsistencies round 1

- **Reviewer:** Tech Lead
- **Branch / PR:** `fix/spec-inconsistencies` (commits `bc2aa05`, `5803dd6`)
- **Base commit:** `c16314a` (main)
- **Verdict:** PASS

## Checked against

- [x] Task completion criterion: 4 critical specification and configuration inconsistencies resolved
- [x] Cross-document consistency (DATABASE.md, limits.ts, T0.6-security.md, T1.3 follow-up note)
- [x] JSONC syntax validity in wrangler.jsonc
- [x] Privacy notice accuracy against actual stored data
- [x] Phase 1 task list completeness
- [x] `pnpm run check` green (39/39 tests)

## Findings

| # | Severity | File:line | Finding | Required change |
|---|---|---|---|---|
| - | - | - | No findings | - |

## Notes

### Fix 1: S-09 Privacy Text Completeness ✓
- **File:** `docs/DESIGN.md:482`
- **Change:** Updated privacy notice from incomplete "only your provider ID, display name, and optional avatar URL... Push notification subscriptions" to comprehensive "your profile data (provider ID, display name, and optional avatar URL from Discord or Google), your worlds, your trackers, and push notification subscriptions".
- **Verification:** Cross-checked against `docs/DATABASE.md` tables—all user-facing stored data now accurately listed (`users`, `worlds`, `trackers`, `push_subscriptions`). Technical implementation details (`oauth_identities`, `sessions`, `notification_outbox`) appropriately omitted for end-user clarity.
- **Status:** Accurate and complete.

### Fix 2: S-10 Source Field Max Length Alignment ✓
- **File:** `docs/DESIGN.md:503`
- **Change:** Corrected admin catalog form "Source" field from "max 100 chars" to "max 64 chars".
- **Verification:** Matches `CATALOG_SOURCE_MAX_LENGTH = 64` in `packages/contract/src/limits.ts:34`.
- **Status:** Contract-compliant.

### Fix 3: wrangler.jsonc migrations_dir Configuration ✓
- **File:** `apps/api/wrangler.jsonc` (lines 24, 64, 93, 120)
- **Change:** Added `"migrations_dir": "../../packages/db/migrations"` to all four `d1_databases` entries (top-level local, dev, staging, production environments).
- **Verification:** 
  - Addresses T1.3 follow-up note at `docs/HANDOFF.md:139` (Database role explicitly noted this as Backend/DevOps responsibility).
  - Relative path `../../packages/db/migrations` from `apps/api/` correctly resolves to `packages/db/migrations/`.
  - JSONC syntax valid (trailing commas permitted before closing braces).
- **Status:** Configuration complete for D1 migration execution from `apps/api` context.

### Fix 4: M-1 Gitleaks Task Addition to Phase 1 ✓
- **File:** `docs/tasks/phase-1.md` (lines 17-18)
- **Change:** Added T1.9 DevOps task "Upgrade gitleaks-action to current release and add `.gitleaks.toml` (M-1 from T0.6)" with completion criterion "Gitleaks v8.2x+ running; custom rules added; full-history scan completed". Renumbered original T1.9 (Tech Lead exit review) to T1.10.
- **Verification:** 
  - M-1 Medium finding exists at `docs/reviews/T0.6-security.md:71` with explicit Phase 1 DevOps assignment.
  - Finding was indeed missing from `docs/tasks/phase-1.md` prior to this fix.
  - Exit review task (T1.10) correctly remains as final Phase 1 task.
- **Status:** Phase 1 task list now complete with all T0.6 Phase 1 carry-forwards tracked.

### Verification Evidence
- **`pnpm run check`:** ✓ Green (Prettier, ESLint, tsc, Vitest 4/4 files & 39/39 tests, build).
- **Cross-document consistency:** All 4 fixes verified against authority documents with zero drift.
- **Scope discipline:** Changes limited to specification/config consistency; no code, contract, or behavior changes.
- **HANDOFF.md:** Updated with detailed fix summary and evidence (commit `5803dd6`).

### Non-Issues Confirmed
- No `CHANGELOG.md` entry required—doc-only fixes plus one config-only change (wrangler.jsonc) with no user/API-facing impact.
- `oauth_identities`, `sessions`, `notification_outbox` tables appropriately omitted from S-09 privacy text (technical implementation details, not user-facing stored content).

## Verdict

**PASS** — All 4 specification and configuration inconsistencies resolved correctly with evidence from authority documents. Zero Blockers, zero Majors, zero Minors. Ready to merge into `main`.

---

**Next:** After merge, proceed to T1.7 (Designer + person): Build Figma screens for priority flows (S-01, S-02, S-03), link Figma node IDs in `docs/DESIGN.md` screen inventory table, extract token specifications from Figma to `apps/web/src/styles/tokens.css`. Completion criterion: "Priority screens (S-01, S-02, S-03) `Design-ready`".
