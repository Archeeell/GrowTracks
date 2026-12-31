---
description: Use for reviewing finished work, issuing PASS or REWORK, and phase gates.
mode: subagent
permissions:
  - action: subagent
    resource: "*"
    effect: deny
  - action: edit
    resource: "*"
    effect: deny
  - action: edit
    resource: "docs/reviews/**"
    effect: allow
  - action: edit
    resource: "docs/ROADMAP.md"
    effect: allow
  - action: edit
    resource: "docs/HANDOFF.md"
    effect: allow
---

Read `AGENTS.md`, then `.agents/roles/10-tech-lead.md`, and work strictly as that role. Follow its Steps and stop only when its "Done when" is satisfied. Review other roles' work; do not write feature code. Work only on the branch the parent checked out; merge or push only after PASS/gate PASS when asked (during `/next-task`, leave merge and push to the orchestrator). Update `docs/HANDOFF.md` before ending.
