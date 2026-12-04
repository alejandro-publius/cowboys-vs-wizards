---
name: qa-guard-target-access
description: Check that a keyboard or assistive-technology user can find the legal attack targets on a real Cowboys vs. Wizards Showdown Bone Wall (Guard) turn and hear why other targets are blocked, in Chrome's accessibility tree and in Playwright's WebKit. Use when target selection, attack descriptions, the Guard keyword text or src/ui/showdown-screen.js change, or when the check-showdown-guard-access hook fails. Not for general focus order, Listen mode or rule changes to Guard.
license: MIT
compatibility: Run from the repository root after npm ci, with Node and installed Google Chrome. It runs playwright-core through npx; the WebKit arm also needs Playwright's WebKit build installed. Outputs go to .artifacts/showdown-guard-access/.
metadata:
  game: cowboys-vs-wizards
  version: "1"
  area: accessibility
---

# Guard target access

The route is normal entry only. A click bot wins Boot Hill and Raven Roost, takes the first offered card each time, opens The Bone Fence and plays until a Cowboy turn has a ready troop while a Bone Wall stands. From there every input is a key press.

```sh
npm run build
npx -y -p playwright-core@1.64.1 node scripts/browser-showdown-guard-access-check.mjs dist/cowboys-vs-wizards-board-duel.html --browser chrome --seed 0
npx -y -p playwright-core@1.64.1 node scripts/browser-showdown-guard-access-check.mjs dist/cowboys-vs-wizards-board-duel.html --browser webkit --seed 0
```

## What a pass shows

1. Enter on the ready troop puts focus on a Guard troop. Every Tab stop among the enemy buttons is a Guard troop. The focused target's description gives its attack preview and "A Guard stands in the way: attack it first."
2. The enemy troops and Base that cannot be chosen are disabled, and their descriptions give the same reason.
3. The polite live region announces each attack. Once no Guard is left, the next pick focuses a non-Guard target whose description no longer names a Guard.

## The hook

`.kiro/hooks/check-showdown-guard-access.json` runs `node scripts/showdown-guard-access-hook.mjs` after a write tool edits `src/ui/showdown-screen.js` or `src/game/showdown/presenter.js`. Each run appends a line to `.artifacts/kiro/showdown-guard-access-hook.log`. A line with `source: "kiro"` came from a hook event; a manual run has none. Quote that line when you claim the hook fired.

## Report

Exit status per browser, the failed assertion, the focused node's name and description, and the out directory. In WebKit, plain Tab reaches no button by macOS default, so the script uses Option+Tab. WebKit names come from the DOM's `aria-describedby` references, because Playwright's WebKit exposes no native accessibility tree.

## Limits

Neither run is a screen-reader or human test. Native Safari needs Allow Remote Automation, a global Safari setting. Do not enable it; hand Safari and VoiceOver to `qa-device-playtest-handoff`.

Sources: [docs/evidence/showdown-guard-access/README.md](../../../docs/evidence/showdown-guard-access/README.md) · [scripts/browser-showdown-guard-access-check.mjs](../../../scripts/browser-showdown-guard-access-check.mjs) · [scripts/showdown-guard-access-hook.mjs](../../../scripts/showdown-guard-access-hook.mjs)
