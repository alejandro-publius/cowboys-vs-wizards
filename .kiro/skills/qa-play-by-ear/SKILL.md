---
name: qa-play-by-ear
description: Run the Cowboys vs. Wizards Showdown play-by-ear acceptance (PBE-1 to PBE-6), one illustrated Boot Hill duel won by keyboard using only what Chrome's accessibility tree and the two live regions expose, with Listen mode's speech recorded at the Web Speech boundary. Use when slot names, the feedback and status live regions, Escape handling or src/ui/showdown-listen.js change, or someone asks whether a blind player can follow and win the duel. Not for a real screen-reader session.
license: MIT
compatibility: Run from the repository root after npm ci, with Node and installed Google Chrome on a file:// build. Speech is recorded, never voiced. Outputs go to .artifacts/showdown-play-by-ear/.
metadata:
  game: cowboys-vs-wizards
  version: "1"
  area: accessibility
---

# Play Boot Hill by ear

The spec is `.kiro/specs/showdown-play-by-ear/` (requirements PBE-1 to PBE-6).

```sh
npm run build -- --diorama --contest
node scripts/browser-showdown-play-by-ear-check.mjs dist/cowboys-vs-wizards-showdown-3d.html .artifacts/showdown-play-by-ear
```

Then run the red half of each red/green control. Each one injects a page fault, and the run passes (exit 0) only when the main check fails with the message the script names, printing `control <name>: failed as intended`:

```sh
node scripts/browser-showdown-play-by-ear-check.mjs dist/cowboys-vs-wizards-showdown-3d.html .artifacts/showdown-play-by-ear --control mute-ready
node scripts/browser-showdown-play-by-ear-check.mjs dist/cowboys-vs-wizards-showdown-3d.html .artifacts/showdown-play-by-ear --control drop-focus
node scripts/browser-showdown-play-by-ear-check.mjs dist/cowboys-vs-wizards-showdown-3d.html .artifacts/showdown-play-by-ear --control speak-draw
```

## What a pass shows

- Title Camp, then Play Boot Hill (`?seed=0`), then the whole duel with Tab, Shift+Tab, Enter and Escape only. Every move is chosen from the focused control's role, name and description and from what `#sd-status` and `#sd-feedback` announce. The policy reads no data attribute, class or hidden text.
- A pick, a cancel or Escape adds nothing to the live regions. Each new event batch and each change of turn owner is written once (PBE-2, PBE-4).
- Slot names say whose slot it is (PBE-3). The Wizard hand is a count, and no Wizard card id reaches the page (PBE-5).
- Listen stays silent until its button is pressed by keyboard. It then speaks only lines the feedback has just announced, never a draw, arrival, tribute or set card. Stop listening cancels.

## Report

The duel result, the move count, each control's outcome and the out directory. A control run that exits non-zero means the check could not see that fault; report it as a failure of the check.

## Limits

This is an automated check of what the page exposes, not a screen-reader or human test. The phone and desktop Listen replay is in `qa-audio-cues`. Physical VoiceOver checks belong to `qa-device-playtest-handoff`, run by the device owner.

Sources: [.kiro/specs/showdown-play-by-ear/requirements.md](../../../.kiro/specs/showdown-play-by-ear/requirements.md) · [docs/evidence/kiro-boot-hill-keyboard.md](../../../docs/evidence/kiro-boot-hill-keyboard.md) · [scripts/browser-showdown-play-by-ear-check.mjs](../../../scripts/browser-showdown-play-by-ear-check.mjs)
