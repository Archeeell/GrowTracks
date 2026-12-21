# Phase 0: Foundation and Spike

**Goal:** a working scaffold and proof that push works on the free plan.
**Order:** PM → DevOps ∥ Architect → Security → Tech Lead.
**Human needs first:** public GitHub repo, free Cloudflare account, Wrangler logged in.

| ID | Role | Task | Completion criterion |
|---|---|---|---|
| T0.1 | PM | Resolve O-001, O-002, O-008 from primary sources; draft `DATA-SOURCES.md` entries | Each has a decision with a source in `DECISIONS.md` |
| T0.2 | Architect | Scaffold monorepo per `ARCHITECTURE.md`; shared TS config, lint, format, test runner, root `check` script | `pnpm install && pnpm check` passes on a clean clone |
| T0.3 | DevOps | CI workflow, Wrangler stubs, `.dev.vars` handling, secret scan; investigate staging (O-005) | CI green on a PR; O-005 decided |
| T0.4 | Architect | **Spike 0** in `spikes/push/` per `ARCHITECTURE.md` section 6 | `docs/spikes/spike-0-push.md` has the measurement table filled and a verdict |
| T0.5 | Architect | Update `ARCHITECTURE.md` with the verdict; re-verify and date-stamp the free-tier table; settle O-004 and O-007 | Table dated; O-004 and O-007 closed |
| T0.6 | Security | Review scaffold and CI (secret scanning, audit, headers plan) | Findings recorded; no open Critical/High |
| T0.7 | Tech Lead | Exit review and gate summary | Every Phase 0 exit criterion in `ROADMAP.md` marked with evidence |
