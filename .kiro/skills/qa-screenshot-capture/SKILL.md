---
name: qa-screenshot-capture
description: Capture reproducible Cowboys vs. Wizards Showdown screenshots and key frames for review from the checked-in harnesses, recording build label, HTML SHA-256, route, seed, viewport and motion setting with every image. Covers the Update Arcs gallery, Camp and Sheriff's Ledger frames, phone first-match shots, Singularity frames and the cue review sheet. Use when someone needs screenshots for a PR, a visual review or an evidence note. Not for judging appearance, generating new art or changing assets.
license: MIT
compatibility: Run from the repository root after npm ci, with Node and installed Google Chrome. Images go to ignored .artifacts/ folders. Copy a file into docs/ only when the task owner asks for tracked evidence.
metadata:
  game: cowboys-vs-wizards
  version: "1"
  area: screenshots
---

# Screenshots and key frames

Use an existing harness so the image comes from the normal route on a known build. Do not hand-drive a browser for evidence shots.

| Need | Build | Command (output) |
| --- | --- | --- |
| Update Arcs gallery at 1440 × 900, 375 × 667 and 740 × 375, plus the Frostcrown preview | `node scripts/stage-pages.mjs` | `node scripts/check-pages-tree.mjs --arc-screenshots` (`.artifacts/update-arc-screenshots/Showdown_Update_Arcs_{Desktop,Portrait,Landscape}.png`, `Showdown_Frostcrown_Preview.png`) |
| Camp, Ledger opened, run and review as JPEG key frames at 1440 × 900, with SHA-256 and visible text in `frames.json` | `npm run build` | `node scripts/browser-ledger-check.mjs dist/cowboys-vs-wizards-board-duel.html .artifacts/sheriffs-ledger --frames` (`frames/*.jpg`) |
| Phone first-match steps, portrait and landscape | `npm run build -- --diorama --contest` | `node scripts/browser-showdown-first-match-check.mjs dist/cowboys-vs-wizards-showdown-3d.html .artifacts/showdown-first-match` |
| Singularity gallery replay, both motion settings | `npm run build -- --diorama --contest` | `node scripts/browser-showdown-singularity.mjs dist/cowboys-vs-wizards-showdown-3d.html .artifacts/singularity` |
| Ten cue kinds at 0, 100 and 700 ms with a review sheet | `npm run build` | `node scripts/browser-showdown-cue-strip.mjs dist/cowboys-vs-wizards-board-duel.html .artifacts/cue-media` |
| Outrider landing and turns | `npm run build` | `node scripts/browser-showdown-turn-check.mjs dist/cowboys-vs-wizards-board-duel.html .artifacts/showdown-turn` |

Always pass the out directory. The cue strip's default is `../cue-media`, outside the checkout. Stage last before the Update Arcs row: `node scripts/build-graybox.mjs --hosted` also writes `dist/web/index.html`, and the Pages check then refuses the mismatched `build.json`.

## Record with every image set

- `git rev-parse HEAD`, the page's 12-character build label, and `shasum -a 256 <built html>`.
- Route and query (`?seed=`, `?practice=`, `?gallery=arcs`), viewport, device pixel ratio, and normal or reduced motion.
- The command line and its exit status. A screenshot from a failed run is not evidence of the passing state.

## Limits

A harness screenshot shows what Chrome rendered at that moment. Whether it looks right, reads clearly or matches the approved art is Alex's call; use `qa-authored-art-integrity` for byte checks. Keep raw captures and profiles out of commits. Follow `docs/evidence/` conventions for anything tracked.

Sources: [scripts/check-pages-tree.mjs](../../../scripts/check-pages-tree.mjs) · [scripts/browser-ledger-check.mjs](../../../scripts/browser-ledger-check.mjs) · [docs/evidence/showdown-singularity-gallery-recheck.md](../../../docs/evidence/showdown-singularity-gallery-recheck.md) · [docs/evidence/showdown-cue-strip.md](../../../docs/evidence/showdown-cue-strip.md)
