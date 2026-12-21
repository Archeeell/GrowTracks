@AGENTS.md

## Claude Code specifics

- `.claude/agents/` holds thin wrappers. The role files in `.agents/roles/` are the source of truth.
- Run one role per session. To switch roles, start a new session or invoke the matching subagent.
- Figma MCP: fetch only the node linked for the current screen in `docs/DESIGN.md`. Whole-file reads burn tokens.
- opencode may run the next session. Leave `docs/HANDOFF.md` complete enough to resume cold.
