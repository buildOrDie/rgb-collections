// BIP-322 "simple" signatures for Taproot (P2TR key-path) addresses: what Bitcoin wallets produce when they
// "sign a message" with a bc1p… address (UniSat, Xverse, Sparrow, Bitcoin Core…). Verify, and sign with a raw key.
import * as btc from '@scure/btc-signer';
import { schnorr } from '@noble/curves/secp256k1';
import { sha256 } from '@noble/hashes/sha256';
import { bytesToHex, hexToBytes } from '@noble/hashes/utils';

const enc = new TextEncoder();
const NETS = { mainnet: btc.NETWORK, signet: btc.TEST_NETWORK, testnet: btc.TEST_NETWORK };
const concat = (...a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };
const u32le = (n) => { const b = new Uint8Array(4); new DataView(b.buffer).setUint32(0, n, true); return b; };
const varint = (n) => (n < 0xfd ? Uint8Array.of(n) : n <= 0xffff ? Uint8Array.of(0xfd, n & 0xff, n >> 8) : concat(Uint8Array.of(0xfe), u32le(n)));
const taggedHash = (tag, msg) => { const t = sha256(enc.encode(tag)); return sha256(concat(t, t, msg)); };

/** The BIP-322 "to_sign" transaction for `script` and `message` (no witness yet). */
function toSign(script, message) {
  const toSpend = concat(u32le(0), Uint8Array.of(1), new Uint8Array(32), u32le(0xffffffff), Uint8Array.of(34, 0x00, 0x20),
    taggedHash('BIP0322-signed-message', enc.encode(message)), u32le(0), Uint8Array.of(1), new Uint8Array(8), varint(script.length), script, u32le(0));
  const txid = bytesToHex(sha256(sha256(toSpend)).reverse());
  const tx = new btc.Transaction({ version: 0, allowUnknownOutputs: true });
  tx.addInput({ txid, index: 0, sequence: 0, witnessUtxo: { script, amount: 0n } });
  tx.addOutput({ script: Uint8Array.of(0x6a), amount: 0n });
  return tx;
}

/** Decode an address on `network` into { type, script, pubkey? }. */
function decode(address, network) {
  const out = btc.Address(NETS[network] || btc.NETWORK).decode(address);
  return { type: out.type, script: btc.OutScript.encode(out), pubkey: out.pubkey };
}

/**
 * Does `signature` (base64, BIP-322 simple) sign `message` for the Taproot `address`? false for anything else
 * (another address type, a malformed signature, the wrong message).
 */
export function verify(address, message, signature, network = 'mainnet') {
  try {
    const a = decode(address, network);
    if (a.type !== 'tr') return false;
    const w = Uint8Array.from(Buffer.from(String(signature), 'base64'));
    if (w[0] !== 1) return false; // one witness item: the Schnorr signature
    const len = w[1], sig = w.slice(2, 2 + len);
    if (2 + len !== w.length || (len !== 64 && len !== 65)) return false;
    const type = len === 65 ? sig[64] : 0x00;
    if (len === 65 && (type === 0x00 || type > 0x83)) return false;
    const tx = toSign(a.script, message);
    const hash = tx.preimageWitnessV1(0, [a.script], type, [0n]);
    return schnorr.verify(sig.slice(0, 64), hash, a.pubkey);
  } catch { return false; }
}

/** Sign `message` with a raw private key (hex) as its Taproot (BIP-86) address. For issuers who keep a raw key. */
export function sign(privHex, message, network = 'mainnet') {
  const priv = hexToBytes(String(privHex).trim());
  const x = schnorr.getPublicKey(priv);
  const p = btc.p2tr(x, undefined, NETS[network] || btc.NETWORK);
  const tx = toSign(p.script, message);
  tx.updateInput(0, { tapInternalKey: x });
  tx.signIdx(priv, 0);
  tx.finalizeIdx(0);
  const wit = tx.getInput(0).finalScriptWitness;
  return { address: p.address, signature: Buffer.from(concat(varint(wit.length), ...wit.map((e) => concat(varint(e.length), e)))).toString('base64') };
}
