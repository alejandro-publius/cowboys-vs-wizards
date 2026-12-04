---
name: design-decision-branch
description: Test whether one in-duel choice in Cowboys vs. Wizards Showdown actually matters (ride past or fight, which target, cast or hold, cover or attack) by replaying both arms from the same seeded position on the real engine, and keep shipped decision positions honest with scripts/outrider-gate.mjs. Use when a designer wants a counterplay table, a fixed "try this turn" position, a ride-or-fight study or a Dragon target comparison. Not for answering a player's ride question (use the showdown-ride-decision Power skill).
license: MIT
compatibility: Run from the repository root with Node. The gate and tests read shipped source and write nothing. Promotion of any position into advice, a bounty or a rule is Fable's decision.
metadata:
  game: cowboys-vs-wizards
  area: decision-design
  version: "1"
---

# Compare both arms of one decision

A decision is worth teaching only if, from the same position, the arms end differently often
enough under a fixed continuation. Hold everything else equal.

## Method (from experiments/showdown-outrider/decision/README.md)

1. **Branch point.** One seed, one deck pair, one bot. Replay the shared prefix of actions through a
   fresh `createShowdownSession`, so both arms share the shuffle and the position.
2. **Arms.** Each arm is one exact entry from `session.legal()`, for example
   `{type: "attack", slot, target: "base"}` against `{type: "attack", slot, target: t}`.
3. **Identity control.** Stop if the two arms' public views or legal actions differ at the branch.
4. **Continuation.** Play both arms to the end with the same fixed policy. Cap the decisions.
5. **Classify each pair:** arm-A-only win, arm-B-only win, both win, both lose, other (draw or cap).
   Only one-arm wins are clean reversals.
6. **Controls:** each arm replayed twice gives the same result; the same action on both arms gives
   identical results; record what the policy itself chose at the branch.
7. **Pre-register** disjoint search and holdout seed ranges and the support rule before running.
   The Outrider rule: at least 5 clean reversals in the holdout, the cue names the winner in at least
   2/3 of them, and beats always-A and always-B. No second holdout.

For a quick counterplay table, a single position is enough. Example: Mounted Billy against the draft
Toll Conjurer on seed 1, turn 3 (ride, fight, ride after Hex, fight after cover) in
`docs/design/showdown-update-proposals.md`. Say it demonstrates a trade-off; it measures no rate.

## Shipped decision positions

| Position | Where | Check |
| --- | --- | --- |
| Experiment turns `dragon-c5` (seed 3), `dragon-c5-70` (seed 70) | `src/match/showdown-turn.js` `TURNS`, opened with `?turn=<id>` | `node --test tests/match/showdown-turn.test.js` |
| Outrider cases `case-a` to `case-j` | `experiments/showdown-outrider/decision/`, `?outrider=case-e` | `node scripts/outrider-gate.mjs --check` |

The gate replays both arms of every case through `src/match/showdown-outrider.js` and compares each
outcome with `results.json` and each transcript digest with `docs/evidence/outrider-gate/receipt.json`.
At `66eac18` it printed "Outrider gate: 10 fresh, 0 stale". A stale case removes the Camp button and
Ledger results at build time. `--write` refreshes the receipt only when every outcome matches;
leave it to the case owner. Also: `node --test tests/match/showdown-outrider-gate.test.js`.

Known finding at `66eac18`: `node experiments/showdown-outrider/decision/check.mjs` exits 1 with
`replay action not legal: {"type":"attack","slot":0,"target":0}`, so
`experiments/showdown-outrider/decision/decision.test.js` fails 1 of 4. The shipped gate is fresh.
Treat the search records as historical until that checker is repaired by its owner.

Worked multi-checkpoint example: `experiments/showdown-dragon-strategy/README.md` (counter, referee and
rival search on the canonical engine). For a blind second opinion, the
`showdown-strategy-reviewer` agent sees only sanitized public boards.

## Report

Seed, prefix length, branch turn, both arms' actions and endings (winner, turn, both Bases), pair
counts per range and the controls' results. Bot results are not advice and say nothing about what
a human understands.
