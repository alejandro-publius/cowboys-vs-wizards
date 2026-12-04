---
name: workflow-frontier-kit-package
description: Build, check and verify the Frontier Kit npm package and the Switchyard Draft starter that the Cowboys vs. Wizards site serves under /kit/, including the offline download and checksum check. Use when someone changes packages/frontier-kit or examples/frontier-kit-consumer, asks whether the kit tarball still installs offline, wants to verify the staged or live kit downloads and SHA256SUMS, or runs the Frontier Kit package workflow locally. Not for interpreting a balance gate verdict (use the balance-gate Power) or for Boot Hill Poker checks (see workflow-frontier-kit-second-game).
license: MIT
compatibility: Node 22.18 or later and npm; the package test packs and installs offline in temporary directories. Verifying the live download makes HTTPS requests to GitHub Pages.
metadata:
  game: cowboys-vs-wizards
  area: frontier-kit
  version: "1"
---

# Frontier Kit package and downloads

Sources: [kit README](../../../packages/frontier-kit/README.md), [API](../../../packages/frontier-kit/API.md)
and [download verification](../../../docs/evidence/frontier-kit-public-download.md).

## Package checks

| Command | What it proves |
| --- | --- |
| `node --test tests/game/frontier-kit-package.test.js` | packs from clean inputs, installs offline in a separate Git game, runs Switchyard and repacks without the source (CI workflow `frontier-kit-package.yml`) |
| `node --test tests/game/frontier-kit-seeded-rng.test.js` | the shared `mulberry32` entry points against an independent oracle |
| `node --test tests/game/dec4-frontier-kit.test.js` | recorded Showdown and Poker outcomes on the shared generator; it took about four minutes here |
| `node --test tests/game/frontier-balance-gate.test.js` | the gate's exit 0, 2 and 1 cases, including invalid evidence |
| `node packages/frontier-kit/examples/lantern-race/demo.mjs` | four controls give their expected gate exits and byte-identical evidence; prints `DEMO OK` |

The package's `prepack` writes `dist/` beside the sources. Run packing only through the test or the
staging script, which copy the package to a disposable directory first. `pack-inputs.json` lists
external files the package bundles, such as the Night Shift contract.

## Downloads

```sh
node scripts/stage-pages.mjs --commit "$(git rev-parse HEAD)"
node scripts/verify-frontier-kit-download.mjs dist/web/kit
node scripts/verify-frontier-kit-download.mjs --live
```

The verifier serves or fetches `frontier-kit.tgz`, `switchyard-draft.tgz` and `SHA256SUMS`, checks the
checksums, installs each archive offline with an empty npm cache and runs the starter's tests. `--live`
uses the public site and is valid only for a deployed build that includes the downloads. Each published
build has its own `SHA256SUMS`; byte-identical archives across toolchains are not promised.

## Boundaries

Showdown and Poker share only the paired-cohort audit and the seeded generator. The kit imports neither
game, and neither game imports the other. Keep it that way.
