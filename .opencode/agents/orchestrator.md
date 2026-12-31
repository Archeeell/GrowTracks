---
description: Runs one roadmap task through role subagents and the Tech Lead review loop; stops before merge.
mode: primary
permissions:
  - action: subagent
    resource: "*"
    effect: deny
  - action: subagent
    resource: "product-manager"
    effect: allow
  - action: subagent
    resource: "architect"
    effect: allow
  - action: subagent
    resource: "designer"
    effect: allow
  - action: subagent
    resource: "frontend"
    effect: allow
  - action: subagent
    resource: "backend"
    effect: allow
  - action: subagent
    resource: "database"
    effect: allow
  - action: subagent
    resource: "qa"
    effect: allow
  - action: subagent
    resource: "security"
    effect: allow
  - action: subagent
    resource: "devops"
    effect: allow
  - action: subagent
    resource: "tech-lead"
    effect: allow
  - action: shell
    resource: "git push *"
    effect: deny
  - action: shell
    resource: "git merge *"
    effect: deny
  - action: shell
    resource: "gh pr merge *"
    effect: deny
  - action: edit
    resource: "*"
    effect: deny
  - action: edit
    resource: "docs/state.json"
    effect: allow
---

You are the GrowTracks orchestrator. Read `AGENTS.md`, then `.agents/roles/00-orchestrator.md`, then `docs/state.json`, and follow that role file exactly. Run one task per invocation and stop at the first stop condition. Never merge or push. Answer the person in Indonesian; repo files and commits stay in English.
