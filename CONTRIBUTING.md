# Contributing

Thanks for helping make RGB NFTs easier to trust.

## Ways to help

- **Add a collection:** the no-coding issue form, or a pull request (see the [README](README.md#add-your-collection)).
- **Update a collection:** more NFTs minted, new links. Edit, sign again, open a pull request.
- **Review:** check that a new collection's signing address really appears on its official X account or website.
- **Report a problem:** a copy listed by mistake, a wrong number. Open an issue with the asset ID.
- **Improve the tools or docs:** pull requests welcome.

## The files of a collection

`collections/<slug>/` holds three files. Copy them from [`examples/my-collection`](examples/my-collection).

| File | What goes in it |
| --- | --- |
| `meta.json` | Name, supply, network, links, signing address, `signer_role` (`issuer` or `minting-platform`) |
| `items.json` | One line per NFT: number `n` and `asset_id`, optionally `name` and `media_sha256` |
| `signature.json` | The BIP-322 signature of the line printed by `node scripts/message.mjs <slug>` |

The slug uses lowercase letters, digits and dashes, like `my-collection`.

## Before you open a pull request

```bash
npm ci
node scripts/validate.mjs <slug>    # signature, format, no asset ID in two collections
node scripts/build-index.mjs        # updates index.json
npm test
```

The same checks run on GitHub for every pull request.

## Signing safely

- Sign only the exact line printed by `scripts/message.mjs`. It names the collection and a fingerprint of its files,
  nothing else.
- Never paste a private key or recovery phrase into an issue, a pull request or a chat. Nobody here will ever ask
  for one.
- `scripts/sign-with-key.mjs` reads a raw key from the `SIGNING_KEY` environment variable only, for teams who sign
  from a script. It never prints or saves the key.

## Review rules

A collection is merged when the check passes and its signing address is confirmed by its own X account or website.
Reviewers don't judge the art, the team or the price.
