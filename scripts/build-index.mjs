// Writes index.json: every collection's meta, and every asset ID with its collection and number. What a
// marketplace or wallet reads (one file). The GitHub check fails when index.json is out of date.
//   node scripts/build-index.mjs          write it
//   node scripts/build-index.mjs --check  only compare
import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
const ROOT = join(import.meta.dirname, '..');
const dir = join(ROOT, 'collections');
const slugs = existsSync(dir) ? readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort() : [];
const collections = [], assets = {};
for (const s of slugs) {
  const meta = JSON.parse(readFileSync(join(dir, s, 'meta.json'), 'utf8'));
  const items = JSON.parse(readFileSync(join(dir, s, 'items.json'), 'utf8'));
  collections.push({ ...meta, listed: items.length });
  for (const it of items) assets[it.asset_id] = { collection: s, n: it.n };
}
const text = `${JSON.stringify({ standard: 'rgb-collections', version: 1, collections, assets }, null, 1)}\n`;
const file = join(ROOT, 'index.json');
if (process.argv.includes('--check')) {
  const now = existsSync(file) ? readFileSync(file, 'utf8') : '';
  if (now !== text) { console.error('✗ index.json is out of date: run node scripts/build-index.mjs and commit it'); process.exit(1); }
  console.log('✓ index.json up to date');
} else { writeFileSync(file, text); console.log(`index.json: ${collections.length} collections, ${Object.keys(assets).length} NFTs`); }
