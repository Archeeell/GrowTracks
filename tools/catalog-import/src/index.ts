#!/usr/bin/env node
/**
 * Catalog import tool (Database role, T1.5).
 *
 * Extracts farmable items from the person's local items.dat file.
 * Usage: node tools/catalog-import/src/index.ts <path-to-items.dat>
 *
 * Output: packages/db/seed/catalog.farmables.json
 *
 * Source: local-itemsdat (cleared per DATA-SOURCES.md).
 * Only minimal facts are extracted: game_item_id, name, grow_time (default_duration_seconds), kind='farmable'.
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

interface ItemsDatEntry {
  id: number;
  name: string;
  growTime?: number; // in seconds; undefined for non-farmable items
}

interface CatalogSeedEntry {
  kind: 'farmable' | 'provider';
  name: string;
  game_item_id: number;
  default_duration_seconds: number;
  source: string;
}

const DURATION_MIN_SECONDS = 31;
const DURATION_MAX_SECONDS = 31_536_000;

/**
 * Parse items.dat binary format.
 * This is a placeholder implementation. The person will provide the actual
 * items.dat format details when they confirm accessibility (O-003).
 *
 * Expected format (reverse-engineered from Growtopia community knowledge):
 * - Binary file with item records
 * - Each record contains: item_id, flags, name, grow_time, etc.
 *
 * For now, this is a stub that expects a JSON file for demonstration purposes.
 */
function parseItemsDat(filePath: string): ItemsDatEntry[] {
  const content = readFileSync(filePath, 'utf-8');

  // Temporary JSON format for demonstration until person provides items.dat:
  // [ { "id": 1, "name": "Dirt", "growTime": 31 }, ... ]
  try {
    const parsed = JSON.parse(content);
    if (!Array.isArray(parsed)) {
      throw new Error('Expected JSON array of items');
    }
    return parsed;
  } catch (err) {
    console.error('Failed to parse items.dat as JSON:', err);
    console.error(
      'Note: Actual items.dat binary parsing will be implemented once the person confirms format (O-003).',
    );
    throw err;
  }
}

/**
 * Filter and transform items.dat entries to catalog seed format.
 */
function extractFarmables(items: ItemsDatEntry[]): CatalogSeedEntry[] {
  const farmables: CatalogSeedEntry[] = [];

  for (const item of items) {
    // Skip items without grow time (non-farmable)
    if (item.growTime === undefined || item.growTime === null || item.growTime === 0) {
      continue;
    }

    // Validate duration bounds (D-022)
    if (item.growTime < DURATION_MIN_SECONDS || item.growTime > DURATION_MAX_SECONDS) {
      console.warn(
        `Skipping item ${item.id} "${item.name}": grow time ${item.growTime}s outside bounds [${DURATION_MIN_SECONDS}, ${DURATION_MAX_SECONDS}]`,
      );
      continue;
    }

    // Validate name length (DATABASE.md: 1-80 chars)
    if (!item.name || item.name.length < 1 || item.name.length > 80) {
      console.warn(`Skipping item ${item.id}: invalid name length`);
      continue;
    }

    farmables.push({
      kind: 'farmable',
      name: item.name,
      game_item_id: item.id,
      default_duration_seconds: item.growTime,
      source: 'demo', // Placeholder tool; will use 'local-itemsdat' when binary parser implemented (O-003)
    });
  }

  // Sort by name for deterministic output
  farmables.sort((a, b) => a.name.localeCompare(b.name));

  return farmables;
}

function main() {
  const args = process.argv.slice(2);

  if (args.length === 0) {
    console.error('Usage: node tools/catalog-import/src/index.ts <path-to-items.dat>');
    console.error('');
    console.error('Note: This tool expects items.dat format details from the person (O-003).');
    console.error(
      'For now, provide a JSON file with format: [{"id": 1, "name": "Dirt", "growTime": 31}, ...]',
    );
    process.exit(1);
  }

  const itemsDatPath = resolve(args[0] as string);
  const outputPath = resolve('packages/db/seed/catalog.farmables.json');

  console.log(`Reading items.dat from: ${itemsDatPath}`);
  const items = parseItemsDat(itemsDatPath);
  console.log(`Parsed ${items.length} total items`);

  const farmables = extractFarmables(items);
  console.log(`Extracted ${farmables.length} farmable items`);

  writeFileSync(outputPath, JSON.stringify(farmables, null, 2) + '\n', 'utf-8');
  console.log(`Wrote catalog seed to: ${outputPath}`);
  console.log('');
  console.log('Next steps:');
  console.log('1. Review the generated JSON file');
  console.log('2. Run: pnpm --filter @growtracks/db run seed:local');
  console.log('3. Verify idempotency by running seed:local again');
}

main();
