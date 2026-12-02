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
