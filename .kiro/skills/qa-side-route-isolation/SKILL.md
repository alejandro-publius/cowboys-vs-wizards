---
name: qa-side-route-isolation
description: Verify that a Cowboys vs. Wizards Showdown side route (the Outrider turns, the Dragon experiment turns, the Wizard preview or the saved Wizard lesson) opens from Camp and from its direct URL, survives Retry, reload and browser Back, and leaves the saved Cowboy career byte-identical. Use when one of those routes or its Camp control changes, or a tester reports lost progress after visiting one. Not for ride or fight advice, Outrider gate outcomes, practice-deal receipts or lesson policy.
license: MIT
compatibility: Run from the repository root after npm ci, with Node and installed Google Chrome. The Wizard preview and lesson checks run playwright-core through npx. Outputs go to ignored .artifacts/ folders.
metadata:
  game: cowboys-vs-wizards
  version: "1"
  area: game-qa
---

# Side routes leave the career alone

Each check writes a career first, plays the route through its normal entry and its direct URL, and compares the stored keys afterwards. Run the Node suites, then the row for the route you changed.

```sh
node --test tests/match/showdown-outrider-gate.test.js tests/match/showdown-turn.test.js tests/match/showdown-wizard-campaign.test.js tests/match/showdown-wizard-seat.test.js tests/match/wizard-lesson-ui.test.js
```

| Route | Entries | Build, then check |
| --- | --- | --- |
| Outrider turns (K-011) | Camp control, `?outrider=<case>` | `npm run build`, then `node scripts/browser-showdown-outrider-check.mjs dist/cowboys-vs-wizards-board-duel.html` |
| Outrider fixture page | test page only | `node scripts/build-graybox.mjs --outrider-fixture tests/fixtures/outrider-gate`, then `node scripts/browser-showdown-outrider-check.mjs .artifacts/outrider-fixture/graybox.html .artifacts/showdown-outrider --fixture tests/fixtures/outrider-gate` |
| Dragon experiment turns (K-095, K-008) | `#camp-turn-dragon`, `#camp-turn-dragon-70`, `?turn=dragon-c5`, `?turn=dragon-c5-70` | `npm run build`, then `node scripts/browser-showdown-turn-check.mjs dist/cowboys-vs-wizards-board-duel.html` |
| Wizard preview | `#camp-wizard`, `?wizard=1` | `node scripts/build-graybox.mjs --hosted`, then `npx -y -p playwright-core@1.64.1 node scripts/browser-showdown-wizard-check.mjs --page dist/web/index.html --out .artifacts/wizard-preview-check.json` |
| Saved Wizard lesson on `/graybox/`, `/` and `/3d/` | `#camp-wizard-lesson`, `?lesson=saved` | `node scripts/stage-pages.mjs` (after the `--hosted` build, which overwrites `dist/web/index.html`), then `npx -y -p playwright-core@1.64.1 node scripts/browser-wizard-lesson-check.mjs` |

The lesson check reads `.artifacts/wizard-lesson/native-bait-episode.json` and `native-training-receipt.json` before any `--only` filter applies, so every lesson check needs both. They come from a native Kiro lesson run. If they are absent, the script throws ENOENT and exits 1 before any browser check; report the lesson row as not run with that path. Never write stand-ins: the check would then show a lesson no Kiro run produced.

## What a pass shows

- The career written before the run is byte-identical after it. The Wizard preview writes only `cvw-showdown-wizard-preview-v1` and no playtest line.
- An Outrider or turn id outside the allowlist opens the normal menu, and the rest of Camp stays usable.
- Retry and Back to camp work. Browser Back from `?turn=` reaches the earlier root document with the duel closed. The script records which entry then shows, because file:// and HTTP restore differently.

## Report

Each check's exit status and failed assertion, the out directory and the build label. The Wizard preview prints PASS or FAIL per check (`new-cowboy`, `direct`, `camp`, `track`, `routes`). With its inputs present, the lesson check exits 2 for a missing or stale staged page and 3 when Playwright or Chrome is unavailable.

## Limits

These checks do not judge who wins a branch. `node scripts/outrider-gate.mjs` replays outcomes, and the `showdown-ride-decision` Power skill answers ride questions. Practice deals 0 and 60 have their own replay Workflow. Scripted Chrome says nothing about clarity or fun.

Sources: [docs/evidence/showdown-turn-k095.md](../../../docs/evidence/showdown-turn-k095.md) · [docs/evidence/outrider-gate.md](../../../docs/evidence/outrider-gate.md) · [scripts/browser-showdown-wizard-check.mjs](../../../scripts/browser-showdown-wizard-check.mjs) · [docs/evidence/wizard-lesson-browser-check.md](../../../docs/evidence/wizard-lesson-browser-check.md)
