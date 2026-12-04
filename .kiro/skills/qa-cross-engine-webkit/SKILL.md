---
name: qa-cross-engine-webkit
description: Run the Cowboys vs. Wizards Showdown checks that use Playwright's WebKit (the engine behind Safari) for touch and keyboard play, the Outrider decision and Guard targets, and compare them with Chrome. Use when a Safari-specific bug is suspected, such as blank hand cards, 3D card layers or Tab not reaching buttons, or someone asks whether the game works in Safari before a device session. Not native Safari, not an iPhone and not a human test.
license: MIT
compatibility: Run from the repository root after npm ci on macOS, with Playwright's WebKit build installed for the playwright-core version used. Never enable Safari's Allow Remote Automation or change other system settings. Outputs go to ignored .artifacts/ folders.
metadata:
  game: cowboys-vs-wizards
  version: "1"
  area: browser-ui
---

# WebKit engine checks

| Check | Build | Command |
| --- | --- | --- |
| Outrider turns by touch at 375 × 667 and by keyboard at 1440 × 900, board compared with the engine | `npm run build` | `npx -y -p playwright-core@1.64.1 node scripts/browser-showdown-outrider-webkit.mjs dist/cowboys-vs-wizards-board-duel.html --out .artifacts/showdown-outrider-webkit` |
| Guard target focus and descriptions | `npm run build` | `npx -y -p playwright-core@1.64.1 node scripts/browser-showdown-guard-access-check.mjs dist/cowboys-vs-wizards-board-duel.html --browser webkit` |

The Outrider script also runs in-memory copies of the page with one defect each: target covered, target offscreen, or a tap or Enter on one target delivered to the other. Each must fail with the matching check. A defect that passes fails the run.

## Read the results with Chrome beside them

Run the Chrome counterpart on the same build: `node scripts/browser-showdown-outrider-check.mjs` for the Outrider and `--browser chrome` for Guard. A failure in WebKit only points to an engine difference. Earlier examples: hand cards drawn blank because 3D card layers painted in document order (`docs/evidence/webkit-smoke.md`), and plain Tab reaching no button under macOS defaults.

When the positive flow and every control fail with the same message, the harness expectation may be out of date rather than the page. Compare the failing assertion with the current markup in `src/ui/showdown-screen.js` and report both. Do not edit the check or the screen to make it pass; that is the owner's call.

## Report

The WebKit version printed by the script, each check's outcome, any failed control, the screenshot folder, and the Chrome result for the same build. Write "Playwright WebKit" every time, never "Safari".

## Limits

If Playwright's WebKit build is missing, the run cannot start. Report the check as not run; do not install browsers or change settings without the user. Native desktop Safari and iPhone Safari stay open until a person runs them (see `qa-device-playtest-handoff`).

Sources: [docs/evidence/showdown-outrider-webkit.md](../../../docs/evidence/showdown-outrider-webkit.md) · [docs/evidence/webkit-smoke.md](../../../docs/evidence/webkit-smoke.md) · [docs/evidence/showdown-guard-access/README.md](../../../docs/evidence/showdown-guard-access/README.md)
