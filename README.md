# rgb-collections

A public registry of RGB NFT collections (RGB21, "UDA"): **which asset IDs belong to which collection**.

On RGB every NFT is its own contract with its own asset ID, and nothing on chain says which collection it belongs
to. Anyone can create an NFT called "Collection #1" with the same picture. This repository is a neutral place where
each collection publishes its list of asset IDs, signed by the collection's own key, so that wallets and marketplaces
can tell the real NFTs from look-alikes.

It works like [ordinals-collections](https://github.com/ProjectMerge/ordinals-collections) does for Ordinals.

- **Open to every collection**, wherever it was minted.
- **Signed:** each collection's list is signed by its signing address (BIP-322). Only the holder of that key can
  add or change it.
- **No asset ID in two collections:** a copycat can't claim NFTs already listed by another collection.
- **One file to read:** [`index.json`](index.json) maps every asset ID to its collection and number.

Being listed here says where an NFT comes from. It is not an endorsement of the collection, its team or its price.

## Use it (wallets and marketplaces)

Read [`index.json`](index.json):

```json
{
  "standard": "rgb-collections",
  "version": 1,
  "collections": [{ "slug": "…", "name": "…", "supply": 4444, "signing_address": "bc1p…", "listed": 4444, … }],
  "assets": { "rgb:…": { "collection": "…", "n": 1 } }
}
```

An NFT is **verified** when its asset ID is in `assets`. Show its collection and number from there. Anything else
is unverified: show it as such, and never by name alone.

Every collection's signature can be checked independently: `node scripts/validate.mjs`.

## Add a collection

You need the asset ID (`rgb:…`) of every NFT, which the issuer has from the mint.

1. **Fork this repository** and make a folder `collections/<slug>/` (lowercase letters, digits and dashes).
2. **`meta.json`:**
   ```json
   {
     "slug": "my-collection",
     "name": "My Collection",
     "ticker": "MYC",
     "network": "mainnet",
     "schema": "RGB21",
     "supply": 4444,
     "website": "https://…",
     "x": "https://x.com/…",
     "royalty": { "pct": 4, "address": "bc1p…" },
     "rgbmap_collection_id": "…64 hex, if registered on RGBMap…",
     "signer_role": "issuer",
     "signing_address": "bc1p…"
   }
   ```
   `signer_role` is `issuer` (the collection's team) or `minting-platform` (the launchpad that minted it, signing
   for the collection). `website`, `x`, `royalty`, `ticker` and `rgbmap_collection_id` are optional.
3. **`items.json`:** every NFT, by number:
   ```json
   [
     { "n": 1, "asset_id": "rgb:…", "name": "My Collection #1", "media_sha256": "…" },
     { "n": 2, "asset_id": "rgb:…" }
   ]
   ```
   `name` and `media_sha256` (the SHA-256 of the NFT's picture) are optional. You can list the NFTs minted so far
   and add the rest later.
4. **Sign it** with the `signing_address` (a Taproot `bc1p…` address):
   ```
   npm ci
   node scripts/message.mjs <slug>
   ```
   prints one line, `rgb-collections v1 <slug> <digest>`. Sign exactly that line with your wallet's **Sign
   message** (BIP-322), and save `collections/<slug>/signature.json`:
   ```json
   { "scheme": "bip322-simple", "address": "bc1p…", "message": "rgb-collections v1 <slug> <digest>", "value": "<signature, base64>" }
   ```
   With the key as raw hex instead: `SIGNING_KEY=<hex> node scripts/sign-with-key.mjs <slug>` (the key is read from
   the environment only, never printed or saved).
5. **Check and index:** `node scripts/validate.mjs <slug>` then `node scripts/build-index.mjs`.
6. **Open a pull request.** In it, link to a post from the collection's **X account or website** that shows the
   `signing_address`. That's how reviewers know the key belongs to the real collection.

Any later change (more NFTs, a new link) is the same: edit, sign again, rebuild the index, open a pull request.

## Rules

- A pull request is merged when the check passes and the signing address is confirmed by the collection's own X
  account or website. Reviewers don't judge the art or the project.
- An asset ID can only be in one collection. Disputes are settled by the collection's signing address and its public
  confirmation; open an issue.
- A collection can ask to be removed by a pull request signed the same way.
- Collections from any platform are welcome. Being listed implies no affiliation between the collection, its
  launchpad and the maintainers.

## Maintainers

Maintained by MASKED DEV (MASKED wallet). Other marketplaces and wallets are welcome to help review.

## Licence

Code: MIT. Collection data: CC0 (public domain), so any wallet or marketplace can use it.
