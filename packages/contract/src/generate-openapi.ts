import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildOpenApiDocument } from './openapi.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.resolve(here, '../openapi');
const outFile = path.join(outDir, 'openapi.json');

const document = buildOpenApiDocument();
await mkdir(outDir, { recursive: true });
await writeFile(outFile, `${JSON.stringify(document, null, 2)}\n`, 'utf8');

console.log(`Generated ${path.relative(process.cwd(), outFile)}`);
