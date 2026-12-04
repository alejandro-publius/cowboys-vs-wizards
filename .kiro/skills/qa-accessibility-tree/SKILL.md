---
name: qa-accessibility-tree
description: Audit the staged Cowboys vs. Wizards site routes with Chrome's accessibility tree, covering landmarks, names, roles, broken ARIA references, duplicate ids, live regions and modal focus on the title, Modes, Outrider, Saloon, Replay Room, Even Fight, graybox, /showdown/ and /poker/. Use when markup, ARIA, headings or dialogs change, or someone asks whether a route is accessible to assistive technology. Not for Guard target reasons, the full keyboard duel, contrast and touch-target sizes, or a screen-reader session.
license: MIT
compatibility: Run from the repository root after npm ci, with Node and installed Google Chrome. Reads a staged dist/web tree and writes one JSON report under .artifacts/. Uses no VoiceOver or system setting.
metadata:
  game: cowboys-vs-wizards
  version: "1"
  area: accessibility
---

# Accessibility tree audit of the staged routes

```sh
node scripts/stage-pages.mjs --commit "$(git rev-parse HEAD)"
node scripts/browser-accessibility-audit.mjs --dir dist/web --out .artifacts/accessibility-audit.json
```

The audit waits for generated, route-specific content on each route, so a static shell or loading screen cannot pass. Routes: `title-3d`, `title-play` (Modes), `outrider` and `outrider-challenge` (`?outrider=case-e`), `saloon-review`, `replay-room`, `even-fight` (`?even-fight=1&seed=3`), `graybox-title`, `reference-showdown` and `boot-hill-poker`.

## What it asserts

- One main landmark per route. A modal route has one named dialog with the background excluded.
- Every control role has an accessible name. No duplicate ids, and no `aria-*` reference points at a missing id.
- Polite live regions exist where the route announces play.
- The Card gallery launcher is a button and opens a dialog named "Character book" with focus inside it.
- Hand buttons are named "Play <card>" and describe their rule.
- On a Guard turn the Bone Wall has keyboard focus as the only legal target, and its description gives the Guard reason.

## Report

The exit status, each `violations` entry as `<route>: <issue>`, the report path and the staged `build.json` commit. The script throws on the first assertion that fails and lists every collected violation. A route that never became ready is a failure, not a skip.

## Related checks

- Guard target reasons by keyboard (Chrome and WebKit): `qa-guard-target-access`.
- A full Boot Hill duel decided only from the accessibility tree: `qa-play-by-ear`.
- Contrast, text size, touch targets and focus indicators: `qa-page-audit`.

## Limits

This reads Chrome's accessibility tree over the DevTools protocol. It is not a VoiceOver, NVDA or human assistive-technology test. Leave VoiceOver and macOS settings to the user, and hand physical screen-reader checks to `qa-device-playtest-handoff`.

Sources: [scripts/browser-accessibility-audit.mjs](../../../scripts/browser-accessibility-audit.mjs) · [docs/evidence/antigravity-saloon-mischief-accessibility.md](../../../docs/evidence/antigravity-saloon-mischief-accessibility.md)
