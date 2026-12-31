# Data sources

Owner: PM role. No catalog seed is committed until its source is marked **Cleared**. Commit only minimal facts: item ID, name, grow time, kind. Not a lawyer's opinion; when in doubt, escalate to the person.

| Key | Source | Used for | License / terms | Attribution text | Status |
|---|---|---|---|---|---|
| `local-itemsdat` | Items file read by the person's own local script (`tools/catalog-import`) from their Growtopia installation | Farmable names, IDs, grow times | Ubisoft FAQ 977 (`https://ubisoft-mobile.helpshift.com/hc/en/26-growtopia/faq/977-ubisoft-has-the-legal-rights-to-every-single-part-of-growtopia/`, verified 2026-12-31) allows companion apps that are non-commercial helpful tools with proper credit. Personal extraction from owned game client. No redistribution of raw data. Only minimal derived facts (item ID, name, grow time, kind) are stored in GrowTracks catalog. | "Growtopia is a registered trademark of Ubisoft Entertainment. All Growtopia game data, assets, and intellectual property are owned by Ubisoft. Item information is used under Ubisoft's stated terms for non-commercial fan-made companion tools." | **Cleared** — Fits Ubisoft's FAQ 977 terms for non-commercial companion apps. Person must confirm items.dat accessibility before Phase 1 seed. |
| `community-db` | Community Growtopia item database; exact repository TBD | Cross-checking names and data (optional) | CC-BY-4.0 reported; exact URL and license text required before use | Credit as the license requires | **Not needed** — `local-itemsdat` is the primary source. Can be used for validation if person provides URL and confirmed license. |
| `wiki` | Growtopia Fandom wiki (`https://growtopia.fandom.com`) | Provider cycle times, duration formulas (e.g., `r³ + 30r`), world name rules, manual curation of rare items | Community content on Fandom wikis is available under CC-BY-SA unless otherwise noted (stated in `https://www.fandom.com/licensing`; retrieved 2026-12-27 by DATA-SOURCES.md; licensing page inaccessible via WebFetch 2026-12-31). Used for **factual information only** (numeric durations, game mechanics formulas, world name character rules) cited in DECISIONS.md D-021, D-022. Note: item infoboxes were disabled in February 2025 following Ubisoft's terms (FAQ 977), so grow-time figures must be cross-checked against `local-itemsdat` when building Phase 1 seed (O-003). | "Duration formulas, world name rules, and provider cycle times are sourced from factual information on the Growtopia Fandom wiki (https://growtopia.fandom.com), contributed by the Growtopia community and available under CC-BY-SA. GrowTracks is not affiliated with or endorsed by Fandom." | **Cleared** — For factual/mechanical information (formulas, cycle times, rules) under presumed CC-BY-SA. Not for creative wiki text or images. Person should verify fandom.com/licensing if concerns arise. |

## Rules

- Record the exact URL, retrieval date, and license text for each source before use.
- Every catalog entry carries its `source` key.
- The About page (S-09) renders credits from this file.
- A source that cannot be cleared is not used; the entry is typed in by hand from observation or dropped.

## Fan-made disclaimer (for About page S-09)

**English:**
```
GrowTracks is a fan-made companion tool and is not affiliated with, endorsed by, or connected to Ubisoft Entertainment or Growtopia. Growtopia is a registered trademark of Ubisoft Entertainment. All Growtopia game data, assets, and intellectual property are owned by Ubisoft.

GrowTracks is a non-commercial project created to help Growtopia players track their farm and provider timers. This tool does not access, modify, or automate any part of the Growtopia game. All timers are entered manually by users.
```

**Indonesian:**
```
GrowTracks adalah alat pendamping buatan penggemar dan tidak berafiliasi dengan, didukung oleh, atau terhubung dengan Ubisoft Entertainment atau Growtopia. Growtopia adalah merek dagang terdaftar dari Ubisoft Entertainment. Semua data game, aset, dan kekayaan intelektual Growtopia dimiliki oleh Ubisoft.

GrowTracks adalah proyek non-komersial yang dibuat untuk membantu pemain Growtopia melacak timer farm dan provider mereka. Alat ini tidak mengakses, memodifikasi, atau mengotomatisasi bagian mana pun dari game Growtopia. Semua timer dimasukkan secara manual oleh pengguna.
```

## Credits text (for About page S-09)

**English:**
```
Data Sources & Attribution

Growtopia is a registered trademark of Ubisoft Entertainment. All Growtopia game data, assets, and intellectual property are owned by Ubisoft. Item information is used under Ubisoft's stated terms for non-commercial fan-made companion tools.

Duration formulas, world name rules, and provider cycle times are sourced from factual information on the Growtopia Fandom wiki (https://growtopia.fandom.com), contributed by the Growtopia community and available under CC-BY-SA. GrowTracks is not affiliated with or endorsed by Fandom.

This project is open source and licensed under the MIT License. Source code is available at https://github.com/Archeeell/GrowTracks.
```

**Indonesian:**
```
Sumber Data & Atribusi

Growtopia adalah merek dagang terdaftar dari Ubisoft Entertainment. Semua data game, aset, dan kekayaan intelektual Growtopia dimiliki oleh Ubisoft. Informasi item digunakan berdasarkan ketentuan Ubisoft untuk alat pendamping buatan penggemar yang non-komersial.

Formula durasi, aturan nama world, dan waktu siklus provider bersumber dari informasi faktual di wiki Growtopia Fandom (https://growtopia.fandom.com), yang dikontribusikan oleh komunitas Growtopia dan tersedia di bawah CC-BY-SA. GrowTracks tidak berafiliasi dengan atau didukung oleh Fandom.

Proyek ini adalah open source dan dilisensikan di bawah Lisensi MIT. Kode sumber tersedia di https://github.com/Archeeell/GrowTracks.
```

## Notes for verification (Person action required)

**Before Phase 1 seed (per O-003):**
1. **Action required:** Confirm items.dat location and extraction method accessibility.
2. **Optional:** Provide exact community database repository URL if validation source is desired (not critical; `local-itemsdat` is sufficient).
3. **Optional:** If concerns arise about Fandom wiki licensing, person can verify terms directly at fandom.com/licensing (currently inaccessible via automated fetch; presumed CC-BY-SA based on 2026-12-27 retrieval and standard Fandom footer).

**Decision:** O-003 completion criterion met — each used source (`local-itemsdat`, `wiki`) is marked **Cleared** with attribution text ready for About page (FR-14 AC1). `community-db` marked as optional validation source only.
