# Single-target Singularity contact check (checkout 1854a80)

Date: 2026-12-01 (America/Los_Angeles). Agent: Kiro CLI worker in a detached
checkout at `1854a80b6583794e26097fbfbc5cd28af811a758`. No commit was made. The
user owns any commit or publication.

## Follow-up on the illustrated build

On December 1, Codex ran the real-browser gallery check against `cf56e93c96df870726e5b963f866eb60075f7782` at 1440 × 900. All 17 checks passed. The targeted Singularity replay displayed the Sheriff's three orbs before contact, two when the vortex hit, and the correct result after playback. [Browser check](../../scripts/browser-showdown-singularity.mjs)

Kiro CLI proposed connecting the captured replay to the proposal reviewer. A disposable `wizard-singularity` / `targeted` draft bound the sequence to presentation digest `34cdaa89ba25de78f351370d2e590a4c8f76a71e71acadf6c1dfbac80afb41e4`. Its scripted decision matched at 1,150 ms into the vortex and was rejected with exit 2 when a disposable copy moved contact to 1,200 ms. Both results kept deployment permission false. [Proposal review command](../../scripts/review-showdown-update.mjs)

### Cast in an ordinary duel

On build `f7d60e2`, the browser opened the normal Wizard campaign route at `?wizard=1&seed=0` and entered Dry Gulch. It played a Skeleton and used it to summon a Wizard. On turn five it cast Singularity on the second Sheriff. The target went from three orbs to two. The other Sheriff kept two orbs. Both the 1440 × 900 mouse run and the 390 × 844 touch run passed, and the default gallery still passed all 17 checks.

The engine’s presentation snapshots put the orb change 1,720 ms after the cast starts. Chrome sampled the resolved orb labels during the vortex and captured the board before, during and after the effect at both sizes. Exact WebGL pip timing and physical iPhone review remain open. Run the `--duel` mode to reproduce the six stills. [Browser receipt and hashes](showdown-singularity/dry-gulch-f7d60e2.json) · [Browser check](../../scripts/browser-showdown-singularity.mjs)

The same cast passed after the mobile Listen layout fix at `51ead14`. The 390 × 844 screenshot shows the Listen button and the turn badge on separate rows, and the vortex is active. [Phone-emulated capture](showdown-singularity/dry-gulch-390x844-contact.png) · [Verified checksum and run](showdown-singularity/dry-gulch-51ead14.json)

## Problem

`scripts/check-showdown-attack-cues.mjs` covered five troop and trap fixtures
and ignored spell beats. [docs/design/showdown-vfx-review.md](../design/showdown-vfx-review.md)
(line 31) asks for a targeted-spell fixture that asserts contact timing and
catches an early orb change.

## Change

This is the only file I changed: `scripts/check-showdown-attack-cues.mjs`.
Product, rules and art source are unchanged. The `.kiro/agents/wizard-lesson-*.json`
edits and their `.bak` copies were already in the worktree before this task,
and I did not touch them.

A new, separate case named `singularity-targeted` (`reviewSingularity`) replays the gallery's
"Watch one target" fixture: `attackExample("wizard-singularity", "targeted")`,
seed 7, turn 5. In it the Wizard makes a legal spell action against the Sheriff
in slot 0. The fixture's expectation comes from the following sources:

- **Rules.** The engine must emit exactly one `spell` event, without
  `areaVortex`. The target loses at least one orb, and the after-view matches
  `left`.
- **Presenter.** The `presentEvent` sentence names the target and its remaining
  orbs ("The Wizards' Singularity hit Sheriff: 2 orbs left.").
- **Cue.** Exactly one Singularity beat after `play`. Its kind is `vortex`, it
  starts from the caster's slot, and its one target is the engine target's slot.
  Its timing matches the pinned 1790/1150 ms from
  `src/ui/showdown-3d/event-positions.js` `timings.vortex`. A deliberate retime
  has to update the pin.
- **Timeline.** The check walks the beats back to back, the way `scene.js`
  `frame()` plays them: each beat shows `pre` before its contact and `hit` from
  contact on. The check reads the target's orbs every 1 ms. The orb count must
  stay at the engine before-value until the cue's contact (570 + 1150 = 1720
  ms) and show `left` afterwards.

The area preview (`sheriffs` and `graveyard` modes) is a separate case. It
replays Hellfire events relabelled as an `area-vortex`, so it is not a real
Singularity rule event, and the new check does not accept it. A control makes
sure that an area-kind cue fails the single-target review.

## Verification (actual runs, Node v26.0.0)

| Command | Exit | Observation |
| --- | --- | --- |
| `node scripts/check-showdown-attack-cues.mjs` | 0 | All 5 earlier fixtures still PASS, and all 4 earlier controls are CAUGHT. `PASS singularity-targeted: vortex beat 1 -> cowboy slot 0, orbs 3->2 @1720ms (beat start 570ms)` |
| `node scripts/check-showdown-attack-cues.mjs --json` | 0 | The report gains a `singularity` object with the cue and the four controls. |
| `node --test tests/game/showdown-presenter.test.js` | 0 | 5 of 5 pass. Presenter source is unchanged. |

These negative controls tamper with the shipped beats in data, and the check caught every one:

| Control | First findings |
| --- | --- |
| `singularity-orb-on-play-beat` (injected early orb: the `play` beat's hit already shows 2 orbs) | The orb leaves the Sheriff at 455 ms, but the Singularity contact is expected at 1720 ms. |
| `singularity-early-contact` (vortex contact moved to 300 ms) | Cue timing is 1790/300 ms against the reviewed 1790/1150 ms, and the orb leaves at 870 ms. |
| `singularity-wrong-target` (cue aimed at slot 1) | The cue targets cowboy slot 1, but the engine target is slot 0. |
| `singularity-area-preview-kind` (kind set to `area-vortex`) | The cue kind is area-vortex where vortex is expected. |

## Limits of the original Node check

- **Pending:** the browser check. I did not run a headless Chrome pass. This
  check is pure data: it covers beat order, target, timing and orb values as
  `scene.js` would synchronize them. It makes no claim about appearance. A
  rendered review would still need `node scripts/browser-showdown-singularity.mjs`
  against a fresh build.
- The check covers one deal (seed 7, one Sheriff). It does not cover a
  defeat, a stun, a warded target, or any other Singularity board.
- **Pending:** the `docs/kiro-build-log.md` entry. The coordinator owns the
  shared log.
