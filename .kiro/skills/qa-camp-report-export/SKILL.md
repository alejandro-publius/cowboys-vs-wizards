---
name: qa-camp-report-export
description: Check the Cowboys vs. Wizards Showdown Camp playtest report that testers copy and paste, so it names the build each duel was finished under and copies only public fields with no stored private text. Use when src/match/showdown-playtest.js, src/game/showdown/playtest.js, the build label or Copy report changes, or someone asks whether a pasted report can be trusted or leaks data. Not for reproducing the reported bug itself or the leaderboard.
license: MIT
compatibility: Run from the repository root after npm ci, with Node and installed Google Chrome. The build-label comparison needs a second graybox built from an older commit in a separate worktree. Outputs go to ignored .artifacts/ folders.
metadata:
  game: cowboys-vs-wizards
  version: "1"
  area: browser-ui
---

# Camp playtest report

1. Node: `node --test tests/match/showdown-playtest.test.js tests/assets/graybox-build-label.test.mjs`
2. Privacy of Copy report (K-094):
   `npm run build`, then `node scripts/browser-showdown-camp-export-check.mjs dist/cowboys-vs-wizards-board-duel.html .artifacts/showdown-camp-export`
3. Build attribution across builds (K-087): build an older graybox (`npm run build` in a separate worktree at an earlier commit, then copy its `dist/cowboys-vs-wizards-board-duel.html` to `.artifacts/older.html`), then
   `node scripts/browser-showdown-build-check.mjs .artifacts/older.html dist/cowboys-vs-wizards-board-duel.html .artifacts/showdown-build-k087`

## What a pass shows

- The clipboard text equals the Camp's report box. It lists each logged duel's name, outcome, turns, time and "read the rules", the build lines and the career totals.
- None of the planted canary strings appear: extra log fields, run and duel ids, a non-label build value, two-player hand fields, extra save fields, the lane profile, unrelated keys, sessionStorage or a cookie.
- The controls hold. Every canary is read back from storage right before Copy, the planted public fields do appear, and the clipboard holds the duel this run played. Without them, an empty copy would pass trivially.
- Build lines read like `Duels by build: 1 build not recorded; 2 on <label>`. Only labels matching `^[0-9a-f]{12}(\+local)?$` are stored, and a duel is never credited to the wrong build.

## Report

Check counts and exit statuses, both page labels, and any canary found with the field it came from.

## Limits

When an older build adds a duel, it rewrites the log through its own filter, so newer lines read "build not recorded". That is expected. These are scripted checks; no tester pasted anything.

Sources: [docs/evidence/showdown-camp-export-privacy.md](../../../docs/evidence/showdown-camp-export-privacy.md) · [docs/evidence/showdown-build-identity-k087.md](../../../docs/evidence/showdown-build-identity-k087.md)
