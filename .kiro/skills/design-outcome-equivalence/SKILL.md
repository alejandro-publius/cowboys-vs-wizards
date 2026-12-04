---
name: design-outcome-equivalence
description: Prove that a Cowboys vs. Wizards Showdown change meant to leave play untouched (a refactor, a data move, card text or log wording, a presentation change) produces identical seeded games, by comparing scripts/showdown-smoke.mjs record digests and the raw state and log digests of scripts/showdown-trap-corpus.mjs at the base and the head commit. Use when a designer or rules author claims "no gameplay change" and wants evidence, or must show which games a supposedly neutral edit altered. Not for comparing two intended rulesets (use design-replay-divergence).
license: MIT
compatibility: Run from the repository root with Node, Git and tar. Unpacks the base commit into a temporary directory and writes nothing in the checkout.
metadata:
  game: cowboys-vs-wizards
  area: deterministic-replay
  version: "1"
---

# Show that a neutral change is neutral

The engine is deterministic for a seed (`stable-log-replay`, SP6). If base and head play the same
games, their game records hash the same.

## Whole games: smoke digest

```sh
WORK=$(mktemp -d); mkdir "$WORK/base"
git archive <base-commit> | tar -x -C "$WORK/base"
node "$WORK/base/scripts/showdown-smoke.mjs" --from 0 --count 200 --json > "$WORK/base-smoke.json"
node scripts/showdown-smoke.mjs --from 0 --count 200 --json > "$WORK/head-smoke.json"
node -e 'const [a, b] = process.argv.slice(1).map((f) => require(f).recordsSha256); console.log(a === b ? "same games" : "games differ", a, b)' "$WORK/base-smoke.json" "$WORK/head-smoke.json"
rm -rf "$WORK"
```

Each record holds seed, opener, winner, ending, turns and the cards each side played; `--count` is
at most 200 deals per run, so repeat with other `--from` ranges for more. At `66eac18` against
itself, seeds 0-49 gave `79e2f3ac...` from both trees. A difference means some game changed: compare
`records` row by row to find the first seed and opener, then replay it (design-replay-divergence
needs a trusted ruleset mapping; otherwise read both games' turns).

## States, events and log lines: corpus digests

```sh
BASE=$(mktemp -d)
git archive <base-commit> src/game package.json | tar -x -C "$BASE"
node scripts/showdown-trap-corpus.mjs "$BASE" . --seeds 80
rm -rf "$BASE"
```

It plays each seed with the level-2 bot on both sides in both roots and prints `digests`:
`parentRaw` equal to `newRaw` means identical states and events; `parentLines` equal to `newLines`
means identical `presentEvent` text. Its PASS verdict is specific to the Bear Trap log fix
(`.kiro/specs/showdown-bear-trap-log/bugfix.md`, evidence `docs/evidence/showdown-bear-trap.md`): it
requires every changed line to be a fatal trap line and at least one to change. For any other neutral
change, ignore the verdict and exit code and compare the digests. At `66eac18` against itself
(5 seeds) both pairs were equal and the verdict was `FAIL (1)`, as expected for an unchanged tree.

## Smaller signals

- `node scripts/check-showdown-regression-case.mjs --revision` hashes every file the practice
  replay imports. An unchanged revision means none of them changed.
- `node scripts/outrider-gate.mjs --check` compares both arms of every Outrider case with its
  receipt; an edit that leaves both lines identical stays fresh.
- `node scripts/export-card-library.mjs --check`, `node scripts/sync-card-specs.mjs --check` and
  `node scripts/build-rules-desk.mjs --check` confirm generated card and rules text did not drift.

## Report

Base and head commits, seed ranges, both digests per check, and the first changed seed if any.
Identical bot games do not show that a presentation change reads well; that needs a person.
