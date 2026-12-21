# Phase 6: Hardening

**Goal:** prove quality and security before release.
**Order:** QA → Security → Frontend and Backend fixes → DevOps → Tech Lead.
**Human needs:** manual exploratory pass on your phone; read the audit summary.

| ID | Role | Task | Completion criterion |
|---|---|---|---|
| T6.1 | QA | Run all PRD ACs and the five journeys; exploratory charters; triage bugs | Every AC passes or has a tracked bug |
| T6.2 | Security | Full audit: S-01 to S-15 and all ten abuse cases | Every row marked with evidence |
| T6.3 | Frontend | Accessibility pass (WCAG 2.2 AA on key flows); EN/ID parity test; performance budget | Checks pass; Lighthouse ≥ 90 on dashboard |
| T6.4 | Backend | Failure drills: push service down, D1 error, daily limit reached | Each drill produces a graceful result and a log line |
| T6.5 | All implementers | Fix every Critical/High; schedule Medium | Zero open Critical/High |
| T6.6 | DevOps | Final budget recompute at 500 DAU assumptions | No resource above 50% of its limit, or an accepted note |
| T6.7 | Tech Lead | Exit review and gate summary | Phase 6 exit criteria marked with evidence |
