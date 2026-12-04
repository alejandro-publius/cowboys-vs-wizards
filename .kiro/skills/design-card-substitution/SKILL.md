---
name: design-card-substitution
description: Measure what happens when one Cowboys vs. Wizards Showdown card outside the even-match decks takes one deck slot (a basic Sheriff or Skeleton) on the same seeded deals, with scripts/balance-evidence.mjs --study-card, and read owner wins after drawing it with the right denominators. Use when a designer asks whether a gear, location, boss reward or optional card earns its slot, crowds out an incumbent, or crosses the 55% drawn-win watch. Not for changing a card's own numbers (use design-stat-what-if) or whether a boss reward is safe for saves (use design-reward-economy).
license: MIT
compatibility: Run from the repository root with Node, Git and tar. Plays committed code only (git archive of src/game at a commit). Writes one receipt to the --out path. Requirements CBS-1 to CBS-7 in .kiro/specs/showdown-card-balance-study/requirements.md.
metadata:
  game: cowboys-vs-wizards
  area: balance
  version: "1"
---

# One-slot card substitution study

The study keeps 15 cards of the faction's even-match deck, swaps one basic Sheriff (Cowboy) or
Skeleton (Wizard) for one copy of the focal card, and plays the same seeds from both opening seats
with the level-2 bot on both sides (CBS-2, CBS-3). The focal card must be absent from the default
decks, or the script throws "study card must be absent from the default decks".

## Run the pair

Always pass `--out` to a scratch path. The default output is `reports/balance/`, which the Dec 4
scorecard counts as duel evidence; write there only when the owner asks for a counted receipt.
Receipts are never overwritten.

```sh
node scripts/balance-evidence.mjs run --from 70000 --deals 500 --study-card control --out <scratch>/control.json
node scripts/balance-evidence.mjs run --from 70000 --deals 500 --study-card cowboy-sheriffs-office --out <scratch>/office.json
node scripts/balance-evidence.mjs verify <scratch>/control.json <scratch>/office.json --rerun all
```

`--deals` is 1 to 5,000 per run. `--commit <ref>` (default `HEAD`) picks the engine; uncommitted edits
never reach a receipt. `verify` re-checks arithmetic, outcomes and Git provenance, replays the deals,
and prints the faction result with a Wilson interval plus per-card in-deck, drawn and played counts.
It prints no card-band verdict, by design.

Existing archived pair: `reports/balance/catalog-drawn-control.json` and the eight
`catalog-drawn-<card>.json` receipts (engine `07e2b791`, seeds 70000-70499, both seats).
`node docs/evidence/catalog-deck-effects/measure.mjs` pairs them by seed and seat and prints each
card's owner-win change in points with an approximate 95% interval. Write-up:
`docs/evidence/showdown-card-choice-review.md` (Sheriff's Office: 613 to 686 Cowboy wins per 1,000,
+7.30 points, interval +3.07 to +11.53; 509/708 drawn wins).

## Read it correctly

- The card metric is owner wins among games where a copy reached the hand, every such game in the
  denominator, ties included (CBS-4). No draws means no estimate (CBS-5).
- Above 55% drawn wins is a catalog signal to inspect, not a verdict. Show counts and the faction
  baseline (CBS-7). Longer games expose more cards, so drawn and played rates are selection-biased.
- Every winning list contains the focal card by construction. Pick rate and field share stay
  "unmeasured" until real offers or human choices exist.
- The faction band NSB-1 (45-55%) is a faction result. It is not a per-card claim.
- `.kiro/steering/card-balance-review.md` has the full denominator table and the displacement check.

## Displacement question

Name the closest legal card with the same role and cost; say so when the role or cost differs (the
Office is a location replacing a troop). One stock matchup answers "what happened to this slot".
To learn whether the incumbent still pays off, vary the opposing list with everything else fixed.
Precedent: `docs/evidence/contested-locations/` (a competing Boneyard lowered the Office's drawn-win
figure to 416/689). Choose that matchup before running fresh deals.

## Report

Lead with the decision: card, slot it replaced, matchup, both arms' Cowboy and Wizard wins, the
paired change with its interval, drawn-win counts, seeds, commit and bot. Name what stays unmeasured
and the next matchup or human play question. Card changes need Alex's design decision.
