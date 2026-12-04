---
name: design-rules-variant
description: Evaluate an optional Cowboys vs. Wizards Showdown ruleset, such as the Even Fight preview (createShowdown evenFight option and EVEN_FIGHT_DECKS), against the released rules on the same deals for both seats and across the whole progression ladder, and list what promotion to the default would require. Use when a designer asks whether a variant is fairer, what it does to Trail, rival and bounty difficulty, or whether it is ready to become the default. Not for a single card stat (use design-stat-what-if).
license: MIT
compatibility: Run from the repository root with Node. scripts/even-fight-review.mjs writes nothing. The full progression run takes minutes (300 deals per fight and player level).
metadata:
  game: cowboys-vs-wizards
  area: rules
  version: "1"
---

# Compare a rules variant with the released rules

Even Fight differs from the released game in three approved ways (`docs/design/even-fight-preview.md`):
Wizards play 3 Skeletons and 2 Imps, the second seat has 7 Base orbs, and cover also stops targeted
spells and Hellfire damage. The preview keeps careers, rewards and playtest logs untouched.

## Commands

```sh
node scripts/even-fight-review.mjs seats 0 1000          # tune: 2,000 games per ruleset
node scripts/even-fight-review.mjs seats 1000 1000       # disjoint holdout
node scripts/even-fight-review.mjs progression 0 300     # every Trail, rival, bounty and Open Range fight
node --test tests/match/showdown-even-fight.test.js
```

`seats` prints one line per ruleset (`released`, `preview`) with `cowboyWins`, `firstWins` and
`draws`. `progression` prints `releasedWins` and `previewWins` per fight and player level 0, 1, 2.
Usage errors exit 2. At `66eac18`, `seats 0 50` gave released 58 Cowboy and 60 first-seat wins of 100,
preview 56 and 56; `progression 0 20` took about 14 seconds. The test file passed 5 tests.

Recorded result (from `b7dacf6`): first seat 57.10% to 49.50% and Cowboys 59.40% to 51.80% on deals
0-999; 58.25% to 51.40% and 61.05% to 54.10% on 1000-1999. Both preview shares fall inside 45-55%.

## Promotion gates (from the preview page)

- A shift above 3 percentage points in any of the six Trail duels fails the full progression check.
  Fable's November 20 waiver covers only the Stargazer and the first two Lantern Wraith hunts in the
  original review, which kept its failed verdict; keep that verdict when comparing a new commit.
- The changed rules need a new rulebook version, `prototypes/showdown/cards.csv` and a new
  independent referee freeze; keep the released referee receipt reproducible (design-referee-check).
  On released rules, `node scripts/referee/legal-branches.mjs --limit 100` must report 0 unexplained.
- Re-run both Dragon experiment turns and the Outrider cases on the promoted build
  (design-decision-branch). Browser and privacy checks belong to the release reviewer.
- The open player question: does a first-time player choose cover when facing a spell? That needs
  a human session (design-playtest-plan).

Alex owns the default-rules decision. Report both seat shares per range, every progression row that
moved more than 3 points and the gates still open.
