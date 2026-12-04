---
name: design-opponent-fairness
description: Check that a Cowboys vs. Wizards Showdown opponent (the Wizard bot at levels 0, 1, 1.5 and 2, the Boot Hill opening opponent, or the opt-in Wizard lesson Hellfire policy) decides only from its own seat's view and plays legal plans, using the beginner seat privacy tests (BSP-1 to BSP-4), the fair-bot tests and the Wizard lesson policy. Use when a designer changes or proposes opponent behaviour, asks whether the bot cheats by reading hidden cards, or wants a Hellfire hold-or-cast policy checked. Not for how hard a fight is (use design-difficulty-ramp).
license: MIT
compatibility: Run from the repository root with Node; the property test needs npm ci (fast-check). Tests write nothing. scripts/wizard-lesson/train.mjs launches native Kiro agents and is out of scope here.
metadata:
  game: cowboys-vs-wizards
  area: opponents
  version: "1"
---

# Opponent fairness

Contract (`.kiro/specs/beginner-seat-privacy/requirements.md`):

- BSP-1: the beginner picks from the acting seat's visible position and legal moves only.
- BSP-2: all ten recorded Outrider cases reproduce both branches; the archived policy reproduces
  the 120 historical level-zero outcomes.
- BSP-3: two positions with the same seat view get the same actions until a draw or trap reveals
  something, for either seat and levels 0, 1, 1.5 and 2.
- BSP-4: keep a shrinking counterexample against the historical policy, permute hidden cards, and
  keep the first-legal Boot Hill check at no fewer than 36 Cowboy wins in 40 deals.

Origin: on seed 6 the November 20 Wizard changed its first summon when two hidden Cowboy cards
swapped places (`docs/evidence/beginner-wizard-privacy/README.md`).

## Checks

```sh
node --test tests/game/showdown-fair-bot.test.js tests/match/showdown-wizard-seat.test.js
node --test tests/game/beginner-hidden-info.property.test.js
node --test tests/game/wizard-lesson-policy.test.js
node scripts/outrider-gate.mjs --check
```

At `66eac18`: fair-bot 5 passed, Wizard seat 6, hidden-info property 4, Wizard lesson policy 10,
Outrider gate "10 fresh, 0 stale". SP7 (a bot's plan is legal at every level) is in
design-rules-properties; SP4 and `contract-hidden-invariance` cover what a seat view reveals.

## Wizard lesson Hellfire policy

`src/game/showdown/wizard-lesson-policy.js` (`kind: "wizard-hellfire-hold"`) changes only the
Wizard CPU, only when a player opts in: cast Hellfire in an emergency, hold it when the Cowboys have
few troops and low attack, otherwise use the normal planner. Without a policy it must match
`playTurn(state, 2)`.

`node proof/wizard-lesson/find-bait.mjs 0 200` searches for an authentic bait episode with the
level-2 bot on both seats and prints JSON (exit 2 when none is found). Redirect it to a scratch
file; writing `proof/wizard-lesson/bait-search.json` belongs to that folder's owner. The coach and
challenger agents run only through `scripts/wizard-lesson/train.mjs`, which spends native model calls;
do not start it for a design check. `proof/wizard-lesson/README.md` still lists the policy tests as
pending and says no `bait-search.json` exists; at `66eac18` the tests pass and the file is present.
Report that drift instead of editing the README.

## Report

Which seat and level changed, the hidden-information tests and their results, and any position where
the opponent's choice moved with hidden cards (seed, turn, both hidden orders). Bot behaviour changes
in `src/game/` need an approved spec.
