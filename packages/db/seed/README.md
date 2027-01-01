# Catalog Seed Data

**DEMO DATA**: The current seed files contain placeholder items for testing the seed pipeline.

- `catalog.farmables.json` contains 3 demo farmables with `source: "demo"`
- `catalog.providers.json` contains real provider data with `source: "wiki"`

**Real catalog data** will be generated from `items.dat` extraction once the person confirms the binary format (O-003 in `docs/DECISIONS.md`).

The catalog import tool at `tools/catalog-import/` currently only accepts JSON placeholder format, not the actual binary `items.dat` file.

## Current Demo Items

These items are for testing only:
- Dirt Seed (31s)
- Cave Background (61s) 
- Lava Background (91s)

All have `source: "demo"` to clearly indicate they are not extracted from real game data.
