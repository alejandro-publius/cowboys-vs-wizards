---
name: design-referee-check
description: Check the Cowboys vs. Wizards Showdown engine against the frozen, independently written Python referee (proof/referee/referee.py) with npm run referee:quick and scripts/referee/legal-branches.mjs, and read the C1, C2, C3, F1 and F2 disagreement classes. Use when a designer or rules author wants independent confirmation that the engine still plays the rulebook after a rules clarification or an approved rules change, or asks why the referee and engine disagree on an action. Not for generated property checks of one rule (use design-rules-properties).
license: MIT
compatibility: Run from the repository root with Node and Python 3. Writes reports under .artifacts/referee/ (ignored by Git). The referee freeze pins proof/referee, the rulebook, the card CSV and the adapter; a mismatch stops with exit 2.
metadata:
  game: cowboys-vs-wizards
  area: rules
  version: "1"
---

# Independent referee agreement

The referee was written from `prototypes/showdown/RULEBOOK.md` and `proof/referee/SCHEMA.md`, not
from `src/game/showdown/`. Agreement on states after every action is evidence that the rules text
and the engine say the same thing.

## Commands (repository root)

| Step | Command | Pass looks like |
| --- | --- | --- |
| Quick main-line agreement | `npm run referee:quick -- --limit 3` | `referee:prove quick pass`, 0 state disagreements, 0 unsupported rules |
| Every legal branch, small | `node scripts/referee/legal-branches.mjs --limit 2` | exit 0 and `unexplained 0` |
| Other corpus range | `node scripts/referee/legal-branches.mjs --seed-start N --count M` | same |
| Recorded first divergence | `node scripts/referee/first-divergence.mjs` | see the note below |

Quick mode judges no pinned histories or browser verdicts and writes no proof receipt.
`legal-branches.mjs` without `--limit` runs the frozen 2,500-duel corpus. Its exit codes: 0 complete
with nothing unexplained, 1 an unexplained disagreement, main-line difference, crash or incomplete
run, 2 a precondition failed. At `66eac18`, `--limit 2` asked 6,864 candidates at 127 positions:
139 classified disagreements, 0 unexplained, 0 engine self-check failures.

## Disagreement classes (counted, never hidden)

| Class | Meaning |
| --- | --- |
| C1 | Hellfire cast with no enemy troops: the engine refuses it, the frozen referee accepts it (SCHEMA.md R10) |
| C2 | A later copy of a card in hand: the engine lists only the first copy of each name |
| C3 | Tributes listed out of slot order: the engine sorts them, the referee discards in listed order (R6) |
| F1, F2 | A wire form the engine does not take, equal to its canonical counterpart in the referee |

Anything outside these classes is "unexplained" and is a finding. Alex kept the current Hellfire rule
(`docs/evidence/showdown-hellfire-decision-packet.md`); C1 stays a recorded difference in the frozen
referee. Triage history: `docs/evidence/kiro-referee-disagreement-triage.md`.

## After a rules change

A change to the rulebook or `prototypes/showdown/cards.csv` breaks the freeze precondition (exit 2).
That is intended: the referee must be rewritten and re-frozen for the new rules by its owner before
it can vouch for them. `docs/design/even-fight-preview.md` lists this for promoting Even Fight.

`node scripts/referee/first-divergence.mjs` exits 2 at `66eac18` with "first-divergence stale:
src/game/showdown changed since the first run". It reproduces only the preserved first-run receipt
and fails closed once the engine changes. Report that, and use the two commands above for the
current engine.

`npm run referee:prove` (full proof with receipts) is release evidence owned by Codex; do not run it
for design questions.

## Report

Commands, exit codes, counts per class, any unexplained case with its seed and action, and the
engine revision. Delete `.artifacts/referee/` output you created if the task does not keep it.
