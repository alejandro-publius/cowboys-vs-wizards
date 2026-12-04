---
name: design-arc-candidate
description: Check what a Cowboys vs. Wizards Showdown expansion arc (Sundown Mesa, The Veiled Coast, Frostcrown Divide in tasks/showdown-updates/arcs/plan.json) still lacks and compare its decks with stock Even Fight on matched shuffled deals, including one-card swaps such as Foghorn against Bear Trap. Uses scripts/check-showdown-arc.mjs --status, scripts/study-arc-cardplay.mjs and the experiments/coast-*.mjs studies. Use when a designer asks how far an arc is from release, whether a regional deck is balanced, or whether one arc card should be replaced. Not for building the arc (the showdown-arc-builder agent does that).
license: MIT
compatibility: Run from the repository root with Node. --status and the studies write nothing. --preview and --release need a clean committed candidate and run the Pages build and browser checks; leave those to the arc release reviewer.
metadata:
  game: cowboys-vs-wizards
  area: content
  version: "1"
---

# Expansion arc candidate

Plan: `tasks/showdown-updates/arcs/plan.json`. Process: `docs/design/showdown-arc-releases.md`.
Design notes and earlier studies: `docs/design/arc-cardplay.md`. Arc cards live in
`src/game/showdown/arc-cardplay-cards.js`, outside the catalog, until an arc is built.

## What is missing

```sh
node scripts/check-showdown-arc.mjs sundown-mesa --status
```

Prints JSON with `verdict` and `problems` and exits 0 even when blocked. At `66eac18` Sundown Mesa
was `blocked`: seven cards absent from the catalog, no `sundown-mesa` battlefield in the illustrated
build, and no `tests/match/showdown-arc-sundown-mesa.test.js`. Ids: `sundown-mesa`,
`veiled-coast`, `frostcrown-divide`.

## Matched deck study

```sh
node scripts/study-arc-cardplay.mjs 730000 400
```

Arguments are the first seed (default 700000) and the deal count (default 400). Each deal is played
with both factions opening by one public-information policy (`src/game/showdown/arc-cardplay-policy.js`)
for stock Even Fight and each arc. Each line has `wins`, `medianTurns`, `decisions` and
`gamesWithChoice`: how often the arc's signature choice came up with more than one option. A
signature card that never offers a choice is a design finding even when wins look even.

Recorded (`730000 400`): stock 432/800 Cowboy wins, Mesa 405, Coast 404, Frostcrown 427.

## One-card swap

```sh
node experiments/coast-trap.mjs           # Foghorn against Bear Trap in the same dealt slot
node experiments/coast-double-trap.mjs    # keep Foghorn, Bear Trap replaces Lasso, four Wizard decks
```

Both reproduced at `66eac18`. Held-out seeds 91407000-91407511, 1,024 paired games per arm: Foghorn
391 against Bear Trap 559 Cowboy wins (+16.4 points, approximate 95% interval 13.7 to 19.1; 190 games
gained, 22 lost). The double trap turned the Coast's own
matchup from 236 to 308 of 512, which overshoots. Pre-register seeds; keep tune and holdout apart.

## Release balance pass (run by the reviewer)

`--preview|--release <base-commit>` compares base and candidate on two disjoint 400-deal sets
(tune from seed 0, holdout from 200000), swaps one card at a time, and blocks a swing above 5
points per starting side or a card played in fewer than 25 games. `showdown-arc-reviewer` reads the
receipt in `.artifacts/showdown-arcs/<id>/<commit>/`.

Checks for the arc preview code: `node --test tests/match/showdown-arc-cardplay.test.js` (9 passed).
Human questions per arc are in `docs/design/arc-cardplay.md` (design-playtest-plan).
