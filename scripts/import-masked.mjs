// Make (or refresh) a collection folder from a MASKED launchpad's signed list (its /api/collections).
//   node scripts/import-masked.mjs <url-or-file> <slug> [--website https://…] [--x https://x.com/…]
// The MASKED list is checked first (its own BIP-322 signature by its collections address). The folder is then
// signed separately (scripts/sign-with-key.mjs or a wallet), with signer_role "minting-platform".
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { sha256 } from '@noble/hashes/sha256';
import { bytesToHex } from '@noble/hashes/utils';
import { canonical } from '../lib/collection.mjs';
import { verify } from '../lib/bip322.mjs';

const [src, slug] = process.argv.slice(2);
const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : undefined; };
if (!src || !slug) { console.log('Usage: node scripts/import-masked.mjs <url-or-file> <slug> [--website …] [--x …]'); process.exit(1); }
const list = /^https:\/\//.test(src) ? await (await fetch(src)).json() : JSON.parse(readFileSync(src, 'utf8'));

// MASKED's list signs { standard, version, network, collections }
const body = { standard: list.standard, version: list.version, network: list.network, collections: list.collections };
const digest = bytesToHex(sha256(new TextEncoder().encode(canonical(body))));
if (list.standard !== 'masked-collections' || digest !== list.digest || list.signature?.message !== `MASKED collections v1 ${digest}` || !verify(list.signature.address, list.signature.message, list.signature.value, list.network)) {
  console.error('That list is not a MASKED collections list with a valid signature. Nothing written.'); process.exit(1);
}
const c = list.collections.find((x) => x.slug === slug);
if (!c) { console.error(`No collection "${slug}" in that list (it has: ${list.collections.map((x) => x.slug).join(', ')})`); process.exit(1); }

const dir = join(import.meta.dirname, '..', 'collections', slug);
const old = existsSync(join(dir, 'meta.json')) ? JSON.parse(readFileSync(join(dir, 'meta.json'), 'utf8')) : {};
const meta = {
  slug, name: c.name, ticker: c.ticker, network: list.network === 'mainnet' ? 'mainnet' : 'signet', schema: 'RGB21', supply: c.size,
  ...(arg('--website') || old.website ? { website: arg('--website') || old.website } : {}),
  ...(arg('--x') || old.x ? { x: arg('--x') || old.x } : {}),
  minted_on: 'MASKED launchpad', signer_role: 'minting-platform', signing_address: list.signature.address,
};
const items = c.items.map((it) => ({ n: it.n, asset_id: it.assetId, ...(it.name ? { name: it.name } : {}) })).sort((a, b) => a.n - b.n);
mkdirSync(dir, { recursive: true });
writeFileSync(join(dir, 'meta.json'), `${JSON.stringify(meta, null, 2)}\n`);
writeFileSync(join(dir, 'items.json'), `${JSON.stringify(items, null, 1)}\n`);
console.log(`${slug}: ${items.length} NFTs written. Now sign it: SIGNING_KEY=… node scripts/sign-with-key.mjs ${slug}`);
