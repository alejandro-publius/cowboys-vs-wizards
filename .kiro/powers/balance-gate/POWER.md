---
name: "balance-gate"
displayName: "Paired Balance Gate"
author: "Cowboys vs. Wizards"
repository: "https://github.com/alejandro-publius/cowboys-vs-wizards"
description: "Review a deterministic two-sided game's balance change. Explain which side or opening seat failed on the tuning or holdout seeds."
keywords: ["balance gate", "paired balance", "holdout seeds", "first-player advantage", "seat skew", "NSB-1", "NSB-2"]
---

# Paired Balance Gate

Try asking Kiro, “Run the paired balance gate on ci/plan.json and pairs.json. Which cohort and rule explain the verdict?”

## Explain a card or battlefield update

When a developer asks what an expansion changes, use the kit's study manifest and the recorded pairs. In a checkout with developer reviews, run `node "$KIT/balance-gate.mjs" --review path/to/study.json`. The installed package also accepts `frontier-balance --review path/to/study.json`. The [study format](../../../packages/frontier-kit/API.md#review-a-card-or-battlefield-update) names the reference decks, other matchups, battlefields and pilot policies.

Lead with the printed decision and quote the failed cells from the release-check table. The percentage band applies to faction wins. Opening-seat bias has a separate relative-growth check. Give the designer one matchup swing, the residual opening advantage and the first changed seed. Explain a counter or deck popularity only when the report contains event or field observations. If a planned matchup is missing, name it. Treat a passing change as a candidate for the designer's decision. The original JSON mode and its three exit codes are documented below. Review mode also returns 3 for incomplete coverage when the reference passes.

The gate compares two versions of a deterministic two-sided game, a **baseline** (what ships now) and a **candidate** (your change), on the same seeds and the same opening sides. It reads recorded outcomes only. It never runs or edits your game.

- **NSB-1, faction band:** in each cohort, each side's candidate win share is inside 45–55% inclusive.
- **NSB-2, opening-seat skew:** in each cohort, the opener's distance from a 50% win share grows by at most 1 percentage point from baseline to candidate.

Draws count in every denominator. The thresholds come from the pinned Night Shift contract, `.kiro/specs/night-shift-balance-contract/requirements.md`, in the Cowboys vs. Wizards checkout.

