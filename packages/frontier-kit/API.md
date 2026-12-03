# Frontier Kit 0.1.0

Frontier Kit gives a two-sided game reproducible random draws and measures how often changing its rules changes the winner. The two JavaScript entry points are ES modules with TypeScript declarations. The CLI runs on Node 22.18 or later.

Existing file-style imports can keep their filenames. `frontier-kit/index.js` resolves to `frontier-kit`, and `frontier-kit/seeded-rng.js` resolves to `frontier-kit/seeded-rng`.

## Install the tarball

In the consuming game, install the archive from the Frontier Kit package workflow or a local build.

```sh
npm install ./frontier-kit-0.1.0.tgz
```

To build the archive from the Showdown source root, run the following commands. npm runs the kit's `prepack` step. It copies the original deal generator, contract reader, written requirements and license into the package. Only the producer needs the checkout.

```sh
mkdir -p .artifacts/frontier-kit
npm pack ./packages/frontier-kit --pack-destination .artifacts/frontier-kit
```

## Seeded draws

```js
import {mulberry32} from "frontier-kit/seeded-rng";

const next = mulberry32(0);
const die = 1 + Math.floor(next() * 6);
```

`mulberry32(seed)` accepts any finite number, truncates it toward zero and wraps it modulo 2³². Other inputs throw `TypeError`. Each call creates an independent stream of numbers in [0, 1). Start a fresh stream for each simulated game so both rulesets see the same deal.

## Paired cohorts

`frontier-kit` exports `measurePairedCohort`, `PairedCohortError`, `DRAW` (the string `"draw"`) and `MAX_DEALS` (1,000,000). Supply two synchronous functions that play your game to completion.

```js
import {measurePairedCohort} from "frontier-kit";
import {playBaseline, playCandidate} from "./my-game.js";

const rows = [];
const counts = measurePairedCohort({
  firstSeed: 0, deals: 100, sides: ["copper", "slate"],
  playBaseline, playCandidate,
  onPair: row => rows.push(row),
});
```

- Each play function receives `(seed, first)` and returns `{winner, endTurn}`. Use a side name, `DRAW` or `null` for the winner and a positive safe integer for the ending turn.
- Seeds start at a nonnegative safe integer. The last seed must also be safe. Request 1 through `MAX_DEALS` consecutive seeds. Supply two distinct side names matching `^[a-z][a-z0-9-]{0,31}$`. The name `draw` is reserved.
- Each seed runs in ascending order with both openers in side order. For each opener, the baseline runs first and the candidate second. Optional `onPair` receives a frozen `{seed, first, baseline, candidate}` row with null draws normalized to `"draw"`.
- The result contains `gamesPerArm` (twice the deal count), `switchedWinners`, and `baseline` and `candidate` totals. Each arm contains `wins` keyed by side, `draws` and `firstWins`. Invalid cohort inputs or reported outcomes throw `PairedCohortError`.

## Balance CLI

Save this shape as `plan.json`. Choose two disjoint seed ranges before comparing rulesets.

```json
{
  "sides": ["copper", "slate"],
  "tune": {"firstSeed": 0, "deals": 100},
  "holdout": {"firstSeed": 1000, "deals": 100}
}
```

Run one paired cohort per range. Write the collected rows to `pairs.json` as `{"tune": [...], "holdout": [...]}`. Each row contains the two outcomes from the same seed and opener, for example `{"seed":0,"first":"copper","baseline":{"winner":"copper","endTurn":6},"candidate":{"winner":"slate","endTurn":6}}`. Both inputs must be regular UTF-8 JSON files of at most 64 MiB each.

```sh
npm exec --offline -- frontier-balance plan.json pairs.json
```

| Exit | Output | Meaning |
| --- | --- | --- |
| 0 | JSON on stdout, `verdict: "PASS"` | Both checks pass on tune and holdout. |
| 2 | JSON on stdout, `verdict: "REJECT"` | At least one measured check failed. |
| 1 | `INVALID:` on stderr | The command, input files, pairing or contract could not be validated. |

