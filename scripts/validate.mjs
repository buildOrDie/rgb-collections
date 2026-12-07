// Checks every collection: the format, numbers and asset IDs unique, no asset ID in two collections, and the
// issuer's signature over the collection. Exit code 1 on any problem (the GitHub check runs this on every PR).
//   node scripts/validate.mjs            all collections
//   node scripts/validate.mjs <slug>     one
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { ASSET_ID, SLUG, SHA256, digestOf, messageFor } from '../lib/collection.mjs';
import { verify } from '../lib/bip322.mjs';

const ROOT = join(import.meta.dirname, '..', 'collections');
const URL_RE = /^https:\/\/[^\s"'<>]{3,300}$/;
const errors = [];
const owner = new Map(); // asset ID -> slug
const read = (f) => JSON.parse(readFileSync(f, 'utf8'));

export function checkCollection(slug, dir, seen = owner, out = errors) {
  const bad = (m) => out.push(`${slug}: ${m}`);
  if (!SLUG.test(slug)) bad('folder name: 2 to 40 lowercase letters, digits or dashes');
  for (const f of ['meta.json', 'items.json', 'signature.json']) if (!existsSync(join(dir, f))) { bad(`missing ${f}`); return; }
  let meta, items, sig;
  try { meta = read(join(dir, 'meta.json')); items = read(join(dir, 'items.json')); sig = read(join(dir, 'signature.json')); } catch (e) { bad(`not valid JSON: ${e.message}`); return; }
  // meta
  if (meta.slug !== slug) bad('meta.slug must equal the folder name');
  if (typeof meta.name !== 'string' || !meta.name.trim() || meta.name.length > 60) bad('meta.name: 1 to 60 characters');
  if (!['mainnet', 'signet'].includes(meta.network)) bad('meta.network: mainnet or signet');
  if (meta.schema !== 'RGB21') bad('meta.schema: RGB21 (UDA NFTs)');
  if (!Number.isInteger(meta.supply) || meta.supply < 1) bad('meta.supply: the number of NFTs in the collection');
  if (typeof meta.signing_address !== 'string') bad('meta.signing_address: the address that signs this collection');
  for (const k of ['website', 'x']) if (meta[k] != null && !URL_RE.test(meta[k])) bad(`meta.${k}: an https link`);
  if (meta.royalty != null) {
    const r = meta.royalty;
    if (!(typeof r.pct === 'number' && r.pct >= 0 && r.pct <= 20) || typeof r.address !== 'string') bad('meta.royalty: { pct (0 to 20), address }');
  }
  if (meta.rgbmap_collection_id != null && !SHA256.test(meta.rgbmap_collection_id)) bad('meta.rgbmap_collection_id: 64 hex characters');
  if (!['issuer', 'minting-platform'].includes(meta.signer_role)) bad('meta.signer_role: issuer or minting-platform');
  // items
  if (!Array.isArray(items) || !items.length) { bad('items.json: a list of the NFTs'); return; }
  const ns = new Set();
  items.forEach((it, i) => {
    const at = `items[${i}]`;
    if (!Number.isInteger(it?.n) || it.n < 0) bad(`${at}.n: the NFT's number`);
    else if (ns.has(it.n)) bad(`${at}: number ${it.n} appears twice`); else ns.add(it.n);
    if (!ASSET_ID.test(String(it?.asset_id))) bad(`${at}.asset_id: an RGB asset ID (rgb:…)`);
    else if (seen.has(it.asset_id)) bad(`${at}: ${it.asset_id} is already in ${seen.get(it.asset_id)}`);
    else seen.set(it.asset_id, slug);
    if (it?.name != null && (typeof it.name !== 'string' || it.name.length > 80)) bad(`${at}.name: up to 80 characters`);
    if (it?.media_sha256 != null && !SHA256.test(it.media_sha256)) bad(`${at}.media_sha256: 64 hex characters`);
  });
  if (items.length > meta.supply) bad(`items.json lists ${items.length} NFTs, more than meta.supply (${meta.supply})`);
  // the signature: the signing address signs the digest of meta + items
  const digest = digestOf(meta, items), message = messageFor(slug, digest);
  if (sig.scheme !== 'bip322-simple') bad('signature.scheme: bip322-simple');
  if (sig.address !== meta.signing_address) bad('signature.address must equal meta.signing_address');
  if (sig.message !== message) bad(`signature.message must be exactly: ${message}`);
  else if (!verify(sig.address, message, sig.value, meta.network)) bad('the signature does not verify for meta.signing_address (a Taproot bc1p… address, BIP-322 simple)');
  return out;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const only = process.argv[2];
  const slugs = existsSync(ROOT) ? readdirSync(ROOT, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort() : [];
  // every collection is read (an asset ID in two collections is caught whichever one changed)
  for (const s of slugs) checkCollection(s, join(ROOT, s));
  const shown = only ? errors.filter((e) => e.startsWith(`${only}:`)) : errors;
  if (shown.length) { console.error(shown.map((e) => `✗ ${e}`).join('\n')); process.exit(1); }
  console.log(`✓ ${only || `${slugs.length} collection${slugs.length === 1 ? '' : 's'}`} valid`);
}
