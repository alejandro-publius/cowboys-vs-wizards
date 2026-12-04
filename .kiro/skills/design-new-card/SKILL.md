---
name: design-new-card
description: Draft a new Cowboys vs. Wizards Showdown card (troop, spell, trap, gear or location) as a catalog spec under .kiro/specs/duel-card-pipeline/cards/, register it in a throwaway copy with scripts/sync-card-specs.mjs and sh scripts/check-card-specs.sh, and check it against the pack rules, keyword and effect ids, rarity limits and art-brief requirements before anyone ships it. Use when a designer proposes a new card, a renamed card or a new effect. Not for changing an existing card's numbers (use design-stat-what-if) or measuring a card in a deck slot (use design-card-substitution).
license: MIT
compatibility: Run with Node and Git in a throwaway clone. Registering a card regenerates src/game/card-specs.generated.js, which counts as a gameplay change in this repository and needs an approved spec before it lands.
metadata:
  game: cowboys-vs-wizards
  area: content
  version: "1"
---

# Draft and register a new card

One JSON file per card is the source of truth. `scripts/sync-card-specs.mjs` validates every file
and writes `src/game/card-specs.generated.js`, which `src/game/showdown/cards.js` reads.

## Write the spec (rules enforced by sync-card-specs.mjs)

A new Showdown card is `showdownOnly`. Its file name is `<type>.json`, the type starts with its
side (`cowboy-` or `wizard-`) and uses lowercase words joined by `-`.

```json
{"type": "wizard-bone-wall", "side": "wizard", "order": 7, "name": "Bone Wall", "kind": "troop",
 "stars": 3, "health": 4, "attack": 0, "showdownOnly": true,
 "showdown": {"rarity": "common", "tag": "Undead", "keys": ["guard"]}}
```

- Troop fields: `type, side, order, name, kind, stars, health, attack, showdownOnly, showdown`.
  Health 1 to 5, stars at least 1 (1-4 free, 5-6 one tribute, 7+ two), attack at least 0.
  `showdown` holds `rarity`, `tag` (one capitalised word; current types: Lawman, Outlaw, Rig, Beast,
  Undead, Mage, Fiend) and `keys` (distinct ids from `KEYWORDS` in `src/game/showdown/cards.js`).
- Spell, trap, gear or location: no stats; `showdown` holds `rarity` and an `effect` id from `EFFECTS`.
- Rarity sets the copy limit in deck plus side deck: basic any, common 4, uncommon 3, rare 2,
  legendary 1.
- A keyword never changes meaning. A new effect needs a new keyword or its own sentence (rulebook
  section 13), and new code in `src/game/showdown/`, which is an engine change for an approved spec.

## Register it in a throwaway clone

```sh
SCRATCH=$(mktemp -d)
git clone --quiet --shared --no-checkout . "$SCRATCH/card"
git -C "$SCRATCH/card" checkout --quiet --detach "$(git rev-parse HEAD)"
cd "$SCRATCH/card"                      # add the JSON under .kiro/specs/duel-card-pipeline/cards/
node scripts/sync-card-specs.mjs && node scripts/sync-card-specs.mjs --check
sh scripts/check-card-specs.sh          # its card test needs fast-check: run npm ci in the clone first
                                        # receipt in .artifacts/kiro/card-hook.txt
```

Saving a card spec in this repository runs the same script through the `sync-duel-card-specs` hook.
At `66eac18`, `sync-card-specs.mjs --check` printed "card specs valid; generated file is up to date"
and `tests/game/card-specs.test.js` passed 21 tests. That test pins exactly 30 catalog cards and the
`SHOWDOWN_ONLY` order, so a new card must be added to it deliberately.

Also expect, before a card can ship: a `LOOK` entry in `prototypes/showdown/art.js` (the art export
reads one for every card; design-card-art-brief), regenerated `prototypes/showdown/cards.csv`, a
per-card requirements spec (design-card-spec) and, for a deck card, updated copy pins in
`tests/game/card-ears-catalog-proofs.test.js`.

## Pack rules (docs/design/card-library-roadmap.md)

1. At most one new effect per pack.
2. A new troop takes a stat line close to the card it competes with, or it gets a copy limit.
3. Nothing outclasses a bounty reward.
4. The first-session seeds, the starter deck and its card order never move.

That page's fair-stat-line table was measured on the retired lane duel; re-measure on Showdown with
design-card-substitution or design-stat-what-if before quoting a number.

## Report

The draft JSON, the closest existing card with the same role and cost, the validator output, which
of the four pack rules it meets, and what still needs a decision (effect code, art brief, deck).
Delete the scratch clone. Bring the playable alternative and its evidence to Alex.