The report includes `policy` and `cohorts.tune` and `cohorts.holdout` with counts, shares, switched winners and each check. It ends with a `receipt` of its inputs, described below. NSB-1 requires both candidate win shares to lie within 45–55%, inclusive, counting draws in the denominator. NSB-2 allows the opener's absolute distance from a 50% win share to grow by at most one percentage point against the paired baseline. The tarball includes the contract at `dist/.kiro/specs/night-shift-balance-contract/requirements.md`. Both thresholds come from the [original requirements on GitHub](https://github.com/alejandro-publius/cowboys-vs-wizards/blob/25dfcf2afef3c03a2046ad8e79cd6f1e6aa9abf2/.kiro/specs/night-shift-balance-contract/requirements.md).

## Check a report in another repository

The `receipt` holds three SHA-256 digests, each written as 64 lowercase hexadecimal characters. Use them to check a verdict that travels with its inputs to another repository or release.

| Key | SHA-256 of |
| --- | --- |
| `planSha256` | The plan file's bytes exactly as read, before UTF-8 decoding and JSON parsing |
| `evidenceSha256` | The paired-evidence file's bytes exactly as read |
| `policySha256` | The report's `policy`, written as compact UTF-8 JSON by `JSON.stringify` |

The gate reads each input file once and hashes the same bytes it evaluates. Different whitespace, key order or ending turns change an input digest even when every count stays the same, so carry the files byte for byte. The bundled thresholds serialize as `{"band":[45,55],"seatTolerancePp":1}` and hash to `8491ad4b6bc2bdddc36b7f26ed7aaa8218e6a976a6be6cc2a456907a3997218d`.

Save the report as `report.json` beside the original plan and evidence. From that directory, hash the inputs and the report's policy.

```sh
shasum -a 256 plan.json pairs.json   # or sha256sum on Linux
node -p 'require("node:crypto").createHash("sha256").update(JSON.stringify(require("./report.json").policy)).digest("hex")'
```

Compare the three digests against `planSha256`, `evidenceSha256` and `policySha256`. To check the verdict, run the installed gate on the original files. With the same thresholds it reproduces the verdict, counts and receipt.

## Review a card or battlefield update

