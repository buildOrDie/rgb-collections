// The format of a collection folder and the message its issuer signs.
import { sha256 } from '@noble/hashes/sha256';
import { bytesToHex } from '@noble/hashes/utils';

export const ASSET_ID = /^rgb:[A-Za-z0-9_~]{8}-[A-Za-z0-9_~]{7}-[A-Za-z0-9_~]{7}-[A-Za-z0-9_~]{7}-[A-Za-z0-9_~]{7}-[A-Za-z0-9_~]{7}-[A-Za-z0-9_~]{7}$/;
export const SLUG = /^[a-z0-9][a-z0-9-]{1,39}$/;
export const SHA256 = /^[0-9a-f]{64}$/;

/** Keys sorted at every level, no spaces: the exact bytes the digest covers. */
export function canonical(v) {
  if (Array.isArray(v)) return `[${v.map(canonical).join(',')}]`;
  if (v && typeof v === 'object') return `{${Object.keys(v).filter((k) => v[k] !== undefined).sort().map((k) => `${JSON.stringify(k)}:${canonical(v[k])}`).join(',')}}`;
  return JSON.stringify(v);
}

/** The digest of a collection: meta and items together. */
export const digestOf = (meta, items) => bytesToHex(sha256(new TextEncoder().encode(canonical({ meta, items }))));

/** The one line the collection's signing address signs. */
export const messageFor = (slug, digest) => `rgb-collections v1 ${slug} ${digest}`;
