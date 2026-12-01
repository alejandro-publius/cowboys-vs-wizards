# Bind attack presentation evidence to a proposal decision

Date: 2026-12-01 (America/Los_Angeles). Worker: Kiro CLI on Claude Opus 5.5, in a detached checkout at `1854a80b6583794e26097fbfbc5cd28af811a758`. No commit, push or deploy was made. Bot duels run: 0.

## Gap

The [combat-effects handoff](../design/showdown-vfx-review.md#send-the-evidence-through-kiro) asks Kiro to flag stale effect evidence by comparing identifiers. At the base commit, an attack proposal's approval digest covered the draft and the shipped `ATTACK_MOVES` entry only. It did not cover contact timing or targets. Control: with the base reviewer (`git show HEAD:scripts/review-showdown-update.mjs`), a decision recorded for a Rune Cannon draft still approved (exit 0, `"approved": true`) after the Wizard's contact beat moved from 1440 to 1500 ms in a disposable copy.

## Change

- [`scripts/review-showdown-update.mjs`](../../scripts/review-showdown-update.mjs): an attack change may carry an optional `presentation` with `card`, `mode`, `cue` and `contact`. The reviewer rejects it on non-attack changes, an unknown card or a mode without a gallery preview. When a draft has a binding, `digest` adds `presentationSha256`. This hash covers the shipped `attackExample(card, mode)` fixture run through the shipped `presentationBeats()`, including each beat's kind, duration, contact, source, targets, receivers and the orbs before and at contact. The `approvalDigest` then includes this hash. `check-approval` reports `presentationSha256 mismatch (bound attack timing, targets or contact orbs changed)`. `report` lists the current beats. The brief describes the optional field.
- [`scripts/showdown-update-queue.mjs`](../../scripts/showdown-update-queue.mjs): carries `presentationChecks` and prints the presentation digest. Its stale detection is unchanged.
- [`tests/game/showdown-update-presentation.test.js`](../../tests/game/showdown-update-presentation.test.js) adds positive, stale, legacy and validation controls. The stale controls edit a disposable copy under `.artifacts/` and never change the checkout source.
- Docs: [proposal workflow](../design/showdown-update-proposals.md#approve-a-change-before-testing-it-at-scale) and the [update-review Skill](../../.kiro/skills/showdown-update-review/SKILL.md) fingerprint row.

This change does not touch the catalog, `src/`, generated assets, `tasks/showdown-updates/` or any real decision record. Every result still reports `deployPermission: false`.

## Observed results

Artifacts are ignored and stored in `.artifacts/kiro-vfx-review-identity/`. The draft (`draft.json`) is a disposable Rune Cannon proposal bound to `wizard-wizard` / `attack`. Its decision records name the reviewer "disposable control (not a real decision)".

| Control | Command | Result |
| --- | --- | --- |
| Legacy digest unchanged | `digest tasks/showdown-updates/rail-yard.json` at base and head | Exit 0 both times, byte-identical: four fields, `approvalDigest` `81fe4e91…92a2` |
| Positive | `digest` then `check-approval` on the bound draft | Exit 0. `presentationSha256` `43d444f3…2020`, `approvalDigest` `de65c332…f345` |
| Report | `report draft.json` | "blade contact 1440/2490 ms on cowboy slot 0; gun contact 474/1030 ms on wizard slot 0" (Rune Cannon and the Sheriff's hit back) |
| Queue, head | `showdown-update-queue.mjs draft.json tasks/showdown-updates --decisions records --format md` | Exit 0. Both items are in `matching approval` |
| Stale, timing | Disposable copy, `event-positions.js` `"wizard-wizard": [2490, 1440]` → `1500`, `check-approval` with the old record | Exit 2: `presentationSha256 mismatch …`, `approvalDigest mismatch`. Proposal and snapshot hashes still match |
| Legacy under the same change | `check-approval` Rail Yard in the changed copy | Exit 0 |
| Queue, stale | Same queue command from the changed copy | Exit 0. Gate Flash is **stale**, Rail Yard is `matching approval` |
| Base reviewer, same change | `review-base.mjs check-approval` in the changed copy | Exit 0, `"approved": true`. This is the gap above |

`node --test tests/game/showdown-update-presentation.test.js` passed 4 of 4 tests with exit 0. Those tests also cover a target control: in the copy's `attack-preview.js`, the Wizard's fixture defender changes from Sheriff to Billy. That change causes a `presentationSha256` mismatch while Rail Yard stays approved. They also cover a stray `presentationSha256` on a legacy record (exit 2), a decision recorded before a binding was added (rejected) and four validation errors.

## Open

- **Rendered capture binding is open.** The handoff also names the inspected commit, build digest, route, viewport, motion setting and the before, contact and recovery captures. This change binds engine-derived timing and target data only. It does not produce or hash any screenshot, and it makes no claim about how an effect looks. No browser was run.
- **Targeted-spell contact fixture is open.** The handoff's "early orb change" check still needs `scripts/check-showdown-attack-cues.mjs` coverage. This change does not add it.
- Not run: `npm test`, the full browser checks and a native Kiro session using the field. This change touches no page code.
- `docs/kiro-build-log.md` was not updated because the coordinator owns logs.
- The `.kiro/agents/wizard-lesson-*.json` edits and their `.bak` files were already in the checkout before this work started. This change leaves them untouched.
