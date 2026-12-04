---
inclusion: fileMatch
fileMatchPattern:
  - "scripts/balance-evidence.mjs"
  - "reports/balance/**"
  - "scripts/showdown-smoke.mjs"
  - "scripts/billy-seat-audit.mjs"
  - "scripts/billy-balance-gate.mjs"
  - "scripts/field-trial-*.mjs"
  - "scripts/showdown-balance-contract.mjs"
  - "docs/evidence/billy-seat-audit/**"
  - "experiments/showdown-outrider/decision/**"
  - ".kiro/specs/night-shift-balance-contract/requirements.md"
  - ".github/workflows/showdown-nightly.yml"
---

# Simulation receipts

Use when running bot duels for a balance count, a seat audit, a field trial or a pre-registered search. The fields every simulation record needs are in `build-evidence.md`. Reading a card's result is `card-balance-review.md`.

- Play a committed engine, never the working tree. `node scripts/balance-evidence.mjs run --from <seed> --deals <n> --commit <ref>` plays a `git archive` snapshot of `src/game` with that snapshot's level-2 bot, from both seats.
- A Showdown receipt in `reports/balance/` is `cvw-balance-report/1`: `games` equals `(to - from + 1) × gamesPerDeal` and the results sum to `games`. The scorecard identifies a duel by engine, bot, decks, games per deal and seed, and counts only commits behind HEAD. A repeated or overlapping range adds nothing.
- Fix seed ranges before the first run, and keep tuning and holdout ranges apart. Run the holdout once, after the tuned rule or value is committed, and report every seed tried. The Outrider search README is the worked pre-registration.
- Count draws in every denominator. NSB-1 and NSB-2 come from the balance contract through `scripts/showdown-balance-contract.mjs`, which reads only that file's small grammar and fails closed. Changing a threshold is a design decision for Alex and Fable.
- `scripts/showdown-smoke.mjs` is a regression signal: it approves no card, and it takes deck copies from `DECKS`, so it does not measure a spec's `copies`.
- The seat audit replays its frozen protocol and compares every field with `docs/evidence/billy-seat-audit/`. `--record` writes only `.artifacts/billy-seat-audit/`. Never refresh the committed result to make the gate pass.
- `scripts/simulate-matches.mjs` and `scripts/deck-balance.mjs` play the retired lane engine. Their counts are not Showdown evidence.

Checks: `node scripts/balance-evidence.mjs verify`; `node scripts/billy-balance-gate.mjs --arm candidate`; `node scripts/billy-seat-audit.mjs --verify` (replays 100,000 games).

Sources: [report contract](../../docs/SCORECARD.md#report-contracts) · [Outrider pre-registration](../../experiments/showdown-outrider/decision/README.md) · [ride search workflow](../workflows/showdown-ride-search.workflow.json) · [field trial workflow](../workflows/night-shift-field-trial.workflow.json) · [nightly simulations](../../.github/workflows/showdown-nightly.yml)
