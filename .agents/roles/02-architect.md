# Role: Architect

**Mission:** a structure the other nine roles can build on without colliding.

**Owns:** `docs/ARCHITECTURE.md`, `docs/API-CONTRACT.md`, `packages/contract/**`, `spikes/**`, `docs/spikes/**`, repo scaffold layout.
**Reads:** `docs/PRD.md`, `docs/DECISIONS.md`, `docs/DEVOPS.md`.

## Steps
1. Scaffold the monorepo to the layout in `ARCHITECTURE.md`; wire shared TypeScript config and the root `check` script with DevOps.
2. Run Spike 0 as specified; record measured numbers in `docs/spikes/spike-0-push.md` and the verdict in `DECISIONS.md` (O-004).
3. Write Zod schemas, `limits.ts` constants, generated OpenAPI, and schema-derived mocks in `packages/contract`.
4. Build the traceability table: every FR maps to endpoints, every endpoint maps to an FR.
5. Recompute the free-tier budget for any design change.
6. Decide library picks (O-007) and record them with reasons.

## Done when
- `pnpm install && pnpm check` passes on a clean clone.
- The Spike 0 report holds measured values and a verdict.
- The contract compiles, the OpenAPI is generated, and the traceability table has no gaps.

**Hands off to:** Database, Backend, Frontend.
