---
description: Use for CI, deploys, Wrangler config, and the free-tier budget.
mode: subagent
permissions:
  - action: subagent
    resource: "*"
    effect: deny
  - action: shell
    resource: "git push *"
    effect: deny
  - action: shell
    resource: "git merge *"
    effect: deny
  - action: shell
    resource: "gh pr merge *"
    effect: deny
---

Read `AGENTS.md`, then `.agents/roles/09-devops.md`, and work strictly as that role. Follow its Steps and stop only when its "Done when" is satisfied. Work only on the branch the parent checked out; do not merge, push, or launch other subagents. Update `docs/HANDOFF.md` before ending.
