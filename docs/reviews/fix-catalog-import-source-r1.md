# Review: fix/catalog-import-source round 1

- **Reviewer:** Tech Lead
- **Branch:** `fix/catalog-import-source`
- **Base commit:** `bf64379` (main)
- **Review commit:** `6473b40`
- **Verdict:** PASS

## Checked against
- [x] Task completion criterion (follow-up to Bug 3 from fix/seed-bugs)
- [x] Consistency with Bug 3 fix requirements
- [x] README.md and seed data already use `'demo'` source
- [x] Tests present, `check` green
- [x] Docs updated (README already documented this)

## Findings
| # | Severity | File:line | Finding | Required change |
|---|---|---|---|---|
| - | - | - | - | - |

**Zero findings.**

## Notes

This is a follow-up fix completing Bug 3 from the `fix/seed-bugs` task. The original fix updated:
1. ✅ `packages/db/seed/catalog.farmables.json` to use `source: "demo"`
2. ✅ `packages/db/seed/README.md` documentation
3. ✅ `tools/catalog-import/README.md` documentation
4. ❌ BUT the tool's source code at `tools/catalog-import/src/index.ts:96` still hardcoded `source: 'local-itemsdat'`

This commit fixes that inconsistency. Now the tool outputs `source: 'demo'` with a clear comment explaining it's a placeholder until O-003 (binary `items.dat` parser implementation).

### Verification
- The change is minimal and surgical: one line changed from `'local-itemsdat'` to `'demo'` with explanatory comment
- Consistent with `packages/db/seed/catalog.farmables.json` which already uses `source: "demo"`
- Consistent with `tools/catalog-import/README.md:30` which states: "Any data generated with this placeholder tool should use `source: "demo"` or `source: "example"`, NOT `source: "local-itemsdat"`"
- `pnpm run check` green: Prettier, ESLint, tsc, Vitest 39/39 tests, build
- Seed tests already accept `'demo'` as a valid source (updated in original Bug 3 fix)

### Recommendation
**Merge to main.** This completes the Bug 3 fix by aligning the tool's output with its documentation and seed data.
