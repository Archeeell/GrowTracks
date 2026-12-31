@AGENTS.md

## Claude Code specifics

- `.claude/agents/` holds thin wrappers. The role files in `.agents/roles/` are the source of truth.
- Run one role per session. To switch roles, start a new session or invoke the matching subagent.
- Level 1 orchestrator: start `claude --agent orchestrator`, then run `/next-task` (or run `/next-task` in a session and it loads the orchestrator role). `/next-task approve` accepts a human-approved phase gate. It runs one task per invocation and merges/pushes to `main` after Tech Lead `PASS` (or gate `PASS`); only the orchestrator and Tech Lead may merge or push (after PASS; never force-push). Other role wrappers cannot launch subagents, merge, or push.
- Figma MCP: fetch only the node linked for the current screen in `docs/DESIGN.md`. Whole-file reads burn tokens.
- opencode may run the next session. Leave `docs/HANDOFF.md` complete enough to resume cold.
