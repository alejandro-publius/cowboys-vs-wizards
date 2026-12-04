---
name: qa-keyboard-focus
description: Check keyboard-only play and focus handling in Cowboys vs. Wizards Showdown, so focus survives every redraw, a pick moves focus to its first legal choice, Escape or Cancel returns it, and pointer clicks never move focus or scroll. Covers the graybox duel, the illustrated title through Boot Hill, Camp return focus and the Sheriff's Ledger. Use when focus, tab order, Escape, Cancel or a redraw changes, or a tester reports lost focus. Not for screen-reader wording, Guard reasons or contrast.
license: MIT
compatibility: Run from the repository root after npm ci, with Node and installed Google Chrome. Every key is a CDP key event in a fresh headless profile. Outputs go to ignored .artifacts/ folders.
metadata:
  game: cowboys-vs-wizards
  version: "1"
  area: accessibility
---

# Keyboard focus across redraws

Every render replaces the board and hand buttons, so focus has to be placed again each time.

| Surface | Build | Check |
| --- | --- | --- |
| Graybox Boot Hill (`?seed=0`): Tab, Shift+Tab, Enter and Escape only, then a mouse pass | `npm run build` | `node scripts/browser-showdown-keyboard-check.mjs dist/cowboys-vs-wizards-board-duel.html .artifacts/showdown-keyboard` |
| Illustrated title: Play, Ride or Fight?, a target, Continue to Boot Hill and the whole first match by Tab and Enter, with live-region timing | `npm run build -- --diorama --contest` | `node scripts/browser-showdown-first-match-check.mjs dist/cowboys-vs-wizards-showdown-3d.html .artifacts/showdown-first-match` |
| Sheriff's Ledger at 390 × 844 and 1440 × 900: Tab order from the Camp's entry focus, Enter opens and closes, nothing wider than the viewport | `npm run build` | `node scripts/browser-ledger-check.mjs dist/cowboys-vs-wizards-board-duel.html .artifacts/sheriffs-ledger` |
| Deck builder by keyboard: Build deck, change, Cancel, Save, focus back on Build deck | `npm run build` | `node scripts/browser-showdown-deck-check.mjs dist/cowboys-vs-wizards-board-duel.html` |

The Camp return-focus bugfix spec (`.kiro/specs/showdown-camp-return-focus/bugfix.md`) uses step 4b of the keyboard check as its regression.

## What a pass shows

- After every key press, focus is on a usable duel button. Starting a pick moves focus to its first legal choice. Cancelling returns focus to the card or troop that opened the pick.
- In the illustrated check, Enter on Ride or Fight? lands on the Outrider. After every play, attack and End turn, focus is on a usable duel control. The Continue offer is announced once per challenge deal, without moving focus.
- The mouse pass never moves focus or scrolls the page.

## Report

The exit status, the step and key at the first failure, the focused element's name at that moment, the out directory and the build label.

## Limits

Chrome only. The WebKit keyboard paths are in `qa-guard-target-access` and `qa-cross-engine-webkit`. No human or screen reader is involved.

Sources: [scripts/browser-showdown-keyboard-check.mjs](../../../scripts/browser-showdown-keyboard-check.mjs) · [scripts/browser-showdown-first-match-check.mjs](../../../scripts/browser-showdown-first-match-check.mjs) · [docs/evidence/kiro-overnight-qa-camp-focus.md](../../../docs/evidence/kiro-overnight-qa-camp-focus.md) · [docs/evidence/night-shift-sheriffs-ledger.md](../../../docs/evidence/night-shift-sheriffs-ledger.md)
