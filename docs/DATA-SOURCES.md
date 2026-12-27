# Data sources

Owner: PM role. No catalog seed is committed until its source is marked **Cleared**. Commit only minimal facts: item ID, name, grow time, kind. Not a lawyer's opinion; when in doubt, escalate to the person.

| Key | Source | Used for | License / terms | Attribution text | Status |
|---|---|---|---|---|---|
| `local-itemsdat` | Items file read by the person's own local script (`tools/catalog-import`) from their Growtopia installation | Farmable names, IDs, grow times | Personal use; extracted from owned game client. No redistribution of raw data. Only minimal derived facts (item ID, name, grow time, kind) stored. Ubisoft FAQ 977 (`https://ubisoft-mobile.helpshift.com/hc/en/26-growtopia/faq/977-ubisoft-has-the-legal-rights-to-every-single-part-of-growtopia/`) must be reviewed. | n/a (personal extraction) | Draft — not cleared. Person must confirm: (1) items.dat location, (2) acceptability under Ubisoft/Growtopia terms (FAQ 977) |
| `community-db` | Community Growtopia item database; exact repository TBD | Cross-checking names and data | CC-BY-4.0 reported; exact URL and license text required before use | Credit as the license requires | Draft — not cleared. Person must provide: (1) exact GitHub URL, (2) confirmed license file |
| `wiki` | Growtopia Fandom wiki (`https://growtopia.fandom.com`) | Provider cycle times, manual curation of rare items | Fandom footer states "Community content is available under CC-BY-SA unless otherwise noted" (`https://www.fandom.com/licensing`, retrieved 2026-12-27; no version number shown in footer). Note: item infoboxes were disabled in February 2025 following Ubisoft's terms (FAQ 977). | "Provider cycle times sourced from Growtopia Fandom wiki contributors" | Draft — not cleared. Person must verify: (1) exact CC-BY-SA terms at `fandom.com/licensing`, (2) acceptability of citing facts (times) rather than copying text and impact of disabled infoboxes |

## Rules

- Record the exact URL, retrieval date, and license text for each source before use.
- Every catalog entry carries its `source` key.
- The About page (S-09) renders credits from this file.
- A source that cannot be cleared is not used; the entry is typed in by hand from observation or dropped.

## Notes for verification (Person action required)

**Before Phase 1 (per O-003):**
1. Confirm items.dat location and extraction method is acceptable for personal use.
2. Provide exact community database repository URL if available.
3. Access growtopia.fandom.com/wiki to verify content license (typically shown in page footer).
4. If any source is unclear or restricted, confirm whether manual entry from gameplay observation is acceptable as fallback.

**Decision:** O-003 tracks full clearance; these drafts enable Architect to proceed with schema design knowing the data model.
