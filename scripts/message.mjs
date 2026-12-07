// The exact message the signing address must sign for a collection (after meta.json and items.json are final).
//   node scripts/message.mjs <slug>
// Sign it with your wallet's "Sign message" (BIP-322, Taproot address), then put the result in signature.json.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { digestOf, messageFor } from '../lib/collection.mjs';
const slug = process.argv[2];
if (!slug) { console.log('Usage: node scripts/message.mjs <slug>'); process.exit(1); }
const dir = join(import.meta.dirname, '..', 'collections', slug);
const meta = JSON.parse(readFileSync(join(dir, 'meta.json'), 'utf8')), items = JSON.parse(readFileSync(join(dir, 'items.json'), 'utf8'));
console.log(messageFor(slug, digestOf(meta, items)));
