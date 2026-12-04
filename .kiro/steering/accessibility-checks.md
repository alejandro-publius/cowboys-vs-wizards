---
inclusion: fileMatch
fileMatchPattern:
  - "src/ui/showdown-screen.js"
  - "src/ui/showdown-camp.js"
  - "src/ui/showdown-listen.js"
  - "scripts/browser-accessibility-audit.mjs"
  - "scripts/browser-page-audit.mjs"
  - "scripts/browser-showdown-keyboard-check.mjs"
  - "scripts/browser-showdown-guard-access-check.mjs"
  - "scripts/showdown-guard-access-hook.mjs"
  - "scripts/browser-showdown-play-by-ear-check.mjs"
  - ".kiro/specs/showdown-play-by-ear/**"
  - ".kiro/specs/showdown-camp-return-focus/**"
  - "docs/evidence/showdown-guard-access/**"
---

# Accessibility checks

Use when a change can move focus, change an accessible name or description, write a live region or change what Listen speaks. Automated checks use the keyboard and Chrome's accessibility tree (`AGENTS.md`).

| Change | Check |
| --- | --- |
| Focus in a duel: picks, cancel, redraws | `npm run build`, then `node scripts/browser-showdown-keyboard-check.mjs dist/cowboys-vs-wizards-board-duel.html` |
| Guard targets, disabled targets and their reasons | `npm run build`, then `npx -y -p playwright-core@1.64.1 node scripts/browser-showdown-guard-access-check.mjs dist/cowboys-vs-wizards-board-duel.html` |
| Illustrated duel by ear, live regions, Listen | `npm run build -- --diorama --contest`, then `node scripts/browser-showdown-play-by-ear-check.mjs dist/cowboys-vs-wizards-showdown-3d.html` |
| Staged landing pages | `node scripts/stage-pages.mjs --commit <sha>`, then `node scripts/browser-accessibility-audit.mjs` |
| Graybox page audit | `npm run build`, then `npx -y -p playwright-core@1.64.1 node scripts/browser-page-audit.mjs dist/cowboys-vs-wizards-board-duel.html` |

- `#sd-status` and `#sd-feedback` stay the same nodes for the whole duel. A pick, a cancel or Escape leaves both unchanged. A new event batch rewrites the feedback, and a new turn owner or result rewrites the status once (PBE-2, PBE-4).
- Slot names start with owner and position ("Your slot 1:"). The page, its accessible names and its live regions expose only the Cowboy seat's public view (PBE-3, PBE-5). Escape in a troop pick returns focus to that troop (PBE-6).
- When the control that started a duel is disabled or gone, return focus to the Camp's claim area, then the first open duel, then the first enabled button.
- Editing `src/ui/showdown-screen.js` or `src/game/showdown/presenter.js` runs the Guard check through the `check-showdown-guard-access.json` hook. Its result is in `.artifacts/kiro/showdown-guard-access-hook.log`.
- Keep a failing control with each check, as the play-by-ear run does: `--control <fault>` must make it fail with that fault's named message.
- These runs support focus, naming and announcement claims only. Screen-reader listening, Safari and phone checks are human checks; record them as pending.

Sources: [play by ear requirements](../specs/showdown-play-by-ear/requirements.md) · [Camp focus bugfix](../specs/showdown-camp-return-focus/bugfix.md) · [Guard access hook](../hooks/check-showdown-guard-access.json) · [Guard access evidence](../../docs/evidence/showdown-guard-access/README.md)
