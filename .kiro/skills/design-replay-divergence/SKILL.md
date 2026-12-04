---
name: design-replay-divergence
description: Find where two Cowboys vs. Wizards Showdown rulesets part ways on the same recorded duel. Replays portable action streams on pinned engines with scripts/showdown-replay.mjs, reports the first divergence and saves the shortest pair as a regression. Use when a designer asks which turn or event a card or rules change first alters, wants a shareable replayable comparison, or needs to minimize a divergence. Not for tester reports on practice deals (use design-report-regression).
license: MIT
compatibility: Run from the repository root with Node, Git and tar; the pinned commit eedab9385931e093e156fdb7885c470eb2ec64eb must be in the local object store. Engines are rebuilt in a temporary directory; nothing in the checkout is written.
metadata:
  game: cowboys-vs-wizards
  area: deterministic-replay
  version: "1"
---

# Find the first divergence between two rulesets

A portable replay is a seed, a setup and an ordered list of exact `legalActions(state)` entries.
The same seed and actions always give the same game, so two engines fed the same list differ only
where their rules differ. Format, schema v1 and the Node/browser API: `proof/replays/README.md`.

## Commands (repository root)

| Goal | Command |
| --- | --- |
| Built-in Billy case | `node scripts/showdown-replay.mjs --billy` |
| Same pair from the Wizard seat | `node scripts/showdown-replay.mjs --pair proof/replays/billy-attack.json --rulesets billy --seat wizard` |
| Two separate files | `node scripts/showdown-replay.mjs --baseline A.json --candidate B.json --rulesets billy` |
| Fail when anything differs | add `--fail-on-divergence` |
| Shortest reproducing pair | add `--minimize` (not together with `--fail-on-divergence`) |

Stdout is one JSON comparison with `baseline`, `candidate`, `firstDivergence` and `explanation`.
`--billy` also checks the recorded turn, attack outcome and both endings.

| Exit | Meaning |
| ---: | --- |
| 0 | Both streams played. An expected difference is still a successful comparison. |
| 1 | Engine preparation or fixture check failed, `--fail-on-divergence` found a difference, or `--minimize` found none |
| 2 | Invalid command, artifact, ruleset or action; JSON diagnostic on stderr |

Known answer for the fixture (seed 726421019, Cowboys open, Billy attack 2 against the test-only 1):
`"firstDivergence":{"index":22,"kind":"events"}` with the explanation "Billy's attack left Bone Wall
with 0 orbs in the baseline and 1 in the candidate." Index 22 is zero-based action 22, on turn 7.

## Keep a divergence as a regression

```sh
node scripts/showdown-replay.mjs --billy --minimize > billy-regression.json
node scripts/showdown-replay.mjs --pair billy-regression.json --rulesets billy | grep -qF '"firstDivergence":{"index":22,"kind":"events"}'
node scripts/showdown-replay.mjs --pair billy-regression.json --rulesets billy --minimize | cmp billy-regression.json -
```

`grep` proves the saved pair still diverges at the same index and kind. `cmp` proves minimizing it
again gives the same bytes. Save the file where the task keeps its fixtures; write into
`proof/replays/` only when the task owns that folder.

## Limits

- The only trusted ruleset mapping is `billy` (`BILLY_RULESETS` in
  `scripts/showdown-replay-engines.mjs`: `original` and `billy-attack-1-test-only` at `eedab93`).
  Artifact data never selects a module, URL, patch or commit. Comparing other rulesets needs a new,
  reviewed mapping in code. Until one exists, compare outcomes on matched deals (design-stat-what-if).
- `node scripts/record-billy-replay.mjs` writes fresh portable inputs for that mapping to stdout.
- A comparison reads public views from the chosen `--seat`. It explains rules, not presentation;
  visual replay belongs to `apps/replay-inspector/`.

## Report

Seed, first seat, both ruleset identities, `firstDivergence` (index, kind, turn), the explanation,
both endings and the minimized file's path. Say it is an engine replay, not a human or browser
observation.
