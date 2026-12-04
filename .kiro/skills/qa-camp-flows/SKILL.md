---
name: qa-camp-flows
description: Check Cowboys vs. Wizards Showdown Camp progression in a real browser, covering the Trail first hour, the deck builder feeding the next duel, rivals, Wanted hunts and captures, packs, best of three, two players, save codes, the leaderboard and the /showdown/ reference page. Use when a Camp, Trail, deck builder, Wanted or save-code change needs its acceptance check, or someone asks whether progress, rewards and saves still work. Not for card balance, stat changes or replay receipts.
license: MIT
compatibility: Run from the repository root after npm ci, with Node and installed Google Chrome. The Wanted journey also needs playwright-core through npx and CHROME_PATH set to that Chrome. Outputs go to ignored .artifacts/ folders.
metadata:
  game: cowboys-vs-wizards
  version: "1"
  area: game-qa
---

# Camp progression checks

Run the Node suites, then only the browser rows for the feature you touched. Each browser check uses a fresh profile and presses visible, enabled, topmost controls. Expected rewards and saves come from `prototypes/showdown/progress.js`.

```sh
node --test tests/match/showdown-campaign.test.js tests/game/showdown-campaign-store.test.js tests/match/showdown-modes.test.js tests/game/bounty.test.js tests/match/showdown-earned.test.js
```

| Feature | Build first | Browser check |
| --- | --- | --- |
| Trail first hour: a new player, and a lane veteran whose keepsake must survive | `npm run build` | `node scripts/browser-showdown-trail-check.mjs dist/cowboys-vs-wizards-board-duel.html` |
| The deck saved after Raven Roost is the deck The Bone Fence deals | `npm run build` | `node scripts/browser-showdown-deck-check.mjs dist/cowboys-vs-wizards-board-duel.html`, then the same with `DECK_CHECK_EXPECT=default` and with `DECK_CHECK_EXPECT=offByOne`; both must fail |
| Camp modes: gated, packs, builder, rival, bounty, bo3, hotseat, evenfight, earned, saves, transfer | `npm run build` | `node scripts/browser-showdown-modes-check.mjs dist/cowboys-vs-wizards-board-duel.html`; a subset with `MODES=rival,bounty` |
| Best of three, two players and save transfer on the illustrated table | `npm run build -- --diorama --contest` | `MODES=bo3,hotseat,transfer node scripts/browser-showdown-modes-check.mjs dist/cowboys-vs-wizards-showdown-3d.html` |
| Leaderboard from Camp and `?room=leaderboard`, both builds | `node scripts/stage-pages.mjs` | `node scripts/check-pages-tree.mjs --leaderboard-only` |
| Wanted poster to a captured card in a saved 16-card deck | `npm run dev -- --port 8000` (stages, serves 127.0.0.1 only) | see "Wanted journey" below |
| Reference page at `/showdown/` | `node prototypes/showdown/build.mjs` | the one `prototypes/showdown/*-browser-check.mjs` for that screen: access, bo3, campaign, hotseat, onboarding or savecode |

## Wanted journey

This script loads `playwright-core` with a plain `require` from its own folder, so `npx -p` alone does not reach it. Point `NODE_PATH` at the npx package folder:

```sh
CHROME_PATH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" npx -y -p playwright-core@1.64.1 \
  sh -c 'NODE_PATH="$(dirname "$(dirname "$(command -v playwright-core)")")" node scripts/browser-showdown-bounty-journey.mjs http://127.0.0.1:8000/'
```

## Report

For each row, the exit status, the check names printed, the out directory and the page's build label. Report the deck check's positive run with both negative controls. A control that passes invalidates the positive run. The Trail check replays a lost duel as a rematch and reports the loss; that alone is not a defect.

## Limits

These are scripted flow and storage checks. No human played, so they say nothing about clarity, pacing or fun. The release check `node scripts/check-pages-tree.mjs --browser` also earns both Wanted captures through `scripts/check-wanted-collection.mjs`; leave that run to release review.

Sources: [scripts/browser-showdown-modes-check.mjs](../../../scripts/browser-showdown-modes-check.mjs) · [scripts/browser-showdown-trail-check.mjs](../../../scripts/browser-showdown-trail-check.mjs) · [docs/evidence/showdown-camp-leaderboard.md](../../../docs/evidence/showdown-camp-leaderboard.md) · [docs/evidence/wanted-field-guide.md](../../../docs/evidence/wanted-field-guide.md) · [prototypes/showdown/README.md](../../../prototypes/showdown/README.md)
