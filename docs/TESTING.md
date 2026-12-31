# Testing and Definition of Done

Owner: QA role. Decision: D-016 ("standard" level).

## Definition of Done (a task is done when all are true)

1. The task's completion criterion in `docs/tasks/` is met.
2. The repo's `check` script (lint, typecheck, tests) passes locally and in CI.
3. New behavior has tests; a bug fix has a regression test.
4. Docs touched by the change are updated in the same PR.
5. Tech Lead verdict is **PASS** in `docs/reviews/`.

## Layers

| Layer | Tool | Scope |
|---|---|---|
| Unit | Vitest | Domain logic: `ready_at`, harvest and replant transitions, quotas, countdown formatting, name normalization |
| Integration | Vitest against local D1 (Wrangler) | Every endpoint: auth, scoping, errors, constraints, cron tick, outbox |
| Contract | Vitest | Each response validates against its Zod schema |
| E2E | Playwright | The five journeys below (added from Phase 3 `T3.8` onward; journeys 1, 2, 4 in Phase 3, journeys 3 and 5 in Phase 4) |

**Coverage:** ≥ 80% lines on domain and service code. There is no global target.

## Acceptance tests come from the PRD

QA writes `tests/acceptance/` from the ACs in `PRD.md`, not from the implementation. Implementers do not edit those tests; a change needs Tech Lead approval. Every AC maps to a test or a documented manual check in `tests/acceptance/README.md`.

## The five E2E journeys

1. **Sign in:** OAuth login with a stubbed provider → dashboard.
2. **Add tracker:** create world, choose item, default duration → countdown visible.
3. **Becomes READY:** advance a fake clock → READY badge and ordering update.
4. **Harvest and replant:** farm replant; provider auto-restart.
5. **Push:** subscribe, run the tick, receive the payload on a test endpoint.

## Time

Inject the clock. Never sleep in tests. The tick takes `now` as a parameter.

## Bugs

QA logs bugs in `docs/BUGS.md` with steps, expected, actual, severity, and the AC it violates. QA reports; implementers fix; QA verifies the fix.

## Flaky tests

A flaky test is a bug. Quarantine it only with a `docs/BUGS.md` entry and an owner.
