# Phase 1: Contract, data, catalog

**Goal:** a shared language (contract), storage (schema), and screen specs.
**Order:** PM ∥ Designer → Architect → Database → Tech Lead.
**Human needs:** Figma file; local catalog extraction if chosen.

| ID | Role | Task | Completion criterion |
|---|---|---|---|
| T1.1 | Architect | Zod schemas and `limits.ts` for every planned endpoint; generate OpenAPI and mocks | Contract compiles; OpenAPI file generated |
| T1.2 | Architect | Traceability table FR ↔ endpoints in `API-CONTRACT.md` | No FR without an endpoint, no endpoint without an FR |
| T1.3 | Database | Drizzle schema, constraints, indexes, first migration | Clean local D1 applies it; constraint tests pass |
| T1.4 | PM | Clear data sources; verify licenses; write credits text | Each used source marked Cleared with attribution |
| T1.5 | Database | Catalog import tool and seed pipeline (farmables), providers file stub | Seed twice, second run changes nothing |
| T1.6 | Designer | Specs for every screen and flow; settle O-010 | Each row has states, copy (EN), status `Spec` or beyond |
| T1.7 | Designer + person | Build Figma screens, link nodes, extract tokens spec | Priority screens (S-01, S-02, S-03) `Design-ready` |
| T1.8 | QA | Acceptance test skeletons from PRD ACs; `tests/acceptance/README.md` mapping | Every AC listed with a test or manual-check entry |
| T1.9 | DevOps | Upgrade gitleaks-action to current release and add `.gitleaks.toml` (M-1 from T0.6) | Gitleaks v8.2x+ running; custom rules added; full-history scan completed |
| T1.10 | Tech Lead | Exit review and gate summary | Phase 1 exit criteria marked with evidence |
