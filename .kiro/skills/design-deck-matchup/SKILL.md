---
name: design-deck-matchup
description: Compare a whole Cowboys vs. Wizards Showdown deck list (a Cowboy archetype, a rival or escort deck, or a Wizard counter-list) with the stock deck on the same seeds from both seats, check its legality first, and count the games it gains and loses. Use when a designer asks whether a deck plan is viable, which opposing list punishes it, whether a new opponent reverses the best Cowboy deck, or wants a matchup table. Not for one card in one slot (use design-card-substitution) or for first-try difficulty of a progression fight (use design-difficulty-ramp).
license: MIT
compatibility: Run from the repository root with Node. The snippet reads shipped source and writes nothing.
metadata:
  game: cowboys-vs-wizards
  area: balance
  version: "1"
---

# Deck list against deck list on matched deals

`createShowdown(seed, {decks: {cowboy, wizard}, first})` in `src/game/showdown/rules.js` deals any
count map. It does not validate the list, so check legality yourself first.

## Legality

- Cowboy: `deckProblems(save, deck, side)` in `src/game/showdown/progress.js`: exactly 16 cards,
  side deck at most 4, owned copies, rarity caps (basic any, common 4, uncommon 3, rare 2,
  legendary 1). An empty list means legal.
- Wizard: 16 Wizard cards within the same rarity caps. `prototypes/showdown/progress.test.js`
  checks that every shipped opponent deck has 16 Wizard cards; at `66eac18` none exceeds a rarity
  cap. `scripts/verify-showdown-bounty-draft.mjs` enforces both rules for escort decks (SBP-5).

## Paired comparison

```sh
node --input-type=module -e '
import {createShowdown, playTurn} from "./src/game/showdown/rules.js";
import {DECKS} from "./src/game/showdown/cards.js";
import {deckProblems, newSave} from "./src/game/showdown/progress.js";
const candidate = {...DECKS.cowboy, "cowboy-billy": 1, "cowboy-sheriff": 5};
const owner = {...newSave(), collection: Object.fromEntries(Object.keys(candidate).map((t) => [t, 9]))};
const problems = deckProblems(owner, candidate);
if (problems.length) throw new Error(problems.join(" "));
const winners = (cowboy, wizard) => { const out = [];
  for (let seed = 0; seed < 20; seed++) for (const first of ["cowboy", "wizard"]) {
    let s = createShowdown(seed, {decks: {cowboy, wizard}, first});
    while (!s.result) s = playTurn(s, 2).state;
    out.push(s.result.winner ?? "draw"); }
  return out; };
const a = winners(DECKS.cowboy, DECKS.wizard), b = winners(candidate, DECKS.wizard);
const count = (w) => w.filter((x) => x === "cowboy").length;
console.log(JSON.stringify({stock: count(a), candidate: count(b), games: a.length,
  gained: b.filter((w, i) => w === "cowboy" && a[i] !== "cowboy").length,
  lost: a.filter((w, i) => w === "cowboy" && b[i] !== "cowboy").length}));'
```

At `66eac18` this printed `{"stock":25,"candidate":22,"games":40,"gained":1,"lost":4}` for one Billy
swapped to a fifth Sheriff. Raise the seed count and use fresh seeds for a real answer. Swap the
Wizard argument for a rival's or escort's `deck` (`RIVALS`, `BOUNTIES`, `TRAIL` in `progress.js` and
`trail.js`) to build a matrix: each candidate Cowboy list against each opposing list, same seeds.
`playTurn(s, 2)` is the level-2 bot for both seats; use each fight's own `level` for the Wizard when
the question is about that fight.

## Read the matrix

- Report wins with draws in the denominator, both seats separately when they differ, and the
  gained and lost counts. Two lists that win equally can win different games.
- A deck that wins one matchup and loses another shows counterplay; a list that beats every
  opposing list is the finding to raise. The steering watch is 55% wins together with 15% field
  share (`.kiro/steering/card-balance-review.md`); field share needs real player choices and stays
  unmeasured here.
- Precedents: the contested-location run (`docs/evidence/contested-locations/`) and the four
  Wizard-deck table in `docs/design/arc-cardplay.md`. `docs/design/wizard-counterplay-kiro-brief.md`
  shows the method but was measured on the retired lane duel.
- `scripts/deck-balance.mjs` and `scripts/screen-cowboy-decks.mjs` import the retired lane engine
  (`src/game/cards.js`); do not use them for Showdown.

Changing a shipped deck (`DECKS`, Trail, rival or escort decks) is a gameplay change for Alex and
an approved spec.
