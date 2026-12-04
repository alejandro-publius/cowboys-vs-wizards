---
name: qa-seat-privacy
description: Check that hidden Cowboys vs. Wizards Showdown information never reaches the page, covering the Wizard hand, face-down traps, deck order, public graveyards, the Raise target and the two-player pass screen. Use when a board zone, hand, trap, graveyard, two-player or seat-view change lands, or someone asks whether the opponent's cards can leak through the DOM or accessibility tree. Not for bot strategy, rule changes or balance.
license: MIT
compatibility: Run from the repository root after npm ci, with Node and installed Google Chrome. The board-zones check runs playwright-core through npx. Outputs go to ignored .artifacts/ folders.
metadata:
  game: cowboys-vs-wizards
  version: "1"
  area: game-qa
---

# Seat privacy on the page

Public: both graveyards in discard order (newest first), the card Raise would return, hand and deck counts, and a face-down trap shown only as set. Hidden: the opponent's hand identities, face-down trap identities and both deck orders. `viewFor` in `src/game/showdown/contract.js` defines the seat view; the page must not show more.

1. Node: `node --test tests/match/showdown-zones.test.js tests/match/showdown-board-zones.test.js tests/match/showdown-wizard-seat.test.js tests/match/showdown-session.test.js`
2. Zones in Chrome, with legal moves only:
   `node scripts/build-graybox.mjs --hosted`, then
   `npx -y -p playwright-core@1.64.1 node scripts/browser-showdown-board-zones.mjs --page dist/web/index.html --require-zones --out .artifacts/board-zones.json`
3. Controls: rerun step 2 with `--witness leak-name`, `--witness break-pile` and `--witness break-move`. Each must exit 1. A witness that exits 0 means the check cannot see that fault; report it as a failed check.
4. Two players on one device: `MODES=hotseat node scripts/browser-showdown-modes-check.mjs dist/cowboys-vs-wizards-board-duel.html` (after `npm run build`). The curtain hides the table with no hand in the page, and each turn shows only the active seat's hand.
5. Illustrated duel: the play-by-ear check (PBE-5, see `qa-play-by-ear`) and the first-match check both fail if a Wizard card id reaches the page.

## Report

The route, the seat, the zone and the selector or accessibility node where hidden text appeared, plus the exit status of each run and each witness. Name the leaked card; the full hand or deck order is not needed.

## Limits

The engine-side counterpart, whether the beginner Wizard's choice depends on unseen cards, is `node --test tests/game/beginner-hidden-info.property.test.js` (BSP-1 to BSP-4). These checks inspect the DOM and Chrome's accessibility tree. They do not test a screen reader or a person looking over a shoulder.

Sources: [tests/match/showdown-zones.test.js](../../../tests/match/showdown-zones.test.js) · [scripts/browser-showdown-board-zones.mjs](../../../scripts/browser-showdown-board-zones.mjs) · [docs/evidence/antigravity-issue-223-hidden-info.md](../../../docs/evidence/antigravity-issue-223-hidden-info.md)
