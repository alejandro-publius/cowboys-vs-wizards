---
name: design-rules-properties
description: Choose and run the generated property checks that cover a Cowboys vs. Wizards Showdown rule or card-effect change (scripts/showdown-dec4-properties.mjs and the SP1-SP7 boundary properties), replay one case alone, and prove a property can fail with its planted fault. Use when a designer or rules author changes or proposes a keyword, trap, tribute, Raise, Sweep, Last Stand, Hellfire, location or turn rule and needs fast evidence that whole legal games still obey the rulebook. Not for independent confirmation against the frozen referee (use design-referee-check) or proving a refactor changed nothing (use design-outcome-equivalence).
license: MIT
compatibility: Run from the repository root after npm ci (needs fast-check). Reads shipped source; the commands below write nothing unless --report or --write-minimal is given.
metadata:
  game: cowboys-vs-wizards
  area: rules
  version: "1"
---

# Property checks for a rules change

Each Dec 4 property generates whole legal games (even match, Trail, rivals, bounties, random valid
Cowboy decks; hoard, brawl and build play policies) and checks one quoted clause of
`prototypes/showdown/RULEBOOK.md`, `contract.js`, `rules.js` or `cards.js` after every action.

## Pick the properties

`node scripts/showdown-dec4-properties.mjs --list` prints every id, its name and the clauses it quotes.

| Change touches | Property ids |
| --- | --- |
| Deal, opening hands | `rb3-deal` |
| Zones, card counts, hidden counts | `rb2-card-zones`, `contract-count-accounting` |
| What removes troops or Base orbs | `rb2-frame` |
| Targets, Guard, Ride, Base access | `rb5-targets`, `rb5-who-acts` |
| Card plays per turn, tributes | `rb4-card-plays`, `rb4-turn-boundary` |
| Fight damage, cover, hit-back | `rb5-fight-numbers` |
| Sweep, Last Stand | `rb9-sweep-last-stand` |
| Traps | `rb7-traps` |
| Gear, locations | `rb8-gear-locations` |
| Arrivals: Scout, Raise, bosses landing | `rb9-arrivals` |
| Spells, Ghostly, stun, Hellfire | `rb10-spells` |
| Game end, turn cap 80, fatigue | `rb1-game-end`, `rules-fatigue-clock` |
| Seat views | `contract-hidden-invariance`, `contract-public-agreement` |
| Determinism | `stable-json-replay`, `stable-log-replay` |

## Run

```sh
node scripts/showdown-dec4-properties.mjs --only rb5-targets,stable-log-replay
node scripts/showdown-dec4-properties.mjs --only rb7-traps --runs 500 --seed 7
node --test tests/game/dec4-showdown-properties.test.js tests/game/showdown-properties.test.js
```

Default is 25 runs per property; `--ci` is 10,000. Exit 0 all pass, 1 a property failed (the shrunk
case is printed), 2 bad arguments. At `66eac18` the first command passed 2/2 (50 runs), and the two
test files passed 13 and 16 tests.

## Boundary properties SP1-SP7

SP1 purity, SP2 legal actions apply, SP3 bounds, SP4 hidden cards never in a seat view, SP5 event
shapes, SP6 replay determinism, SP7 bot plans stay legal.

```sh
node tests/helpers/boundary-properties/showdown/replay.mjs --property SP4 --index 0
node tests/helpers/boundary-properties/showdown/replay.mjs --minimal SP4
node tests/helpers/boundary-properties/showdown/replay.mjs --minimal SP4 --fault
```

`--fault` runs the property against its disposable planted fault and must report a violation (SP4
reports `hidden-leak`, status `violation`, exit 1); the same case on the real engine exits 0. That is
the negative control: a property that cannot fail proves nothing. The SP replay tool needs no
`npm ci`; `showdown-dec4-properties.mjs` does and fails with "Cannot find package 'fast-check'" without it.

## Do not

- Do not use `--report` (writes `reports/properties/latest.json`) or `--write-minimal` (rewrites the
  committed receipt) unless the owner asks; both feed the Dec 4 scorecard.
- Do not add or split properties to raise the scorecard count. A new property needs a real
  requirement ID and a clause it checks.
- A passing property supports the rule it quotes under generated games. It says nothing about
  balance or clarity.
