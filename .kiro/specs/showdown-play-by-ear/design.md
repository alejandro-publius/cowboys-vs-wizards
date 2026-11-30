# Design: Showdown play by ear

Owned paths: `src/ui/showdown-screen.js`, `scripts/browser-showdown-play-by-ear-check.mjs`. No change to
`src/game/`, the 3D layer, CSS, saves or the Camp.

## Live regions (PBE-2, PBE-4)

`record()` increments a batch counter `told`. `render()` writes:

- `#sd-feedback` when `told` differs from the batch it last spoke, or when its text differs from the text it should
  now hold. The second case keeps the Ride or Fight? behaviour: the Continue to Boot Hill sentence appended once by
  `showChallengeChoices()` is dropped on the next redraw.
- `#sd-status` only when its markup differs from the markup last written (`saidStatus`). `deal()`, the
  "Saving duel result…" line and the two-player curtain reset `saidStatus`, so a new deal and the cleared curtain
  speak again.
- `#sd-zone-move` (Board details, also polite) only when its text changes.

Both regions stay in the template from mount to result; nothing replaces the elements themselves.

## Slot names (PBE-3)

Each slot button gets `id="sd-troop-<side>-<slot>"` and
`aria-labelledby="sd-where-<side>-<slot> sd-troop-<side>-<slot>"`. A hidden sibling span holds "Your slot N:" (solo,
own side) or "<Faction>s' slot N:". The self-reference keeps the button's content, its orb image labels and its
existing `aria-describedby` forecasts. `keyOf()` now checks data attributes before `id`, so focus restoration keys a
slot by `data-slot` as before.

## Check

`scripts/browser-showdown-play-by-ear-check.mjs` drives the built illustrated page in headless Chrome by keyboard only
(CDP key events) on the Camp route with `?seed=0`, and reads Chrome's accessibility tree. It records every mutation of
the duel's live regions and asserts PBE-1 to PBE-6, then confirms a mouse pick still works and no page errors occur.