The developer review reads your existing paired results. The shortest example uses [Switchyard Draft's study](../../examples/frontier-kit-consumer/study.json) and its `pairs.json`. From your own game, call the installed CLI with a study like this one.

```json
{
  "change": "New salvage card",
  "baseline": "Rules revision before adding the card",
  "candidate": "Rules revision with one card replaced",
  "pilots": "Both seats use the same fixed bot policy",
  "reference": {
    "decks": ["Starter riders", "Starter wizards"],
    "map": "Depot", "plan": "plan.json", "evidence": "starter-pairs.json"
  },
  "matchups": [
    {
      "decks": ["Salvage", "Rush"], "map": "Depot",
      "plan": "plan.json", "evidence": "salvage-rush-depot.json"
    }
  ],
  "expectedMatchups": [
    {"decks": ["Salvage", "Rush"], "map": "Depot"},
    {"decks": ["Salvage", "Rush"], "map": "Coast"}
  ]
}
```

```sh
frontier-balance --review study.json > balance-update.md
```

Use the baseline and candidate revisions and bot versions that generated your data. Deck labels follow the order of `plan.sides`. All groups use those two side identifiers. Evidence paths are relative to the study file. Each group has its own validated tuning and holdout pairs. Change one rule for a card comparison. To measure a battlefield effect, hold both decks, pilots, seeds and opening orders fixed across maps. A full expansion comparison measures the package as a whole.

The reference is the environment whose thresholds you agreed to use for this decision. Additional matchup rows show how strategies gain or lose, including natural counters. No assumed popularity weights are applied. Supply `expectedMatchups` to name the environments you need to see before release. A missing Coast result in the example appears explicitly. The report prints held-out win shares, draws, opening-seat advantage, median turns, changed outcomes and the first changed seed and opener. Its details give the paired change interval and file digests.

| Exit | Developer decision |
| --- | --- |
| 0 | The reference passed and all requested matchups are present. Review the numbers and the changed deal. |
| 1 | An input was invalid. Correct the input before interpreting the results. |
| 2 | The reference failed on tuning or holdout. The report also lists any missing matchups. |
| 3 | The reference passed and at least one explicitly requested matchup is missing. |

**Deck popularity and counterplay.** The following optional fields accept observations from your game. `field.decks` covers every observed selection in each named window, including an “Other” bucket if needed. For each signal define its denominator precisely and count the same opportunity in both versions. For example, count games where a card was drawn for win-when-drawn, and count legal response windows for a counterplay rate. Zero observed opportunities produce “No observations.” Counts below illustrate the input format.

```json
{
  "field": {
    "source": "League registration records",
    "beforeWindow": "Week before update", "afterWindow": "Week after update",
    "decks": [
      {"name": "Salvage", "before": 5, "after": 8},
      {"name": "Other", "before": 15, "after": 12}
    ]
  },
  "signals": [{
    "name": "Attack cancelled",
    "opportunities": "First troop attack while the trap is armed, Salvage vs Rush at Depot",
    "source": "Matched event logs for the baseline and candidate",
    "baseline": {"hits": 2, "total": 10}, "candidate": {"hits": 5, "total": 12}
  }]
}
```

**How much of a change came from the card, and how much from the opponents faced.** Add `studyRevision` and an optional `expansionEvidence` path to the study. Relative paths resolve from the study file. The file holds one focal deck and one or two mixes of opponent-and-battlefield weights. The held-out win rates for each cell come from the matchups the study already validated, so the file contains none. A matchup is matched on the focal deck's side, the opponent and the map. A deck recorded only on the other side is reported and is never merged in.

```json
{
  "version": 1,
  "studyRevision": "rev-1",
  "focal": {"deck": "Salvage", "side": "ember"},
  "fieldMixes": [
    {"id": "week-1", "role": "original", "kind": "observed", "unit": "observed-encounters",
     "population": "Ladder games", "window": "Week 1", "source": "Match log",
     "cells": [{"opponent": "Rush", "map": "Depot", "count": 50}, {"opponent": "Other", "map": "Depot", "count": 50}]},
    {"id": "rush-heavy", "role": "new", "kind": "scenario", "name": "80/20 Rush",
     "cells": [{"opponent": "Rush", "map": "Depot", "weight": 0.8}, {"opponent": "Other", "map": "Depot", "weight": 0.2}]}
  ]
}
```

The report adds a "Field mix and card effect" section and the file's SHA-256. The card effect at the original mix is `Σ original weight × (after − before)`. When only one card changes between builds, this is the estimated effect of that card. When several rules change, it measures their combined effect. The effect of the new mix alone is `Σ (new weight − original weight) × win rate after`. A win is a focal-side win, and draws count as zero and are shown. In the example, a deck that wins 60% against Rush and 40% against Other in both versions has a 0.00 pp card effect and a +6.00 pp mix effect. An observed mix needs `unit` (`observed-encounters` or `scheduled-pairings`), population, window and source. A scenario is labeled hypothetical. List every cell in both mixes, using weight or count 0 where a cell has none. With only the `original` mix the card effect stands alone. A missing positive-weight matchup or a missing mix withholds only the estimates that need it, and the report says which cell or mix. Mistakes in this file exit 1. Studies without `expansionEvidence` print exactly what they did before.

Deck choice reflects the observed field in those windows. A win rate conditional on drawing or playing a card can suggest what to investigate. Use a matched one-card replacement to estimate what the card changed.

**On GitHub.** In the toolkit checkout, add the following step after the recorded inputs are available. Other repositories can use `alejandro-publius/cowboys-vs-wizards/packages/frontier-kit@<kit-commit>` pinned to a revision containing developer reviews. The Action writes the brief to the job summary, including measured rejections and missing coverage. Existing callers can keep using the `plan` and `evidence` inputs for JSON.

```yaml
- name: Review the balance update
  uses: ./packages/frontier-kit
  with:
    review: ci/study.json
```

With the [Kiro balance Power](../../.kiro/powers/balance-gate/POWER.md), ask “Read this study, name the change to hold or review, and show me the first deal worth opening.” [Showdown bulletin and recorded comparison](../../docs/evidence/showdown-balance-brief.md)

To measure the benefit in your studio, keep the revision, your initial decision and the time you spent reviewing a real change. After reading the report, record the decision you took, the deal or matchup that informed it, the active review minutes and any Kiro credits. A comparable manual review gives you a basis for reporting time saved.

### Card choices and deck watch

Add `cardEvidence` to a study to compare a proposed card with the incumbent. Use one entry per card, including both cards when data exists. Name the source and decision pool (faction, format, pilots, windows and deck-list snapshot). Supply the same eligible population for each rate within a window. Each arm accepts these counts.

| Field | What to count |
| --- | --- |
| `picks.hits` / `picks.total` | Choices of the card / eligible offers containing the card and an alternative. Count a skipped offer and deduplicate copies inside one offer. |
| `decks` | `total` played lists, `wins` winning lists, `withCard` lists containing any copy and `winsWithCard` winning lists containing any copy. Count one eligible seat per game. The report compares the card's presence among winners with its presence across all lists. |
| `drawnWins.hits` / `drawnWins.total` | Owner wins / games in which a copy reached the owner's hand. Unwon games, including draws, stay in the denominator. |

Omit a measure or an arm when the observations are unavailable. A recorded 0/10 is 0%. An observed 0/0 has no estimate. An owner win rate strictly above 55% when drawn triggers Showdown's card watch. Check the side's overall win rate, the size of the sample and a matched slot swap. The watch leaves the release verdict to the paired gate.

This example uses the recorded Sheriff’s Office substitution. Decks were assigned. The control included zero copies. Every candidate Cowboy list contained one. [Worked designer review and source games](../../docs/evidence/showdown-card-choice-review.md)

```json
{
  "cardEvidence": [{
    "card": "Sheriff’s Office",
    "scope": "Even Fight starting Cowboy lists vs stock Wizards, level-2 bots, 500 seeds with both openers",
    "source": "Catalog control and Office receipts at 07e2b791",
    "baseline": {
      "decks": {"total": 1000, "wins": 613, "withCard": 0, "winsWithCard": 0},
      "drawnWins": {"hits": 0, "total": 0}
    },
    "candidate": {
      "decks": {"total": 1000, "wins": 686, "withCard": 1000, "winsWithCard": 686},
      "drawnWins": {"hits": 509, "total": 708}
    }
  }]
}
```

To screen an observed deck metagame, set `field.unit` to `"human-chosen-deck-games"`. Each selection must then represent a played seat with a freely chosen deck. Count each win, loss and draw once in the corresponding deck's games. For a named archetype with measured outcomes, add `afterWins` to its existing `field.decks` row. The report uses `afterWins / after` for win rate and `after / sum(after)` for field share. Both counts must come from the same pool and later window. Leave `afterWins` absent for pooled “Other” and for decks without outcomes. Tournament registrations alone support the share table only.

An archetype reaching both 55% wins and 15% share earns a review flag. Those are Showdown's inclusive comparison points inspired by Riot's ranked snapshots. Tiny samples can cross either number, so the report shows the underlying counts. An alert has no effect on the CLI's release exit code. [Riot's published benchmarks](https://playruneterra.com/en-us/news/game-updates/patch-2-5-0-notes/)
