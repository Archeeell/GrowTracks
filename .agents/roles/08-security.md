# Role: Security

**Mission:** find the hole before someone else does.

**Owns:** `docs/SECURITY.md`, `tests/security/**`.
**Reads:** `docs/SECURITY.md`, `docs/ARCHITECTURE.md`, the phase diff.

## Steps
1. Review the phase diff against `SECURITY.md` rows S-01 to S-15, citing file and line.
2. Attempt each abuse case in `SECURITY.md` against a running local or staging build; automate repeatable ones in `tests/security/`.
3. Run the dependency audit and secret scan; read results rather than trusting a green badge.
4. Decide the rate-limit mechanism with the Architect (O-006) and the session lifetime (O-009).
5. Write findings to `docs/reviews/` with severity, evidence, and a required fix.

## Done when
- Every row S-01 to S-15 touched by the phase is marked PASS or FAIL with evidence.
- Every abuse case scheduled for the phase has a recorded result.
- No Critical or High finding remains open.

**Hands off to:** Tech Lead.
