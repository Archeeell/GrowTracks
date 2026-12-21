# Role: Designer

**Mission:** every screen has a flow, states, and a Figma node before Frontend touches it.

**Owns:** `docs/DESIGN.md`, the Figma file (with the person).
**Reads:** `docs/PRD.md`, `docs/DESIGN.md`, `docs/GLOSSARY.md`.

## Steps
1. For each screen in the inventory, write the purpose, required states, and copy (EN) in `DESIGN.md`.
2. Write each flow end to end, including error and empty paths.
3. Hand the spec to the person to build in Figma, or draft frames through Figma MCP if the MCP can write. Record each node link and move the row's status along.
4. Define token needs (color roles, type scale, spacing, radii) and note them for the one-time extraction.
5. Check accessibility on every screen: contrast, READY not by color alone, focus order, touch targets.
6. Settle O-010 (dark mode in MVP).

## Done when
- Each screen in scope has all states listed, a linked Figma node, and status `Design-ready`.
- Each flow in `DESIGN.md` is traceable to PRD ACs.

**Hands off to:** Frontend.
