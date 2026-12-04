---
name: design-difficulty-ramp
description: Tune and measure how hard each Cowboys vs. Wizards Showdown progression fight is on the first try (the six Trail duels, four rivals, Wanted hunts, Open Range and the Wizard preview track) by reading their knobs (bot level, Wizard Base, opener, opponent deck) and running prototypes/showdown/trail-sim.mjs and scripts/showdown-wizard-ramp.mjs. Use when a designer asks whether a duel is too hard or too easy, wants a smoother ramp, or changes an opponent deck or level. Not for the even match's faction balance (use design-faction-band).
license: MIT
compatibility: Run from the repository root with Node. Reads shipped source and writes nothing (unless --out is given to the Wizard ramp).
metadata:
  game: cowboys-vs-wizards
  area: progression
  version: "1"
---

# First-try difficulty ramp

## Where the knobs are

| Fights | Source | Knobs |
| --- | --- | --- |
| Trail (Boot Hill to Dragon's Roost) | `TRAIL` in `src/game/showdown/trail.js` | `level`, `base` (Wizard Base), `first`, `deck`, `reward` |
| Rivals | `RIVALS` in `src/game/showdown/progress.js` | `level`, `base`, `first`, `deck`, `reward`, `packs` |
| Wanted hunts | `BOUNTIES[].hunts` in `progress.js` | per hunt `level`, `base`, boss `orbs` |
| Wizard preview | `src/match/showdown-wizard-campaign.js` | track duels |

Bot levels: 0 any legal action, 1 best single action, 1.5 plans every other turn, 2 plans every turn.
A lost duel gives the player's Base one more orb in the rematch, at most twice (`GRIT_CAP`).
The intent written in `trail.js`: a sure win twice, then a ramp; the even match waits until after the Trail.

## Measure

```sh
node prototypes/showdown/trail-sim.mjs 300                 # every fight, 300 deals
node prototypes/showdown/trail-sim.mjs 300 "Boot Hill"     # fights whose label contains the text
node prototypes/showdown/trail-sim.mjs 300 hunt
node scripts/showdown-wizard-ramp.mjs --count 300          # Wizard seat, careless and careful
```

`trail-sim` plays the player as a bot on the deck the Trail's own rewards build, first try with no
grit, and prints win percentages for careless (level 0), simple (1) and careful (2) players.
At `66eac18` with 20 deals: Boot Hill 100/100/100%, the Stargazer 25/30/85%; with 10 deals, Lantern
Wraith hunt 3 60/70/90%. Samples this small only locate a step; use 300 deals before deciding. The
Wizard ramp with 20 seeds: Dry Gulch 20/20, Wagon Ring 15/20, Trapline Pass 8/17,
High Noon 2/11 Wizard wins (careless/careful). `--out rows.jsonl` writes one line per duel, so any
seed reruns with `--from N --count 1`.

## Check after a change

```sh
node --test prototypes/showdown/progress.test.js prototypes/showdown/campaign-trail.test.js tests/game/showdown-trail-ramp.test.js
node --test tests/match/showdown-wizard-campaign.test.js tests/game/card-ears-catalog-proofs.test.js
```

At `66eac18` the first line passed 20 tests (about 12 seconds), including "any legal play wins
Trail 1 and 2 on 80 deals". `progress.test.js` requires every opponent deck to be 16 Wizard cards
and every reward to be a Cowboy card not paid twice. `card-ears-catalog-proofs.test.js` (needs
`npm ci`) pins each Wizard card's copies per opponent deck, so a deck edit must update those pins
deliberately.

## Report

Each changed fight: old and new first-try rates for the three player levels, deals, and whether
the ramp still rises. Bots are not people: a human first-try rate stays unmeasured until a playtest
(design-playtest-plan). Changing `trail.js` or `progress.js` is a gameplay change and needs an
approved spec and Alex's decision.
