# Review: fix/seed-bugs round 1

- **Reviewer:** Tech Lead
- **Branch:** `fix/seed-bugs` (commits `7a0bb5f`, `d8a675c`)
- **Base:** `main` at `ba908c1`
- **Verdict:** PASS

## Checked against

- [x] Task completion criterion (seed runs twice idempotent, IDs valid 26-char ULIDs, tests verify ULID validity, `check` green)
- [x] Contract ULID format compliance (`UlidSchema` validation)
- [x] DATA-SOURCES.md compliance (demo data appropriately labeled)
- [x] Tests present, `pnpm run check` green (39/39 tests pass)
- [x] Database role scope (`packages/db/**`, `tools/catalog-import/**`)
- [x] Docs updated (seed/README.md, catalog-import/README.md, HANDOFF.md)

## Summary

All 3 critical seed bugs resolved correctly:

1. **Bug 1 (BLOCKER) — Invalid seed IDs:** Installed `ulid@3.0.2` (MIT license verified), replaced broken 19-character `generateId()` with proper `ulid()` function generating spec-compliant 26-character ULIDs that pass contract `UlidSchema` validation. Added 2 comprehensive ULID validation tests verifying length, Crockford Base32 format (`^[0-9A-HJKMNP-TV-Z]{26}$`), and uniqueness across 100 calls.

2. **Bug 2 — ENOENT crash:** Added `mkdirSync(wranglerDir, { recursive: true })` before `writeFileSync` to safely create `.wrangler/` directory. Implementation is safe when folder already exists.

3. **Bug 3 — Misleading demo labels:** Changed `source: "local-itemsdat"` to `source: "demo"` in all 3 placeholder items in `catalog.farmables.json`. Added `packages/db/seed/README.md` clearly documenting demo data status and referencing O-003. Updated `tools/catalog-import/README.md` with "PLACEHOLDER ONLY" warning and clarification that tool doesn't parse binary items.dat format. Updated seed tests to accept `'demo'` as valid source alongside `'local-itemsdat'` and `'wiki'`.

**Verification performed:**
- License check: `ulid@3.0.2` is MIT (npm registry verified)
- Repository: `git+https://github.com/ulid/javascript.git` (official ULID implementation)
- Completion criterion met per HANDOFF.md: first seed 4 items inserted, second seed 0 inserted (idempotent via `INSERT OR IGNORE`), all IDs 26-char valid ULIDs, `pnpm run check` green (Prettier, ESLint, tsc, Vitest 39/39 tests)
- Conventional Commits format: ✅ `fix(db): fix 3 critical seed bugs blocking Phase 1`
- Scope compliance: all changes within Database role ownership (`packages/db/**`, `tools/catalog-import/**`, `docs/HANDOFF.md`)

## Findings

**None.** Zero Blockers, zero Majors, zero Minors.

## Notes

### Implementation Quality

**Excellent work.** The implementation is clean, complete, and well-tested:

1. **ULID integration:** Proper use of established library (`ulid@3.0.2`, 4KB, MIT, official implementation) instead of custom ID generation. The `ulid()` function is used idiomatically with no configuration needed—defaults generate lexicographically sortable, monotonic, 26-character ULIDs with timestamp and randomness components.

2. **Comprehensive testing:** Added 2 ULID validation tests covering:
   - Format validation (26 chars, Crockford Base32 alphabet excluding I, L, O, U)
   - Timestamp portion format (first 10 chars)
   - Uniqueness across 100 generated IDs
   - Tests import `ulid` dynamically to mirror runtime behavior

3. **Clear documentation:** The new `packages/db/seed/README.md` provides excellent context with clear "DEMO DATA" heading, explanation of placeholder status, O-003 reference, and listing of current demo items. The updated `tools/catalog-import/README.md` adds "PLACEHOLDER ONLY" warning and usage note about `source: "demo"` labeling.

4. **Appropriate demo labeling:** Using `source: "demo"` for placeholder test data is the correct approach. DATA-SOURCES.md documents production data sources (`local-itemsdat`, `wiki`, `community-db`) with licensing/attribution, while demo data is appropriately documented in the seed/README.md file where it lives. The separation is intentional and correct—demo/test data doesn't need Cleared status since it's explicitly not production data.

5. **Safe directory creation:** `mkdirSync(wranglerDir, { recursive: true })` is the idiomatic Node.js approach—creates parent directories if needed, no-ops silently if already exists.

### Verification Evidence

- `pnpm run check` output shows: Prettier ✓, ESLint ✓, tsc ✓, Vitest 4/4 files 39/39 tests ✓, build ✓
- Git history clean: 2 commits, both following Conventional Commits
- Diff scope: 8 files (7 owned by Database role, 1 shared `pnpm-lock.yaml` for dependency)
- Test coverage: existing 37 tests + 2 new ULID tests = 39 total
- No regression: idempotent seed behavior preserved via `INSERT OR IGNORE`

### Merge Recommendation

**Ready to merge into `main`.** All completion criteria met, zero findings, excellent implementation quality. After merge, the Database role can proceed with future seed pipeline work on a solid ULID foundation.

---

**Tech Lead verdict:** PASS — merge approved.
