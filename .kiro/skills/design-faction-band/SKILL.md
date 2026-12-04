---
name: design-faction-band
description: Measure Cowboy and Wizard win shares and the opening-seat advantage in Cowboys vs. Wizards Showdown and judge them against the Night Shift contract (NSB-1 faction band 45-55%, NSB-2 opener skew), including setup knobs such as the second player's extra card and Base orbs, and re-derive the recorded Billy and Night Shift verdicts. Use when a designer asks whether a faction or the first seat is too strong, what a setup change does to the opener, or why a recorded balance proposal passed or failed. Not for one card's own numbers (use design-stat-what-if).
license: MIT
compatibility: Run from the repository root with Node, Git and tar. The commands write nothing except balance receipts at the --out path you choose.
metadata:
  game: cowboys-vs-wizards
  area: balance
  version: "1"
---

# Faction band and opening-seat advantage

The thresholds live in `.kiro/specs/night-shift-balance-contract/requirements.md` and are read by
`scripts/showdown-balance-contract.mjs` (test: `node --test tests/match/showdown-balance-contract.test.js`):

- NSB-1: each faction's win share within 45% to 55%, inclusive.
- NSB-2: the opener's distance from 50% grows by at most 1 percentage point versus the baseline.

Draws count in every denominator. Judge tune and holdout ranges separately.

## Measure the shipped rules

```sh
node scripts/balance-evidence.mjs run --from 900000 --deals 500 --out <scratch>/band.json
node scripts/balance-evidence.mjs verify <scratch>/band.json --rerun all
```

`verify` prints the faction result with a Wilson 95% interval and the first and second seat wins.
Pass `--out` outside `reports/balance/`: that folder is counted by the Dec 4 scorecard. At `66eac18`,
seeds 900000-900019 gave Cowboys 29 of 40 (Wilson 57.2%-83.9%), first seat 21 and second 19.

## Try a setup knob

```sh
node prototypes/showdown/sim.mjs 200          # deals, each from both seats
node prototypes/showdown/sim.mjs 200 2        # second player draws 2 extra cards
node prototypes/showdown/sim.mjs 200 1 6      # 1 extra card, 6-orb Bases
```

It prints first-player and Cowboy win shares, game length and events per game. At `66eac18`,
`sim.mjs 50` gave first player 60.0%, Cowboys 58.0%. These options are `createShowdown` options
(`secondPlayerCards`, `baseOrbs`); the rulebook default is 1 extra card and 5 orbs (section 3).
A setup change is a rules change: compare it with released rules on the same deals and treat its
promotion like design-rules-variant.

## Read the result

- A small sample's interval decides nothing. Quote counts, the interval and the seed range.
- Bot results describe the level-2 bot, the even-match decks and those seeds only.
- Fable approved 45-55% for both first-player and Cowboy shares over 2,000 games for the November
  snapshot (`docs/design/release-line.md`). Past numbers for the released rules at `b7dacf6`: seeds
  0-999 gave first seat 57.10% and Cowboys 59.40% (`docs/design/even-fight-preview.md`).
- A card-level 55% drawn-win alert can coexist with a passing faction band; that is
  design-card-substitution.

Recorded verdicts and how to re-derive them from committed evidence: `references/recorded-verdicts.md`.
