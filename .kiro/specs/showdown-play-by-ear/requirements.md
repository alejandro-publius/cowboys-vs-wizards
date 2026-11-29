# Showdown play by ear

## Introduction

A keyboard and screen-reader player should be able to finish one illustrated Boot Hill duel on the ordinary route:
title **Camp**, the Camp's **Play Boot Hill**, then the duel to its result. The illustrated build draws the board in a
canvas, but the native Showdown controls (`src/ui/showdown-screen.js`) still hold every move. They sit as transparent
buttons over the 3D pads, and the text regions are visually hidden.

Inspection at `d06c1d1` (Chrome accessibility tree, `?seed=0`, Camp route) found most of the path in place: playable
hand cards are buttons named "Play <card>" and describe their rules, **Hand rules** lists every hand card, a picked
troop moves focus to its first legal target, targets describe the attack forecast, Escape cancels a pick and returns
focus to the control that opened it, `#sd-status` (`role="status"`) carries the turn owner and the winner, and
`#sd-feedback` (`aria-live="polite"`) carries each batch of events, the Wizards' turn included. Two gaps remained:

- Every redraw rewrote both live regions, so picking a troop, cancelling or pressing Escape repeated the last turn
  line and the last event batch.
- A board slot's accessible name was its card text only ("Skeleton ● Troop · Undead …"). A listener could not tell
  whose troop it was, or which slot.

The rules, the Wizard bot, seat privacy, art, pointer and touch handling and saved careers are out of scope and
must not change.

## Requirements

- PBE-1: THE illustrated Boot Hill duel opened by keyboard from title **Camp** and the Camp's **Play Boot Hill** SHALL
  be playable to its result with Tab, Shift+Tab, Enter and Escape: playing hand cards, choosing tributes and legal
  targets, attacking, ending the turn, and reaching a result control.
- PBE-2: WHEN the duel redraws without a new batch of engine events (a pick, a cancel, Escape), THE duel screen SHALL
  leave `#sd-status` and `#sd-feedback` unchanged. WHEN a new batch is recorded, `#sd-feedback` SHALL be rewritten even
  if its words equal the previous batch's. WHEN the turn owner or the result changes, `#sd-status` SHALL be rewritten
  once.
- PBE-3: THE accessible name of each board slot SHALL begin with its owner and position ("Your slot 1:",
  "Wizards' slot 2:") followed by the slot's existing text. The button's own text SHALL stay as it was.
- PBE-4: `#sd-feedback` and `#sd-status` SHALL be the same element nodes from the duel's first turn to its result,
  exposed in Chrome's accessibility tree as a polite live region and a status region. The feedback SHALL report the
  Wizards' actions after End turn, and the status SHALL name whose turn it is and, at the end, the winner.
- PBE-5: THE duel screen SHALL expose only the Cowboy seat's public view: no Wizard hand card, face-down trap or deck
  card id or name appears in the page, the accessibility names or the live regions beyond what the public events and
  the board show.
- PBE-6: Escape during a troop pick SHALL cancel it, leave the live regions unchanged and return focus to the troop
  that opened it. Escape in **Hand rules** SHALL close it and return focus to its summary.
