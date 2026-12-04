---
name: qa-player-bug-repro
description: Triage a Cowboys vs. Wizards Showdown bug reported by a player or tester. Read the build from their Camp playtest report, reproduce it on the same route and seed, and pin a practice-deal report as a seeded regression case with scripts/check-showdown-regression-case.mjs. Use when someone pastes a playtest report, a screenshot or steps and asks whether the bug is real, still present or fixed. Not for writing the fix, balance complaints or replay files.
license: MIT
compatibility: Node only for the regression case (no browser, no dependencies). Reproducing on a page needs npm ci and installed Google Chrome. Keep case files under .artifacts/ until the task owner decides to track one.
metadata:
  game: cowboys-vs-wizards
  version: "1"
  area: game-qa
---

# Reproduce a player's report

1. **Intake.** Record the route (`/`, `/3d/`, `/graybox/`, `/showdown/` or `/poker/`), device and browser, the seed (`?seed=N` for Camp duels, `?practice=0` or `?practice=60`), the moves in the player's words and the exact log line they saw. Ask for the Camp playtest report; it names each duel's build ("Duels by build").
2. **Build.** Compare the report's 12-character label with `git rev-parse --short=12 HEAD`. A `+local` label is an uncommitted build. For the public site, compare with the commit in the live `build.json`. If they differ, say which build you reproduced on.
3. **Reproduce** through the normal entry on the same route and seed. Record observed, not reproduced or blocked, with what the page showed.
4. **Pin a practice-deal report** as a case (`showdown-regression-case/1`):

   ```sh
   node scripts/check-showdown-regression-case.mjs --revision
   node scripts/check-showdown-regression-case.mjs --case .artifacts/regression-cases/<name>.json
   ```

   The case holds only `schema`, `title`, `requirement`, `revision`, `scenario` (`{"kind": "practice", "seed": 0}` or seed 60), `moves` and `expect`. Moves are public choices by card name: `summon` (card, tributes), `spell` (card, target), `gear` (card, slot), `location` (card), `set` (card), `cover` (slot), `attack` (slot, target) and `end`. `expect` may state `turn`, `active`, `result`, `bases`, `boards` and `cue` (one log line).
5. **Read the exit.** 0: the replay shows what the case states. 1: it replays but the outcome differs, so either the behavior changed or the report is wrong. 2: the case was rejected (wrong revision, illegal or ambiguous move, unknown field).

## Report

Steps 1 to 3 as observed facts, the case file path and the script's JSON with its exit status. Write the player's outcome as they reported it. The correct outcome is the owner's decision (DSC-5); a fix is a separate task.

## Limits

The tool accepts only the shipped practice seeds, so a `?seed=N` Camp report stays a browser reproduction with recorded steps. `--demo` pins an older rules revision; after a rules change it prints `wrong revision` and exits 1. That is stale demo data, not a failure of your case. Never invent moves the player did not report.

Sources: [scripts/check-showdown-regression-case.mjs](../../../scripts/check-showdown-regression-case.mjs) · [docs/evidence/kiro-high-roi-implementations.md](../../../docs/evidence/kiro-high-roi-implementations.md) · [docs/evidence/showdown-build-identity-k087.md](../../../docs/evidence/showdown-build-identity-k087.md)
