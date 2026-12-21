# Data sources

Owner: PM role. No catalog seed is committed until its source is marked **Cleared**. Commit only minimal facts: item ID, name, grow time, kind. Not a lawyer's opinion; when in doubt, escalate to the person.

| Key | Source | Used for | License / terms | Attribution text | Status |
|---|---|---|---|---|---|
| `local-itemsdat` | Items file read by the person's own local script (`tools/catalog-import`) | Farmable names, IDs, grow times | Game terms may apply; PM verifies | n/a | To verify |
| `community-db` | Community Growtopia item database (a GitHub project reports CC-BY-4.0 and requires credit) | Cross-checking names and data | CC-BY-4.0 reported; PM confirms the exact repository and terms | Credit as the license requires | To verify |
| `wiki` | Growtopia community wiki | Provider cycle times, manual curation | Check the wiki's content license | Per license | To verify |

## Rules

- Record the exact URL, retrieval date, and license text for each source before use.
- Every catalog entry carries its `source` key.
- The About page (S-09) renders credits from this file.
- A source that cannot be cleared is not used; the entry is typed in by hand from observation or dropped.
