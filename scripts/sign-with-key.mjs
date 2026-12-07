// For issuers who keep the signing key as raw hex: writes signature.json for a collection.
//   SIGNING_KEY=<64 hex> node scripts/sign-with-key.mjs <slug>
// The key is read from the environment only, never printed or saved. Most issuers sign in their wallet instead
// (see the README).
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { digestOf, messageFor } from '../lib/collection.mjs';
import { sign } from '../lib/bip322.mjs';
const slug = process.argv[2], key = process.env.SIGNING_KEY;
if (!slug || !/^[0-9a-fA-F]{64}$/.test(String(key || ''))) { console.log('Usage: SIGNING_KEY=<64 hex> node scripts/sign-with-key.mjs <slug>'); process.exit(1); }
const dir = join(import.meta.dirname, '..', 'collections', slug);
const meta = JSON.parse(readFileSync(join(dir, 'meta.json'), 'utf8')), items = JSON.parse(readFileSync(join(dir, 'items.json'), 'utf8'));
const message = messageFor(slug, digestOf(meta, items));
const s = sign(key, message, meta.network);
if (s.address !== meta.signing_address) { console.error(`This key's address is ${s.address}, not meta.signing_address (${meta.signing_address}). Nothing written.`); process.exit(1); }
writeFileSync(join(dir, 'signature.json'), `${JSON.stringify({ scheme: 'bip322-simple', address: s.address, message, value: s.signature }, null, 2)}\n`);
console.log(`Signed ${slug} as ${s.address}`);
