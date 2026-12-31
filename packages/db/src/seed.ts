/**
 * Catalog seed script (Database role, T1.5).
 *
 * Seeds catalog_items from JSON files in packages/db/seed/.
 * Idempotent: keyed on (kind, name). Existing items are not modified.
 *
 * Usage: pnpm --filter @growtracks/db run seed:local
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

interface CatalogSeedEntry {
  kind: 'farmable' | 'provider';
  name: string;
  game_item_id: number | null;
  default_duration_seconds: number;
  source: string;
}

/**
 * Generate ULID-like ID (timestamp + randomness).
 * Using simple timestamp-based ID for seeding; production uses proper ULID library.
 */
function generateId(): string {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).substring(2, 15);
  return `${timestamp}${random}`.substring(0, 26).toUpperCase();
}

/**
 * Load seed data from JSON files.
 */
function loadSeedData(): CatalogSeedEntry[] {
  const seedDir = resolve(__dirname, '../seed');
  const farmablesPath = resolve(seedDir, 'catalog.farmables.json');
  const providersPath = resolve(seedDir, 'catalog.providers.json');

  const entries: CatalogSeedEntry[] = [];

  // Load farmables if file exists
  try {
    const farmablesContent = readFileSync(farmablesPath, 'utf-8');
    const farmables = JSON.parse(farmablesContent);
    if (Array.isArray(farmables)) {
      entries.push(...farmables);
      console.log(`Loaded ${farmables.length} farmable(s) from catalog.farmables.json`);
    }
  } catch (err: unknown) {
    if (err && typeof err === 'object' && 'code' in err && err.code === 'ENOENT') {
      console.log('No catalog.farmables.json found (run catalog-import tool first)');
    } else {
      throw err;
    }
  }

  // Load providers
  try {
    const providersContent = readFileSync(providersPath, 'utf-8');
    const providers = JSON.parse(providersContent);
    if (Array.isArray(providers)) {
      entries.push(...providers);
      console.log(`Loaded ${providers.length} provider(s) from catalog.providers.json`);
    }
  } catch (err: unknown) {
    if (err && typeof err === 'object' && 'code' in err && err.code === 'ENOENT') {
      console.log('No catalog.providers.json found');
    } else {
      throw err;
    }
  }

  return entries;
}

/**
 * Execute SQL via wrangler d1 execute.
 */
function executeSQL(sql: string): string {
  const tempFile = resolve(__dirname, '../.wrangler/seed-temp.sql');
  writeFileSync(tempFile, sql, 'utf-8');

  try {
    const output = execSync(
      `npx wrangler d1 execute DB --local --file="${tempFile}" --config wrangler.jsonc`,
      {
        cwd: resolve(__dirname, '..'),
        encoding: 'utf-8',
        stdio: ['pipe', 'pipe', 'pipe'],
      },
    );
    return output;
  } catch (err: unknown) {
    console.error('SQL execution failed:', err);
    if (err && typeof err === 'object') {
      if ('message' in err) {
        console.error('Message:', err.message);
      }
      if ('stdout' in err) {
        console.error('stdout:', err.stdout);
      }
      if ('stderr' in err) {
        console.error('stderr:', err.stderr);
      }
    }
    throw err;
  }
}

/**
 * Seed catalog items using idempotent INSERT OR IGNORE.
 */
function seedCatalog() {
  console.log('Loading seed data...');
  const entries = loadSeedData();

  if (entries.length === 0) {
    console.log('No seed data found. Run the catalog-import tool first.');
    return;
  }

  console.log(`Seeding ${entries.length} catalog item(s)...`);

  const now = Math.floor(Date.now() / 1000);
  const insertStatements: string[] = [];

  for (const entry of entries) {
    const id = generateId();
    const escapedName = entry.name.replace(/'/g, "''");
    const escapedSource = entry.source.replace(/'/g, "''");
    const gameItemId = entry.game_item_id === null ? 'NULL' : entry.game_item_id;

    // Use INSERT OR IGNORE for idempotency
    const sql = `INSERT OR IGNORE INTO catalog_items (id, kind, name, game_item_id, default_duration_seconds, is_active, source, created_at, updated_at, updated_by) VALUES ('${id}', '${entry.kind}', '${escapedName}', ${gameItemId}, ${entry.default_duration_seconds}, 1, '${escapedSource}', ${now}, ${now}, NULL);`;

    insertStatements.push(sql);
  }

  // Execute all inserts in one transaction
  const transactionSQL = `
BEGIN TRANSACTION;
${insertStatements.join('\n')}
COMMIT;
`;

  console.log('Executing seed transaction...');
  executeSQL(transactionSQL);

  // Count inserted items
  const countSQL = 'SELECT COUNT(*) as count FROM catalog_items;';
  const countOutput = executeSQL(countSQL);

  console.log('Seed complete!');
  console.log('Total items in catalog_items table:');
  console.log(countOutput);
}

seedCatalog();
