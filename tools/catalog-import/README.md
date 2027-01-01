# Catalog Import Tool

**Owner:** Database role (T1.5)

Extracts farmable items from the person's local `items.dat` file and generates `packages/db/seed/catalog.farmables.json`.

## Prerequisites

The person must confirm `items.dat` accessibility before running this tool (O-003 in `docs/HANDOFF.md`).

## Current Implementation

**PLACEHOLDER ONLY**: This tool currently accepts a **JSON file** for demonstration purposes. It does NOT parse the actual binary `items.dat` file format.

The person must confirm the binary `items.dat` format details before this tool can extract real game data (O-003 in `docs/DECISIONS.md`).

Expected JSON format for testing:
```json
[
  { "id": 1, "name": "Dirt Seed", "growTime": 31 },
  { "id": 2, "name": "Cave Background", "growTime": 61 }
]
```

Where:
- `id`: game item ID (integer)
- `name`: item name (string, 1-80 chars)
- `growTime`: grow time in seconds (integer, 31-31536000)

**Note**: Any data generated with this placeholder tool should use `source: "demo"` or `source: "example"`, NOT `source: "local-itemsdat"`, since it's not extracted from the actual game binary.

## Usage

```bash
# Run from repository root
node tools/catalog-import/src/index.ts <path-to-items.dat>

# Example with JSON demo file
node tools/catalog-import/src/index.ts ./my-items.json
```

## Output

Writes to `packages/db/seed/catalog.farmables.json` with format:
```json
[
  {
    "kind": "farmable",
    "name": "Dirt Seed",
    "game_item_id": 1,
    "default_duration_seconds": 31,
    "source": "local-itemsdat"
  }
]
```

## Validation

The tool:
- Skips items without `growTime` (non-farmable)
- Validates duration bounds (31-31536000 seconds per D-022)
- Validates name length (1-80 chars per DATABASE.md)
- Sorts items alphabetically by name for deterministic output
- Tags all items with `source: "local-itemsdat"` (cleared per DATA-SOURCES.md)

## Next Steps

After generating the seed file:

1. Review `packages/db/seed/catalog.farmables.json`
2. Run the seed: `pnpm --filter @growtracks/db run seed:local`
3. Verify idempotency by running seed again (count should not change)

## Production Notes

The actual `items.dat` binary format parser will be implemented once the person confirms:
- File location in their Growtopia installation
- Binary format structure (endianness, field offsets, string encoding)
- Which fields map to item ID, name, and grow time

Until then, use the JSON format for testing the seed pipeline.
