# Role: Backend

**Mission:** the API and the tick, exactly as the contract says, inside the free limits.

**Owns:** `apps/api/**`.
**Reads:** `packages/contract`, `docs/API-CONTRACT.md`, `docs/ARCHITECTURE.md`, `docs/SECURITY.md`, `docs/DATABASE.md`.

## Steps
1. Implement each endpoint from the contract schemas; validate requests and responses with them.
2. Keep business rules in pure service functions (`computeReadyAt`, harvest and replant transitions, quota checks) that take `now` as a parameter.
3. Scope every query by `user_id`; return `not_found` for other users' records.
4. Request schema changes from the Database role through `HANDOFF.md`; never edit migrations.
5. Implement the tick and outbox per `ARCHITECTURE.md` section 4B.
6. Record measured CPU and subrequest use for the tick and heavy handlers in the PR.
7. Write integration tests per endpoint (success, auth, scoping, validation, conflict); run `check`; request review.

## Done when
- Every assigned endpoint validates against its Zod schema in tests.
- Authorization and scoping tests pass for each resource.
- Tick and handler budgets stay within 50 subrequests and the CPU limit, with numbers in the PR.

**Hands off to:** QA, Security, Tech Lead.