For a Showdown card proposal, use the [card balance steering](../../steering/card-balance-review.md). Read the card-choice table and the later-window deck watch when supplied. A fixed-deck study can answer a one-slot substitution question while leaving player pick rate and field share unmeasured. [Observation fields and example](../../../packages/frontier-kit/API.md#card-choices-and-deck-watch)

## What you need

- Node 22.18 or later. Nothing to install from npm.
- A local, reviewed checkout of Cowboys vs. Wizards. The steps below call it `$KIT`, the path to its `packages/frontier-kit` folder.
- Your own game workspace. The gate runs from any working directory. Relative paths resolve against that directory.

```sh
KIT=/path/to/cowboys-vs-wizards/packages/frontier-kit
LR=$KIT/examples/lantern-race
```

## Walk through Lantern Race from scratch

Lantern Race is a 60-line example in `$LR/rules.js`. It is not a Cowboys vs. Wizards game. Two lamplighters, `sun` and `moon`, alternate seeded die draws and race to light 8 lanterns. A 1 lights nothing, 2–5 light one and a 6 lights two. Sun's Kindle power lets a 1 light a lantern while Sun is behind. The variants are data in `VARIANTS`:

| Variant | Change from `biased` | Role in the walkthrough |
| --- | --- | --- |
| `biased` | none; Moon has no power | the shipped baseline, favours Sun |
| `eclipse` | Moon's 6 also snuffs one Sun lantern once Sun has 5 or more | the fix |
| `eclipse-rush` | `eclipse` plus the opener's first die counts as a 6 | the fix with a seat bias added |

Run these from your own game workspace.

1. **Commit the seed plan before tuning.** Copy the example plan: 75 tune seeds (1–75) and 75 holdout seeds (1001–1075), each played with both openers, so 150 games per arm per cohort.

   ```sh
   mkdir -p ci && cp "$LR/plan.json" ci/plan.json
   ```

2. **Record paired evidence.** `record-pairs.mjs CANDIDATE [BASELINE]` plays both versions on every planned (seed, opener) and prints one JSON object. The baseline defaults to `biased`. Each file is about 33 KB and takes well under a second.

   ```sh
   for c in eclipse biased eclipse-rush; do node "$LR/record-pairs.mjs" "$c" > "$c.pairs.json"; done
   ```

3. **Run the gate on each candidate** and read the exit code.

   ```sh
   node "$KIT/balance-gate.mjs" ci/plan.json eclipse.pairs.json; echo "exit $?"
   ```

4. **Compare with the expected results.** These are the measured results at checkout `1065501`. Sun's win share is the candidate's. The opener share is baseline → candidate.

   | Evidence | Exit | Verdict | Tune: Sun · opener · skew growth | Holdout: Sun · opener · skew growth | Failing rule |
   | --- | --- | --- | --- | --- | --- |
   | `eclipse.pairs.json` | 0 | PASS | 51.3% · 54.7% → 54.7% · 0.00 pp | 50.0% · 53.3% → 52.0% · −1.33 pp | none |
   | `biased.pairs.json` | 2 | REJECT | 55.3% · 54.7% → 54.7% · 0.00 pp | 58.0% · 53.3% → 53.3% · 0.00 pp | NSB-1 in both cohorts |
   | `eclipse-rush.pairs.json` | 2 | REJECT | 47.3% · 54.7% → 73.3% · 18.67 pp | 52.7% · 53.3% → 65.3% · 12.00 pp | NSB-2 in both cohorts |

   The faction rejection is the unchanged baseline: Sun wins 55.3% of tune games, just above 55%, and 58.0% of holdout games. The seat rejection keeps the factions inside the band (Sun 47.3% and 52.7%) but the opener's distance from 50% grows by 18.67 and 12.00 points, far beyond the 1-point tolerance. The fix passes with the opener at 54.7% because NSB-2 limits growth in seat skew. It does not require 50%.

   The evidence SHA-256 prefixes at this checkout are `69cfbe9606b3` (eclipse), `91d971f63731` (biased) and `9b73b80a00c0` (eclipse-rush). The same seeds and rules give byte-identical files. A different digest means the rules, plan or kit changed.

5. **Break the evidence on purpose** to see what INVALID looks like. Each case exits 1, prints one line on stderr and prints nothing on stdout.

   ```sh
   node -e 'const f=require("fs"),e=JSON.parse(f.readFileSync("eclipse.pairs.json"));e.holdout.splice(10,1);f.writeFileSync("missing-row.json",JSON.stringify(e))'
   node -e 'const f=require("fs"),e=JSON.parse(f.readFileSync("eclipse.pairs.json"));[e.tune[0],e.tune[1]]=[e.tune[1],e.tune[0]];f.writeFileSync("swapped.json",JSON.stringify(e))'
   printf '{"tune": [' > truncated.json
   for f in missing-row swapped truncated; do node "$KIT/balance-gate.mjs" ci/plan.json "$f.json"; echo "exit $?"; done
   ```

   | Input | Diagnostic |
   | --- | --- |
   | one holdout row removed | `INVALID: holdout: expected two paired rows per planned deal` |
   | first two tune rows swapped | `INVALID: tune: row 1: expected seed 1, sun first` |
   | truncated JSON | `INVALID: truncated.json: Unexpected end of JSON input` |

The kit also runs all four controls in one bounded command, which records each control twice, checks the pinned digests and calls the gate as a separate process. Run it from the root of the Cowboys vs. Wizards checkout. It prints `DEMO OK` and exits 0.

```sh
node packages/frontier-kit/examples/lantern-race/demo.mjs
```

## Connect your own simulator

The gate needs one function from your game: play one complete game for `(seed, opening side, rules version)` and return `{winner, endTurn}`. This adapter, saved as `ci/record-pairs.mjs` next to `ci/plan.json`, reproduced the three Lantern Race evidence files byte for byte. Replace the Lantern Race import and `play` with your simulator.

```js
// KIT=/path/to/cowboys-vs-wizards/packages/frontier-kit node ci/record-pairs.mjs CANDIDATE [BASELINE]
import {readFileSync} from "node:fs";
import {pathToFileURL} from "node:url";
const kit = process.env.KIT;
const {measurePairedCohort} = await import(pathToFileURL(`${kit}/index.js`).href);
// Replace this import and play() with your simulator: one complete game per (seed, opener, rules).
const {playLanternRace, variant} = await import(pathToFileURL(`${kit}/examples/lantern-race/rules.js`).href);
const play = (rules) => (seed, first) => playLanternRace(seed, first, rules);

const plan = JSON.parse(readFileSync(new URL("plan.json", import.meta.url), "utf8"));
const [candidate, baseline = "biased"] = process.argv.slice(2);
const evidence = {};
for (const cohort of ["tune", "holdout"]) {
  const rows = [];
  measurePairedCohort({...plan[cohort], sides: plan.sides,
    playBaseline: play(variant(baseline)), playCandidate: play(variant(candidate)),
    onPair: (pair) => rows.push(pair)});
  evidence[cohort] = rows;
}
process.stdout.write(`${JSON.stringify(evidence)}\n`);
```

- Seed every random source from `seed`, for example with `mulberry32(seed)` from `$KIT/seeded-rng.js`. Do not read the clock or a shared generator.
- Pass rules as data, or load two builds, so baseline and candidate differ only in the proposed change.
- Use the real game end. Do not turn timeouts or crashes into wins.
- Tune only against the tune cohort. Run the holdout once, after choosing the candidate.

## Input contract

If your simulator is not JavaScript, write the same JSON from any language.

- **Plan:** exactly `sides`, `tune` and `holdout`, for example `{"sides":["red","blue"],"tune":{"firstSeed":100,"deals":20},"holdout":{"firstSeed":500,"deals":20}}`. Use two distinct side names and seed ranges that do not overlap.
- **Evidence:** exactly `tune` and `holdout` arrays. Each array has two rows per planned deal, ordered by ascending seed, then by the plan's side order.
- **Row:** `{"seed":100,"first":"red","baseline":{"winner":"red","endTurn":6},"candidate":{"winner":"blue","endTurn":7}}`. `winner` is a side name, or `"draw"` or `null` for a genuine draw. `endTurn` is a positive integer.
- Each file is a regular UTF-8 JSON file of at most 64 MiB.

## Run it in GitHub Actions

Use this pinned step after the calling repository checks out its game and writes both files. The Action reads the two files and needs no secret or write permission. [Frontier Kit instructions](https://github.com/alejandro-publius/cowboys-vs-wizards/blob/27583b16aab4ab38805fab93b720d383eb4fb7d8/packages/frontier-kit/README.md)

```yaml
- uses: alejandro-publius/cowboys-vs-wizards/packages/frontier-kit@27583b16aab4ab38805fab93b720d383eb4fb7d8
  with:
    plan: ci/plan.json
    evidence: pairs.json
```

## Explain the verdict

The gate prints one JSON report on stdout for exit 0 and exit 2. `cohorts.tune` and `cohorts.holdout` each contain `gamesPerArm`, `baseline` and `candidate` (`wins`, `draws`, `firstWins`, `winSharePct`, `firstSharePct`), `seatSkewGrowthPp`, `switchedWinners` and `checks`. `policy` echoes the band and seat tolerance it read.

- **PASS (exit 0):** both rules held in both cohorts. Report `gamesPerArm` for each cohort.
- **REJECT (exit 2):** at least one rule failed. Name each failing cohort and rule. For NSB-1, give the candidate side shares and the inclusive 45–55% band. For NSB-2, give the baseline and candidate `firstSharePct`, each one's distance from 50%, and `seatSkewGrowthPp`. Growth up to 1 point passes. A negative value means the candidate reduced the opener's advantage.
- **INVALID (exit 1):** the gate could not evaluate the files. Quote the `INVALID:` line from stderr and name the input to correct: a missing, duplicated or out-of-order row, a wrong key set, unreadable JSON or overlapping seed ranges.
- `switchedWinners` counts paired games whose winner changed. Zero means the candidate changed no outcomes, as with `biased` against itself.

Leave the plan, evidence and game rules untouched during review. A PASS covers only those seeds and those two versions. Human playtests judge whether the game is clear and fun.

## Install and activation status

- **CLI install:** from a Cowboys vs. Wizards checkout, `kiro-cli powers install "$PWD/.kiro/powers/balance-gate"` prints `Installed power "balance-gate"`. On December 1, 2026, Kiro CLI 3.8.0 did this in a disposable profile (`HOME` and `KIRO_HOME` pointed at an empty folder). It copied this file to `~/.kiro/powers/installed/balance-gate/POWER.md` and added `{"name":"balance-gate"}` to `~/.kiro/powers/installed.json`. Running the same command again prints `Updated power "balance-gate"` and replaces the copy.
- **Kiro IDE:** open **Powers → Add Custom Power → Import power from a folder**, select `.kiro/powers/balance-gate` and click **Install**. [Kiro installation guide](https://kiro.dev/docs/powers/installation/)
- **Native activation:** not yet observed. A non-interactive chat in that disposable profile stopped at authentication (`Not logged in`) before any session started. The manual commands above give the same gate result with or without the Power loaded, because the Power only tells Kiro which command to run and how to read its report.
