<p align="center"><img src="docs/banner.svg" alt="rgb-collections" width="100%"></p>

# rgb-collections

**A public, open list of RGB NFT collections, so anyone can tell a real NFT from a copy.**

Wallets, marketplaces and collectors can all read it. Collections from any launchpad or platform can join, for free.

---

## The problem, in 30 seconds

On RGB, every NFT (an RGB21 "UDA") is its own little contract with its own **asset ID**, like `rgb:KrxKq4US-…`.

Nothing on the blockchain says *"this NFT belongs to collection X"*. RGB keeps its data off chain, with the people who
own it. So anyone can mint an NFT called **"Cool Cats #1"** with the same picture, and most screens can't tell the
difference.

The only reliable way to know an NFT is real is to check its **asset ID** against the collection's own list.

## What this repository does

It gives every collection one public place to publish that list:

> **"These asset IDs are our NFTs, numbers 1 to N. Signed, the collection."**

```mermaid
flowchart LR
  A[Collection team<br/>or its launchpad] -->|lists every asset ID<br/>and signs the list| B[rgb-collections<br/>this repo]
  B -->|index.json<br/>one public file| C[Wallets]
  B --> D[Marketplaces]
  B --> E[Collectors<br/>lookup page]
  C & D & E -->|asset ID on the list?| F{✓ real<br/>or ✗ not listed}
```

- **Signed.** Each list is signed with the collection's own Bitcoin key (BIP-322). Nobody else can change it, not
  even the maintainers.
- **Checked automatically.** Every change runs a check on GitHub: the signature, the format, and that no NFT is
  claimed by two collections.
- **Confirmed in public.** The signing key must be shown on the collection's own X account or website, so a
  stranger can't register someone else's collection.
- **Free and open data.** The collection data is CC0 (public domain). Any wallet or marketplace can use it.

Being listed shows **where an NFT comes from**. It is not a review or an endorsement of the art, the team or the price.

## Check an NFT

- **On the web:** paste an asset ID into the lookup page (`docs/index.html`, published with GitHub Pages).
- **In code:** download [`index.json`](index.json) and look the asset ID up in `assets`.

---

## Add your collection

### The easy way (no coding)

1. Open a **[new issue → "Add my collection"](../../issues/new?template=add-collection.yml)**.
2. Fill in the form: name, supply, links, where it was minted, your signing address, and your list of asset IDs.
3. Post your signing address from your collection's **X account or website**, and paste the link in the form.
4. A maintainer prepares the files and sends you **one line of text to sign** with your wallet's
   *Sign message* feature. Reply with the signature and you're done.

### Do it yourself (pull request)

You need Node.js 20+ and the asset ID of every NFT (the issuer has them from the mint).

```bash
git clone https://github.com/<you>/rgb-collections && cd rgb-collections
npm ci
cp -r examples/my-collection collections/<your-slug>   # then edit the 3 files
node scripts/message.mjs <your-slug>                   # prints the line to sign
# sign that exact line with your wallet (BIP-322, Taproot bc1p… address)
# and paste the signature into collections/<your-slug>/signature.json
node scripts/validate.mjs <your-slug>
node scripts/build-index.mjs
```

Then open a pull request, with a link to the post that shows your signing address.
Step-by-step help for each file: [`examples/README.md`](examples/README.md) and [CONTRIBUTING.md](CONTRIBUTING.md).

**Minted on a launchpad?** The launchpad can register the collection for you and sign as `minting-platform`, with
your OK. MASKED launchpad collections can be imported from their signed lists with `scripts/import-masked.mjs`.

**Not minted out yet?** List the NFTs that exist now and add the rest later. Every update is the same: edit, sign
again, open a pull request.

---

## For wallets and marketplaces

One file, [`index.json`](index.json):

```json
{
  "standard": "rgb-collections",
  "version": 1,
  "collections": [
    { "slug": "my-collection", "name": "My Collection", "supply": 4444, "listed": 4444,
      "signing_address": "bc1p…", "x": "https://x.com/…", "website": "https://…" }
  ],
  "assets": {
    "rgb:…": { "collection": "my-collection", "n": 1 }
  }
}
```

- Asset ID in `assets` → show it as **verified**, with the collection name and number from here.
- Anything else → show it as **unverified**. Never trust the NFT's own name alone.
- Don't want to trust this repo? Re-check every signature yourself: `node scripts/validate.mjs`.

Raw URL: `https://raw.githubusercontent.com/buildOrDie/rgb-collections/main/index.json`

---

## FAQ

**Is this a marketplace?**
No. It's only a list. It holds no NFTs, no money and no keys.

**Who decides what gets in?**
Nobody judges the art or the project. A collection is merged when its signature checks out and its signing address is
confirmed on its own X account or website.

**Can someone add my collection before me?**
They'd need a signing address that your official X account or website confirms. If someone tries, open an issue.

**Two collections claim the same NFT?**
The check refuses it: one asset ID, one collection. Disputes go to an issue and are settled by the public
confirmation of each signing address.

**Why not RGBMap, or the blockchain?**
RGB has no on-chain registry by design. [RGBMap](https://rgbmap.org) registers issuers and collections; this list adds
the piece wallets need to check each NFT, which asset IDs are in the collection. A collection can be in both: put its
RGBMap ID in `meta.json`.

**Which wallets can sign?**
Any wallet with BIP-322 *Sign message* for Taproot (`bc1p…`) addresses.

**Can I leave?**
Yes. Ask for removal with a pull request signed the same way.

---

## Rules

- One asset ID belongs to one collection only.
- Every list is signed by its collection's signing address, and that address is confirmed in public.
- Open to every collection, from any platform. Being listed implies no affiliation between a collection, its
  launchpad and the maintainers.
- Be kind in issues and reviews.

## Maintainers

Started by MASKED DEV (MASKED wallet). Independent, not affiliated with any collection listed here. Other wallets and
marketplaces are welcome to help review.

## Licence

Code: [MIT](LICENSE). Collection data in `collections/`: [CC0](collections/LICENSE), free for everyone.
