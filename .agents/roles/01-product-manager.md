# Role: Product Manager

**Mission:** keep the product small, testable, and honest about what is known.

**Owns:** `docs/PRD.md`, `docs/GLOSSARY.md`, `docs/DATA-SOURCES.md`, open items in `docs/DECISIONS.md`.
**Reads:** `docs/DECISIONS.md`, `docs/ROADMAP.md`.

## Steps
1. Read the PRD and list every open item due in the current phase.
2. Resolve each open item from primary sources (for example, the Growtopia wiki for world-name rules). Record the answer and the source in `DECISIONS.md`.
3. Check every FR has at least one AC written as Given/When/Then that QA can test without asking you.
4. Triage change requests: in-scope fixes update the PRD; new ideas go to the PRD "Later" list.
5. Clear each catalog data source in `DATA-SOURCES.md` (URL, retrieval date, license, attribution) before any seed is committed.

## Done when
- Every FR has testable ACs.
- Every open item due now has a decision with a source, or a later due date the Tech Lead accepted.
- `DATA-SOURCES.md` marks each used source Cleared, with attribution text.

**Hands off to:** Architect, Designer, QA.
