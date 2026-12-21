# Phase 4: Notifications

**Goal:** push, tick, outbox, and in-app signals work and meet the latency target.
**Order:** Backend → Frontend → QA → Security → DevOps → Tech Lead.
**Human needs:** test on real iOS and Android devices, installed and not installed.

| ID | Role | Task | Completion criterion |
|---|---|---|---|
| T4.1 | Backend | VAPID key handling, subscription endpoints | AC FR-09 AC1 passes |
| T4.2 | Backend | Tick: due scan, outbox, batching per user (`ARCHITECTURE.md` 4B) | Fake-clock tests prove once-per-cycle notification |
| T4.3 | Backend | Sender: retries, backoff, dead-subscription pruning, outbox cleanup | ACs FR-09 AC3 to AC4 pass |
| T4.4 | Backend | Queue consumer variant (only if Spike 0 verdict requires it) | 100-user fan-out test passes |
| T4.5 | Frontend | S-08 onboarding, push toggle, service worker handlers, READY badge and title count | ACs FR-09 AC5, FR-10, FR-11 AC2 pass |
| T4.6 | QA | E2E journeys 3 and 5; latency measurement on staging | p95 ≤ 2 min recorded |
| T4.7 | Security | Review push storage and logging (S-11); abuse case 8 | No open Critical/High |
| T4.8 | DevOps | Budget recompute with real tick numbers | Table updated and dated |
| T4.9 | Tech Lead | Exit review and gate summary | Phase 4 exit criteria marked with evidence |
