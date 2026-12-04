---
name: qa-play-path-smoke
description: Run the first smoke check after a Cowboys vs. Wizards Showdown interface change, using the normal Play path of the graybox or the illustrated build plus the matching Node suites. Use when someone edits src/app.js, src/ui/, src/match/ or the page build and asks whether the game still starts, opens Camp, plays Boot Hill by clicks and keeps retired lane URLs on Showdown. Not for Pages staging, deployed-site identity or replay receipts.
license: MIT
compatibility: Run from the repository root after npm ci. Needs Node and installed Google Chrome (CHROME_PATH overrides it). Writes only under dist/ and .artifacts/, which git ignores.
metadata:
  game: cowboys-vs-wizards
  version: "1"
  area: game-qa
---

# Play path smoke check

Choose the row for the files you changed. The graybox and the illustrated build share `src/app.js` and the duel screen (`src/ui/showdown-screen.js`), so a change there runs both rows.

1. Node suites (the same three the `showdown-presenter` agent's SessionStart hook runs):
   `sh scripts/check-match-ui.sh showdown` (report: `.artifacts/kiro/showdown-hook.txt`).
2. Build and browser check:

| Changed | Build | Browser check |
| --- | --- | --- |
| `src/app.js`, `src/ui/showdown-*.js`, `src/match/` | `npm run build` | `node scripts/browser-showdown-check.mjs dist/cowboys-vs-wizards-board-duel.html .artifacts/showdown-143` |
| `src/ui/showdown-3d/`, shared screen files | `npm run build -- --diorama --contest` | `node scripts/browser-showdown-first-match-check.mjs dist/cowboys-vs-wizards-showdown-3d.html .artifacts/showdown-first-match` |

For a rules or cross-module change, `npm test` runs every Node suite and the GLB structure preflight once.

## What a pass shows

- Graybox: Play on a clean profile opens the Camp and Boot Hill. Trail duels 1 and 2 are won by clicks on `?seed=0` and pay their designed cards and one-card choice. Reloads keep progress. Seat privacy, legal actions and visible feedback hold at each step. Every retired lane address (`?mode=lanes`, `match`, `ride-out`, `practice-*`, `fire-arc`, the guided duel) offers the Showdown menu.
- Illustrated: Tab and Enter reach Ride or Fight?, a target, Continue to Boot Hill and the whole first match. A pointer run takes both arms. Touch taps at 375 × 667 and 667 × 375 finish the scripted sequence.

## Report

The exit status, the check lines the script printed, the out directory, the page's 12-character build label and `git rev-parse HEAD`. On a failure, quote the failing step and selector. Report the first failure; do not change the seed or rerun until it passes.

## Limits

A click bot drove the page. The result supports claims about DOM state, focus and storage. Clarity and fun need human playtests. `scripts/stage-pages.mjs` and `scripts/check-pages-tree.mjs` are release checks; run them only when asked.

Sources: [docs/AGENT-ROUTER.md](../../../docs/AGENT-ROUTER.md) · [scripts/browser-showdown-check.mjs](../../../scripts/browser-showdown-check.mjs) · [scripts/browser-showdown-first-match-check.mjs](../../../scripts/browser-showdown-first-match-check.mjs) · [scripts/check-match-ui.sh](../../../scripts/check-match-ui.sh)
