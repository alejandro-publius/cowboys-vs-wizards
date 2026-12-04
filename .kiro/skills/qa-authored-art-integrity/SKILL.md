---
name: qa-authored-art-integrity
description: Verify that the approved Cowboys vs. Wizards haunted Western art still ships unchanged, by comparing recorded SHA-256 digests of the title paintings and Sheriff clip, the 30 parchment prints against the hand, Character Book and Field Guide, the battlefield painting per Trail stop, the title painting fit, and art-brief drift. Use when assets/, card art, the title, the Character Book or a build step that embeds images changes, or someone asks whether the approved art was altered or misassigned. Not for creating, editing or judging new art.
license: MIT
compatibility: Digest and brief checks need only Node and shasum. The Node art tests need npm ci (three). Browser book checks need installed Google Chrome and playwright-core through npx. Writes nothing tracked except the regenerated brief, which must not change.
metadata:
  game: cowboys-vs-wizards
  version: "1"
  area: authored-art
---

# Approved art is unchanged

Read-only. Never edit, re-encode, crop or regenerate files in `assets/`. Plan any new design or asset with the user first (AGENTS.md).

## 1. Recorded digests

```sh
shasum -a 256 assets/menu/title-screen.webp assets/menu/showdown-standoff.webp assets/animations/sheriff-headShake.json
```

| File | Recorded in | Expected SHA-256 |
| --- | --- | --- |
| `assets/menu/title-screen.webp` | `assets/menu/README.md` | `964fad22d1e9f7fe09d4563b764f3ad30ed3739e0ce42af6e1cd51c64ea49f8d` |
| `assets/menu/showdown-standoff.webp` (runtime WebP) | `assets/menu/README.md` | `48a72facc7d96845108b2e6b854ea8d9d7af68f2692a1e87f52e669537f57553` |
| `assets/animations/sheriff-headShake.json` | `clipDataSha256` in `sheriff-headShake.SOURCE.json` | `de012cfb4cf95aa71db68a757d824b0ff1638fb1abcaf5e08aa47b96a5e7bd36` |

A mismatch is a finding. Name the file and both digests; do not restore or re-export it.

## 2. Prints, books and battlefields

- `node --test tests/match/showdown-hand-faces.test.js` checks that all 30 parchment prints match their hand, illustration, cost, statistics and full rules.
- `node --test tests/match/character-book.test.js` checks that the 30 playable prints, including both captured creatures, occupy distinct cells.
- `node --test tests/match/showdown-battlefield-art.test.js` checks that each Trail stop after the Boot Hill opening has its own set, and that each rival and Wanted hunt plays on a registered battlefield.
- Embedded atlases in Chrome: `scripts/check-character-book.mjs` hashes the scroll-art and parchment atlases each book entry uses against `assets/cards/showdown-scroll-art.webp` and `assets/cards/showdown-parchment.webp`. It runs inside the release check `node scripts/check-pages-tree.mjs --commit "$(git rev-parse HEAD)" --browser`, after `node scripts/stage-pages.mjs --commit "$(git rev-parse HEAD)"`. Quote its "field guide opens every painted card" line. Restage after any later build, because a rebuilt `dist/web/index.html` no longer matches its `build.json`.
- Book practice replay in Chrome, including printed hand faces with WebGL denied or lost: `npm run build -- --diorama --contest`, then `npx -y -p playwright-core@1.64.1 node tests/match/character-book-replay.browser.mjs dist/cowboys-vs-wizards-showdown-3d.html`. It also runs the title check below. Its last edit predates the December 3 art retirement; if it fails on a name, case or layout assertion, report that as a stale test expectation rather than an art change, and rely on the digests and Node tests above for the bytes.

## 3. Title painting and briefs

- `scripts/check-title-art.mjs` runs inside the title page, in `tests/match/character-book-replay.browser.mjs` and in `node scripts/check-pages-tree.mjs --browser`. It requires the embedded painting to decode at 1672 × 941, keep its crop ratio and stay inside the viewport. The amber spark and crystal light must sit within 2 px of their painted subjects, and reduced motion must show the still painting.
- Brief drift: `node prototypes/showdown/export-art.mjs`, then `git diff --exit-code prototypes/showdown/ART-DIRECTION.md`. Exit 0 means the briefs match `prototypes/showdown/art.js`.

## Report

Each digest as match or mismatch, the test counts, the browser check outcome and the brief diff status. Provenance and reuse rights come from the asset READMEs (`assets/menu/README.md`, `assets/cards/SCROLL-ART.md`, `assets/cards/BOUNTY-ART.md`, `assets/audio/README.md`). Say "not recorded" where they are silent.

## Limits

Matching bytes prove the shipped file is the recorded one, not that it looks right in play. Appearance and approval are Alex's call.

Sources: [assets/menu/README.md](../../../assets/menu/README.md) · [assets/animations/sheriff-headShake.SOURCE.json](../../../assets/animations/sheriff-headShake.SOURCE.json) · [assets/cards/SCROLL-ART.md](../../../assets/cards/SCROLL-ART.md) · [scripts/check-character-book.mjs](../../../scripts/check-character-book.mjs) · [docs/evidence/showdown-journal-cards.md](../../../docs/evidence/showdown-journal-cards.md)
