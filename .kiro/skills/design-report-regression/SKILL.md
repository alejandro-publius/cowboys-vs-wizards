---
name: design-report-regression
description: Turn a Cowboys vs. Wizards Showdown tester's report from Boot Hill practice deal 0 or 60 into a pinned, replayable regression case with scripts/check-showdown-regression-case.mjs, then check whether it still reproduces. Use when a playtester says "I did X and the board or log showed Y" on a practice deal, or when a designer wants a report kept as a regression before a rules, card or log-wording change. Not for giving testers the practice links (use showdown-practice) or comparing two rulesets (use design-replay-divergence).
license: MIT
compatibility: Run from the repository root with Node. Reads only shipped source; writes nothing. Requirement IDs DSC-1 and DSC-5 in .kiro/specs/dec2-sprint-closeout/requirements.md.
metadata:
  game: cowboys-vs-wizards
  area: deterministic-replay
  version: "1"
---

# Pin a player report as a regression case

The script replays a case twice through the shipped session (`src/match/showdown-session.js`, the
closure the screen uses) from the Cowboy seat and compares only public information: Bases, boards,
counts and `presentEvent()` log lines. Hidden hands never appear in the output.

## Steps

1. Get the rules revision: `node scripts/check-showdown-regression-case.mjs --revision`.
   It hashes every file the replay imports (13 files under `src/game/` and `src/match/`). Any change
   to rules, cards, decks, the practice duel, the session or log wording changes it.
2. Write the case from the tester's public moves. Ask for the deal, each move in order and what the
   screen showed. Do not guess a move they did not report.
3. Run `node scripts/check-showdown-regression-case.mjs --case <case.json>`.

```json
{"schema": "showdown-regression-case/1", "title": "Practice deal 0: first Sheriff attack",
 "requirement": "DSC-5", "revision": "<from --revision>",
 "scenario": {"kind": "practice", "seed": 0},
 "moves": [{"type": "summon", "card": "Sheriff", "tributes": []}, {"type": "end"},
           {"type": "attack", "slot": 0, "target": 0}],
 "expect": {"turn": 3, "active": "cowboy", "bases": {"wizard": 3},
            "cue": "The Cowboys' Sheriff attacked Skeleton and left it on 2, and it hit back for 1."}}
```

This exact case reproduced (exit 0) at revision `58f0be15fad8be58` (commit `66eac18`).

## Case rules (enforced by the script)

- Top-level fields only: `schema`, `title`, `requirement`, `revision`, `scenario`, `moves`, `expect`.
- `scenario` is `{"kind": "practice", "seed": 0}` or seed `60` (`PRACTICE_SEEDS` in `src/match/showdown-practice.js`).
- Moves name cards by their printed name, never a copy number. Allowed shapes: `summon {card, tributes}`,
  `spell {card, target}`, `gear {card, slot}`, `location {card}`, `set {card}`, `cover {slot}`,
  `attack {slot, target}` (target 0-2 or `"base"`), `end {}`. Each move must match exactly one legal
  action; at most 200 moves and 64 KiB.
- `expect` holds at least one of `turn`, `active`, `result`, `bases`, `boards` (per side) and `cue`.
  `cue` must appear in the last move's log lines.

| Exit | Status | Meaning |
| ---: | --- | --- |
| 0 | reproduced | The report still holds |
| 1 | mismatch | It replays but the outcome differs: a live regression or a wrong report. `mismatches` lists field, expected and actual |
| 2 | rejected | Wrong revision, bad scenario, illegal or ambiguous move, unknown field, or a non-deterministic replay |

## After a rules change

A pinned case is rejected with "wrong revision", never silently re-derived. Replay it on the new
revision, read the new outcome, and decide with the designer whether the change was intended before
re-pinning. Record both revisions.

`--demo` checks a built-in positive case and three controls pinned at `c777dffd787de5a3`. At
`66eac18` the revision is `58f0be15fad8be58`, so `--demo` prints `"ok": false` and exits 1. That is the
script's stale-revision guard firing, not a reproduction failure. Report it; do not edit the script.

## Report

Case path, revision, exit status, `mismatches` or `reason`, and `lastLog`. Store the case with the
task's own evidence (`.artifacts/` is ignored by Git) unless the task owns a fixture folder.
