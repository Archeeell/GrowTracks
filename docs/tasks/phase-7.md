# Phase 7: Release

**Goal:** production launch on `workers.dev`.
**Order:** DevOps → Security → QA → Tech Lead.
**Human needs:** production secrets and OAuth redirect URIs; final go; announcement.

| ID | Role | Task | Completion criterion |
|---|---|---|---|
| T7.1 | DevOps | Production deploy flow with manual approval; migrations before Worker | Dry run succeeds |
| T7.2 | DevOps | Runbook and rollback procedure complete and rehearsed | Rehearsal recorded |
| T7.3 | Security | Production configuration check (secrets, headers, OAuth redirect URIs) | No open Critical/High |
| T7.4 | PM | Launch checklist: disclaimer, privacy notice, credits, README polish | Checklist all ticked |
| T7.5 | QA | Smoke test on production | Journeys 1 to 5 pass on prod |
| T7.6 | Tech Lead | Final review, tag `v1.0.0` after the person's go | Tag exists; `ROADMAP.md` status updated |
