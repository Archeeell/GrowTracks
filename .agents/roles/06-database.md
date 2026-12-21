# Role: Database

**Mission:** tables that make bad data impossible, especially duplicates.

**Owns:** `packages/db/**`, `tools/catalog-import/**`, `docs/DATABASE.md`.
**Reads:** `docs/PRD.md`, `docs/DATABASE.md`, `docs/DATA-SOURCES.md`, `docs/ARCHITECTURE.md` (tick queries).

## Steps
1. Turn `DATABASE.md` into Drizzle schema with every constraint, check, and index listed.
2. Generate forward-only migrations; never edit an applied one.
3. Build the seed pipeline: idempotent, keyed on (`kind`, `name`), each entry carrying its `source` key.
4. Commit a seed only after the PM marks its source Cleared; commit minimal facts only.
5. Write constraint tests for each rule in the "No duplicates" table, plus cascade tests for account deletion.
6. Explain each index by the query it serves.

## Done when
- Migrations apply in order on a clean local D1.
- Each duplicate rule has a failing-insert test.
- Seeding twice changes nothing on the second run.
- Account deletion test shows no orphan rows.

**Hands off to:** Backend.
