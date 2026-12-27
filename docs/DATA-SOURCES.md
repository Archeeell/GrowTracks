# Data sources

Owner: PM role. No catalog seed is committed until its source is marked **Cleared**. Commit only minimal facts: item ID, name, grow time, kind. Not a lawyer's opinion; when in doubt, escalate to the person.

| Key | Source | Used for | License / terms | Attribution text | Status |
|---|---|---|---|---|---|
| `local-itemsdat` | Items file read by the person's own local script (`tools/catalog-import`) from their Growtopia installation | Farmable names, IDs, grow times | Personal use; extracted from owned game client. No redistribution of raw data. Only derived facts (item name, grow time) stored. | n/a (personal extraction) | Draft entry. Person must confirm: (1) items.dat location, (2) acceptable to extract for personal tracker use |
| `community-db` | Community Growtopia item database; exact repository TBD | Cross-checking names and data | CC-BY-4.0 reported; exact URL and license text required before use | Credit as the license requires | Draft entry. Person must provide: (1) exact GitHub URL, (2) confirmed license file |
| `wiki` | Growtopia Fandom wiki (growtopia.fandom.com) | Provider cycle times, manual curation of rare items | Fandom ToS; wiki content under CC-BY-SA 3.0 (typical for Fandom wikis, to be verified) | "Provider cycle times sourced from Growtopia Fandom wiki contributors" | Draft entry. Person must verify: (1) wiki's actual content license footer, (2) acceptability of citing facts (times) rather than copying text |

## Rules

- Record the exact URL, retrieval date, and license text for each source before use.
- Every catalog entry carries its `source` key.
- The About page (S-09) renders credits from this file.
- A source that cannot be cleared is not used; the entry is typed in by hand from observation or dropped.

## Notes for verification (Person action required)

**Before T0.2 (Architect scaffold):**
1. Confirm items.dat location and extraction method is acceptable for personal use.
2. Provide exact community database repository URL if available.
3. Access growtopia.fandom.com/wiki to verify content license (typically shown in page footer).
4. If any source is unclear or restricted, confirm whether manual entry from gameplay observation is acceptable as fallback.

**Decision:** O-003 tracks full clearance; these drafts enable Architect to proceed with schema design knowing the data model.
