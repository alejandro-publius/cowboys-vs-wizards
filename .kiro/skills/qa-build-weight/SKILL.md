---
name: qa-build-weight
description: Check the size of the Cowboys vs. Wizards single-file builds before and after a change, with exact byte counts, repeated embedded base64 assets of 16 KiB or more, music kept external on the staged site, and GLB sizes. Use when a change adds or embeds images, models, audio or fonts, or someone asks why the page got bigger or whether an asset was inlined twice. Not for runtime frame rate, timing or appearance.
license: MIT
compatibility: Run from the repository root after npm ci. Node and shasum only; no browser for the size checks. Build outputs stay in ignored dist/.
metadata:
  game: cowboys-vs-wizards
  version: "1"
  area: performance
---

# Build weight

Measure the base and the change with the same build commands, then compare. Build the base in a separate worktree at the base commit.

```sh
npm run build                          # dist/cowboys-vs-wizards-board-duel.html (graybox)
npm run build -- --diorama --contest   # dist/cowboys-vs-wizards-showdown-3d.html (music inlined)
node scripts/stage-pages.mjs           # dist/web/: illustrated build with --external-music
wc -c dist/cowboys-vs-wizards-board-duel.html dist/cowboys-vs-wizards-showdown-3d.html dist/web/index.html dist/web/graybox/index.html
shasum -a 256 dist/web/index.html
node scripts/check-embedded-assets.mjs dist/web/index.html dist/web/3d/index.html dist/web/graybox/index.html
node --test tests/assets/embedded-assets.test.mjs
```

## Read the output

- `check-embedded-assets` prints `no repeated embedded assets of 16 KiB or larger` per file. Otherwise it prints each repeated asset's SHA-256, decoded size and copy count, and exits 1.
- A plain `--diorama` build inlines the battlefield music. The staged root uses `--external-music`, so compare staged with staged and standalone with standalone.
- `node scripts/check-pages-tree.mjs` checks that every music file under `music/` stays out of the root HTML, and that the staged tree holds exactly the expected files.
- Model sizes: `node scripts/audit-assets.mjs` prints bytes, vertices and triangles per GLB (see `qa-glb-model-preflight`).

## Report

A table of base bytes, change bytes and the difference for each output, the SHA-256 of each, any repeated asset with its hash and copies, and the commands. Name the source file that added the bytes when you can trace it, for example by comparing the base64 hash with `shasum -a 256` of the asset.

## Limits

Size is a proxy. Startup and input timing are in `qa-first-input-timing` and `qa-page-audit`. No number here is a release gate unless a spec sets one.

Sources: [scripts/check-embedded-assets.mjs](../../../scripts/check-embedded-assets.mjs) · [scripts/build-graybox.mjs](../../../scripts/build-graybox.mjs) · [scripts/stage-pages.mjs](../../../scripts/stage-pages.mjs)
