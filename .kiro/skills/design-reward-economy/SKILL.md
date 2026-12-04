---
name: design-reward-economy
description: Check a Cowboys vs. Wizards Showdown reward or progression change (Trail rewards, the two-card offer after a win, packs, rival and bounty rewards, rarity copy limits) against the real progress model in src/game/showdown/progress.js, including whether a saved career survives a reload through migrate(). Use when a designer proposes a new reward, a pack rule, a copy limit, a card that a bounty or rival pays, or asks why a reward could wipe a save. Not for Wanted package validation as a whole (use design-wanted-bounty).
license: MIT
compatibility: Run from the repository root with Node. The snippet and tests read shipped source and write nothing.
metadata:
  game: cowboys-vs-wizards
  area: progression
  version: "1"
---

# Reward and collection economy

Rules text: `prototypes/showdown/RULEBOOK.md` section 12. Code: `src/game/showdown/progress.js`.

| Function | What it decides |
| --- | --- |
| `settle(save, id, won)` | Trail reward swaps a plain card (as far as the deck holds it), rival rewards and packs, hunt capture on the fifth win, a pack every third Open Range win, then a two-card offer |
| `pool(save, {met})` | Offerable cards: Cowboy, not basic or legendary, below the copy limit, during the Trail only cards already met, rival rewards held back until that rival falls |
| `choose`, `openPack` | Take one offered card; a pack holds 3, at least one Uncommon or better while one is left |
| `deckProblems`, `withDeck` | 16-card deck, side deck at most 4, ownership and rarity caps (Basic any, Common 4, Uncommon 3, Rare 2, Legendary 1) |
| `migrate(raw)` | Loads a stored save; an invalid one becomes `newSave()` |

Offer weights are Common 6, Uncommon 3, Rare 1. The roll count is saved, so a reload cannot change
an offer.

## Probe a save in Node

```sh
node --input-type=module -e '
import {choose, migrate, newSave, settle} from "./src/game/showdown/progress.js";
let save = newSave();
for (let i = 0; i < 6; i++) { save = settle(save, "trail", true).save; if (save.offer) save = choose(save, save.offer[0]); }
const back = migrate(JSON.parse(JSON.stringify(save)));
console.log("wins", save.wins, "after reload", back.wins, JSON.stringify(save.collection));'
```

Extend the loop with the proposed reward (in a throwaway copy if it needs a code change) and check
that `migrate` keeps the wins. A reload that returns 0 wins means the reward produced a save the
model rejects.

Precedent: a draft boss paying a Dynamiter let a player with three collect a fourth, and the reload
returned a new save with zero wins (`docs/design/showdown-update-proposals.md`, "Test a Wanted reward
and its counterplay"). The bounty verifier now reports this as `rewardCompatibility`.

## Checks

```sh
node --test prototypes/showdown/progress.test.js
node --test tests/game/showdown-campaign-fast-check.test.js
```

The fast-check file (needs `npm ci`) passed 30 tests at `66eac18`. `progress.test.js` checks that no
reward is paid twice and that every opponent deck is 16 Wizard cards.

## Report

The reward path (fight, win number, card and copies), the collection before and after, whether
`migrate` keeps the career, and offer or pack effects with their denominators. Pick rates from real
players stay unmeasured. Changing `progress.js` or `trail.js` is a gameplay change for Alex and an
approved spec.
