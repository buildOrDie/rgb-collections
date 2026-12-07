import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { verify, sign } from '../lib/bip322.mjs';
import { digestOf, messageFor } from '../lib/collection.mjs';
import { checkCollection } from '../scripts/validate.mjs';

const KEY = '22'.repeat(32);
const ID = (c) => `rgb:${c.repeat(8)}-${c.repeat(7)}-${c.repeat(7)}-${c.repeat(7)}-${c.repeat(7)}-${c.repeat(7)}-${c.repeat(7)}`;
function make(root, slug, items, { key = KEY, tamper = false } = {}) {
  const dir = join(root, slug); mkdirSync(dir, { recursive: true });
  const address = sign(key, 'x').address;
  const meta = { slug, name: 'Test', network: 'mainnet', schema: 'RGB21', supply: 10, signer_role: 'issuer', signing_address: address };
  const message = messageFor(slug, digestOf(meta, items));
  const s = sign(key, message);
  if (tamper) items = [...items, { n: 9, asset_id: ID('Z') }];
  writeFileSync(join(dir, 'meta.json'), JSON.stringify(meta));
  writeFileSync(join(dir, 'items.json'), JSON.stringify(items));
  writeFileSync(join(dir, 'signature.json'), JSON.stringify({ scheme: 'bip322-simple', address, message, value: s.signature }));
  return dir;
}

test('BIP-322: the official Taproot test vector verifies; a changed message does not', () => {
  const a = 'bc1ppv609nr0vr25u07u95waq5lucwfm6tde4nydujnu8npg4q75mr5sxq8lt3', sig = 'AUHd69PrJQEv+oKTfZ8l+WROBHuy9HKrbFCJu7U1iK2iiEy1vMU5EfMtjc+VSHM7aU0SDbak5IUZRVno2P5mjSafAQ==';
  assert.equal(verify(a, 'Hello World', sig), true);
  assert.equal(verify(a, 'Hello World!', sig), false);
  const s = sign(KEY, 'hi');
  assert.equal(verify(s.address, 'hi', s.signature), true);
});

test('a signed collection passes; edited after signing, a duplicate number, or an asset ID in two collections fail', () => {
  const root = mkdtempSync(join(tmpdir(), 'rgbc-'));
  const seen = new Map();
  assert.deepEqual(checkCollection('alpha', make(root, 'alpha', [{ n: 1, asset_id: ID('A') }, { n: 2, asset_id: ID('B') }]), seen, []), []);
  const t = checkCollection('tampered', make(root, 'tampered', [{ n: 1, asset_id: ID('C') }], { tamper: true }), new Map(), []);
  assert.ok(t.some((e) => /signature\.message must be exactly/.test(e)), 'edited after signing');
  const d = checkCollection('dup', make(root, 'dup', [{ n: 1, asset_id: ID('D') }, { n: 1, asset_id: ID('E') }]), new Map(), []);
  assert.ok(d.some((e) => /appears twice/.test(e)));
  const x = checkCollection('copycat', make(root, 'copycat', [{ n: 7, asset_id: ID('A') }], { key: '33'.repeat(32) }), seen, []);
  assert.ok(x.some((e) => /already in alpha/.test(e)), 'another collection claims alpha\'s NFT');
  // a signature by another address than the one in meta
  const dir = make(root, 'other', [{ n: 1, asset_id: ID('F') }]);
  const sig = JSON.parse(readFileSync(join(dir, 'signature.json'), 'utf8'));
  const forged = sign('44'.repeat(32), sig.message);
  writeFileSync(join(dir, 'signature.json'), JSON.stringify({ ...sig, value: forged.signature }));
  assert.ok(checkCollection('other', dir, new Map(), []).some((e) => /does not verify/.test(e)));
});
