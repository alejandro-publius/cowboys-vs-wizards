---
name: qa-layout-viewports
description: Check Cowboys vs. Wizards Showdown layout at phone and desktop sizes in Chrome's emulation, covering the title painting fit, 44 px touch targets, the compact toolbar, overlapping board targets in landscape, first-screen controls and horizontal overflow from 320 x 568 to 1440 x 900. Use when CSS, the HUD, the toolbar or touch targeting change, or a tester reports clipped labels, overlapping buttons or a tap hitting the wrong troop. Not for a physical phone, Safari or art approval.
license: MIT
compatibility: Run from the repository root after npm ci, with Node and installed Google Chrome. Uses mobile metrics, device pixel ratio 2 and touch emulation. Screenshots go to ignored .artifacts/ folders.
metadata:
  game: cowboys-vs-wizards
  version: "1"
  area: browser-ui
---

# Phone and desktop layout

## Illustrated build

```sh
npm run build -- --diorama --contest
node scripts/browser-showdown-first-match-check.mjs dist/cowboys-vs-wizards-showdown-3d.html .artifacts/showdown-first-match
```

The phone pass runs last: 375 × 667 portrait and 667 × 375 landscape, every input a touchscreen tap that the page sees as `pointerType` "touch". Title Play, Campaign, Boot Hill (`?seed=0`), summon the Sheriff, End turn, Deadeye on its target, Billy paying the Sheriff as tribute and attacking, then Back to camp and Main menu.

- In landscape, taps on both sides of the two-Skeleton overlap on fresh seed-zero deals must hit the nearest eligible troop. Each Skeleton starts on three orbs; the results must read `[2, 3]` and `[3, 2]`.
- End turn and Back to camp must be on the first screen.
- Screenshots are saved as `phone-<width>x<height>-<step>.png` in the out directory.

## Staged site sizes

`node scripts/stage-pages.mjs`, then `node scripts/check-pages-tree.mjs --browser`. Restage after any other build: a rebuilt `dist/web/index.html` no longer matches the staged `build.json`, and the check stops there. Among its checks:

- The title fits desktop, portrait and short landscape.
- At 375 × 740 a pointer reaches Ride, Continue to Boot Hill and Boot Hill on the first screen.
- At 740 × 375, Continue to Boot Hill is pressed where the screen shows it.
- Saloon home, Billy and Forge are checked at 375 × 667, 740 × 375 and 1440 × 900.

The title's own check (`scripts/check-title-art.mjs`, run inside that page) fails on page overflow, a painting outside the viewport, a changed crop ratio, or a title button under 44 × 44 px or covered at its centre.

## Graybox and reference page

`qa-page-audit` reports horizontal overflow, controls under 44 px and text under 12 px at 1440 × 900 and 390 × 844.

## Report

Viewport, step, the control and its measured box when a size or reach check fails, the screenshot names and the build label. Show screenshots to the reviewer instead of describing them as good or bad.

## Limits

Chrome's device emulation is not Safari, not an iPhone and not a finger. Physical input and readability stay open in `docs/evidence/human-device-check.md`; use `qa-device-playtest-handoff` for that session.

Sources: [scripts/browser-showdown-first-match-check.mjs](../../../scripts/browser-showdown-first-match-check.mjs) · [scripts/check-title-art.mjs](../../../scripts/check-title-art.mjs) · [docs/evidence/human-device-check.md](../../../docs/evidence/human-device-check.md)
