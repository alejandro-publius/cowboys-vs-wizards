---
name: qa-motion-cue-timing
description: Verify that Cowboys vs. Wizards Showdown combat motion follows the engine. Covers attack cue sources and orb timing at contact, the graybox cue strip at 0, 100 and 700 ms under normal and reduced motion, painted cues in real play, and the Singularity gallery replay against its engine example. Use when src/ui/showdown-cues.js, src/ui/showdown-3d/ effects, presentation beats, pace or reduced-motion handling change, or someone asks whether an orb changes before contact. Not for approving how an effect looks.
license: MIT
compatibility: The attack-cue check and the cue and pace suites need only Node. The 3D presentation suite needs npm ci (three). Browser checks need installed Google Chrome. Outputs go to ignored .artifacts/ folders. Motion is sampled by script, never judged by eye here.
metadata:
  game: cowboys-vs-wizards
  version: "1"
  area: motion
---

# Motion follows the engine

The renderer shows the engine's before and after values and never decides an outcome. Run the data check first, then the browser rows for the layer you changed.

1. Data (no browser): `node scripts/check-showdown-attack-cues.mjs`. It replays the attack gallery fixtures through `presentationBeats()` and checks each cue's source card, attack versus counter, and every orb before and at contact. It must end `attack cues: pass`, and every negative control must print `CAUGHT`. Add `--json` for the full report.
2. Node: `node --test tests/match/showdown-cues.test.js tests/match/showdown-pace.test.js tests/match/showdown-3d-presentation.test.js`

| Layer | Build | Browser check |
| --- | --- | --- |
| Graybox cues painted in real play (`?seed=1`), every cue kind on a harness page, rapid actions, reduced motion | `npm run build` | `node scripts/browser-showdown-cues-check.mjs dist/cowboys-vs-wizards-board-duel.html .artifacts/showdown-cues` |
| Ten cue kinds sampled at 0, 100 and 700 ms with normal and reduced motion, checked on rendered pixels, plus a review sheet | `npm run build` | `node scripts/browser-showdown-cue-strip.mjs dist/cowboys-vs-wizards-board-duel.html .artifacts/cue-media` |
| Singularity gallery: Sheriff orbs read 3/3/3 then 2/2/2 with no mixed sample, Skeleton buried, Dragon on 4, both motion settings | `npm run build -- --diorama --contest` | `node scripts/browser-showdown-singularity.mjs dist/cowboys-vs-wizards-showdown-3d.html .artifacts/singularity`; add `--check-reel-stop` to also stop the reel |
| Singularity in a live Dry Gulch duel on desktop and phone | same build | `node scripts/browser-showdown-singularity.mjs dist/cowboys-vs-wizards-showdown-3d.html .artifacts/singularity-duel --duel` |

The cue strip's negative control removes the cue outline. The pixel check must fail on it while the class, banner and log line still match. Its fixture events are synthetic and need not be legal plays; say so when you cite them.

## Report

Pass or fail per check with the failing cue, slot, expected and observed orbs, and the time from cue start. Also report the frame counts the Singularity check records, the build label and HTML SHA-256, and normal or reduced motion. KNA-12 lists the fields an art clip offered as gameplay evidence must carry.

## Limits

Headless Chrome has no display, so times are animation frames, not photon times. These checks show timing and values. Whether the motion reads clearly at phone size, or looks right, is Alex's review; `docs/design/showdown-vfx-review.md` lists the open visual comparisons.

Sources: [scripts/check-showdown-attack-cues.mjs](../../../scripts/check-showdown-attack-cues.mjs) · [docs/evidence/showdown-cue-strip.md](../../../docs/evidence/showdown-cue-strip.md) · [docs/evidence/showdown-singularity-gallery-recheck.md](../../../docs/evidence/showdown-singularity-gallery-recheck.md) · [docs/design/showdown-vfx-review.md](../../../docs/design/showdown-vfx-review.md)
