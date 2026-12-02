# Frontier kit

Showdown and Boot Hill Poker share two dependency-free modules. Each game owns its rules. The optional Node CLI and GitHub Action below review paired outcomes from any deterministic two-sided game.

For a new card or map, ask Kiro which decks gained, how quickly games ended and where a player could respond. The developer review summarizes recorded matchups, flags missing battlefield evidence, and can include real deck choices and card events. [First study in your game](API.md#review-a-card-or-battlefield-update) · [Showdown balance bulletin](../../docs/evidence/showdown-balance-brief.md)

## Install Frontier Kit 0.1.0

With Node 22.18+ and npm, install the tarball in your game's directory with `npm install ./frontier-kit-0.1.0.tgz`. The package includes the seeded generator, paired-cohort API, TypeScript declarations and `frontier-balance` CLI. The CLI reads the balance policy bundled with that version. [Package API and packing instructions](API.md)

The examples and recorded checks below use a Showdown source checkout. Switchyard Draft installs the tarball and includes a workflow for running its passing and failing simulations from its own repository. [Standalone consumer](https://github.com/alejandro-publius/cowboys-vs-wizards/tree/main/examples/frontier-kit-consumer)

## Try it first: Lantern Race

[Lantern Race](https://github.com/alejandro-publius/cowboys-vs-wizards/tree/25dfcf2afef3c03a2046ad8e79cd6f1e6aa9abf2/packages/frontier-kit/examples/lantern-race) is a 60-line rules demo made for this README. It is not a game route and shares no rules with Showdown or Poker. Two lamplighters, `sun` and `moon`, take turns drawing one seeded die and race to light 8 lanterns. A 1 lights nothing, 2–5 light one lantern and a 6 lights two. Sun's Kindle power lets a 1 light a lantern while Sun is behind. Moon has no power in the **biased** baseline, so Sun wins more often. The deliberate fix, **eclipse**, gives Moon a power: a 6 also snuffs one of Sun's lanterns once Sun has 5 or more.

With Node 22.18+ and no install step, run this from the repository root:

```sh
git clone https://github.com/alejandro-publius/cowboys-vs-wizards.git && cd cowboys-vs-wizards  # once; use a revision that contains examples/
node packages/frontier-kit/examples/lantern-race/demo.mjs   # exit 0 when every control behaves as expected
```

The demo records 300 paired rows per control: 75 tune seeds (1–75) and 75 holdout seeds (1001–1075), each played with both openers. It records every control twice, requires byte-identical output that matches a pinned SHA-256, and then runs the real `balance-gate.mjs` as a separate process. Add `--keep DIR` to keep the evidence files. Without it, the files go to a temporary folder under `.artifacts/` that the demo removes.

| Control | Candidate vs `biased` | Sun win share, baseline → candidate (tune · holdout) | Opening-seat win share (tune · holdout) | Gate |
| --- | --- | --- | --- | --- |
| Fix | `eclipse` | 55.3% → 51.3% · 58.0% → 50.0% | 54.7% → 54.7% · 53.3% → 52.0% | exit 0, PASS |
| Unchanged baseline | `biased` | 55.3% → 55.3% · 58.0% → 58.0% | unchanged | exit 2, NSB-1 fails |
| Fix plus a seat bias | `eclipse-rush` (the opener's first die counts as a 6) | 55.3% → 47.3% · 58.0% → 52.7% | 54.7% → 73.3% · 53.3% → 65.3% | exit 2, NSB-2 fails |
| Broken evidence | fix evidence with one holdout row removed | none | none | exit 1, INVALID |

These are the demo outputs at 150 games per arm per cohort. The tune baseline sits at 55.3%, just outside the band. The controls show what the gate accepts and rejects on these fixed samples.

To run the steps by hand:

```sh
ex=packages/frontier-kit/examples/lantern-race
mkdir -p .artifacts && node $ex/record-pairs.mjs eclipse > .artifacts/pairs.json        # CANDIDATE [BASELINE], baseline defaults to biased
node packages/frontier-kit/balance-gate.mjs $ex/plan.json .artifacts/pairs.json; echo "exit $?"
```

## Connect an existing simulator

The gate needs one function from your simulator: play one complete game for a seed and an opening side, under one version of your rules, and return `{winner, endTurn}`. Copy [record-pairs.mjs](https://github.com/alejandro-publius/cowboys-vs-wizards/blob/25dfcf2afef3c03a2046ad8e79cd6f1e6aa9abf2/packages/frontier-kit/examples/lantern-race/record-pairs.mjs) and replace `playLanternRace` with that function. Then:

1. **Make each game a pure function of (seed, opener, rules version).** Seed every random source from `seed`, for example with `mulberry32(seed)` from `seeded-rng.js`. Do not read the clock, global state or a shared generator. Run the baseline and the candidate on the same seed so they see the same draws where their rules agree. Then the changed-winner count shows what your change did.
2. **Put the two versions side by side.** Pass rules as data, such as Lantern Race's `VARIANTS`, or load two builds. The baseline is the version you ship now. The candidate is your change.
3. **Commit `plan.json` before tuning.** Pick lowercase side names and two seed ranges that do not overlap. Tune only by looking at the tune cohort. The holdout runs once to check that the result holds on seeds you did not tune against.
4. **Use the real game end.** `winner` is a side name, or `"draw"` or `null` for a real draw. `endTurn` is the positive whole turn the game ended on. Do not turn timeouts or crashes into wins. Let them fail, or report a draw only when your rules say the game is drawn.
5. **Emit rows through `onPair`.** `measurePairedCohort` calls your functions in the order the gate checks: each seed ascending, then each opener in plan order, baseline before candidate. Collect the rows into `{"tune": [...], "holdout": [...]}` and print the JSON.

If your simulator is not JavaScript, write the same JSON from any language. Use one row per (seed, opener) in the order above, shaped as described under [Run the balance gate in another game](#run-the-balance-gate-in-another-game).

## Read the report

The gate prints one JSON object on stdout for exit 0 and exit 2, and one `INVALID:` line on stderr for exit 1.

- `verdict` is `PASS` only when every check passes in both cohorts.
- `policy` gives the thresholds the gate read from the Night Shift contract: `band` for NSB-1 and `seatTolerancePp` for NSB-2. The current values are 45–55% and 1 point.
- `cohorts.tune` and `cohorts.holdout` each give `baseline` and `candidate` with raw `wins`, `draws`, `firstWins` (games the opener won) and their shares in percent. Draws stay in the denominator, so a draw-heavy game can fail NSB-1 even when the two sides are even.
- `checks["NSB-1"]` is true when both of the candidate's side shares fall within the band. Only the candidate is checked.
- `seatSkewGrowthPp` is the change in the opener's distance from 50% from baseline to candidate. A negative value means the candidate reduced the first-player advantage. `checks["NSB-2"]` is true when the growth is at most `seatTolerancePp`. The gate does not require the opener's share to be near 50%. The Lantern Race fix passes with the opener at 54.7% because the baseline was already there.
- `switchedWinners` counts paired games whose winner changed. A count near zero means the candidate barely changed outcomes, as with the unchanged-baseline control. A large count with shares that barely move means the change shuffles results without shifting the balance between sides.

When tune passes and holdout fails, inspect which check changed and how close the result was to the boundary. A PASS means the measured shares met NSB-1 and NSB-2 for those seeds and those two versions. Use human playtests to assess how clear and fun the game is.

## Run the balance gate in another game

Commit a seed plan before tuning. Have your simulator emit one JSON file for the chosen baseline and candidate on every run. The gate needs two inputs.

- **Plan** — `{"sides":["red","blue"],"tune":{"firstSeed":1,"deals":500},"holdout":{"firstSeed":501,"deals":500}}`. Choose distinct lowercase side names and disjoint seed ranges.
- **Evidence** — an object with `tune` and `holdout` arrays. For each seed in ascending order, record both openers in the plan's side order. One row looks like `{"seed":1,"first":"red","baseline":{"winner":"blue","endTurn":4},"candidate":{"winner":"red","endTurn":5}}`. Use a side name or an explicit draw (`"draw"` or `null`) and a positive whole ending turn. The kit's `onPair` callback emits this shape. Each input file can be up to 64 MiB. [Poker producer](https://github.com/alejandro-publius/cowboys-vs-wizards/blob/25dfcf2afef3c03a2046ad8e79cd6f1e6aa9abf2/experiments/boot-hill-poker/balance-evidence.mjs)

From the caller's working directory, run Node 22.18+ against a checkout containing the gate. No package install is required.

```sh
node /path/to/cowboys-vs-wizards/packages/frontier-kit/balance-gate.mjs ci/plan.json pairs.json
```

For GitHub Actions, run the same check after your simulation. This example assumes your simulator writes the paired evidence to stdout. Replace the producer path and pin the Action to the full SHA of a published revision containing it. The Action reads the two files and needs no secret or write permission. [Runnable Boot Hill workflow](https://github.com/alejandro-publius/cowboys-vs-wizards/blob/25dfcf2afef3c03a2046ad8e79cd6f1e6aa9abf2/.github/workflows/balance-gate-demo.yml)

```yaml
on: pull_request
permissions:
  contents: read
jobs:
  balance:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v6
        with:
          persist-credentials: false
      - uses: actions/setup-node@v6
        with:
          node-version: 22
      - run: node ci/record-pairs.mjs > "$RUNNER_TEMP/pairs.json"
      - uses: alejandro-publius/cowboys-vs-wizards/packages/frontier-kit@27583b16aab4ab38805fab93b720d383eb4fb7d8
        with:
          plan: ci/plan.json
          evidence: ${{ runner.temp }}/pairs.json
```

Exit **0** means both candidate side win shares are within 45–55% and opening-seat skew grew by at most 1 percentage point versus baseline, separately on tune and holdout. All games count in the denominator. Exit **2** reports a measured rejection. Both print JSON with counts and shares per arm, changed winners and each cohort's checks. Exit **1** reports invalid inputs on stderr, including missing, duplicated or out-of-order pairs. The Action reads the thresholds from its pinned [Night Shift contract](https://github.com/alejandro-publius/cowboys-vs-wizards/blob/25dfcf2afef3c03a2046ad8e79cd6f1e6aa9abf2/.kiro/specs/night-shift-balance-contract/requirements.md). The caller supplies the simulator and the evidence of which versions it ran.

### Import the Kiro Power

On November 27, Kiro CLI 3.5.0 installed the Power in a fresh profile. From a checkout containing the Power, run `kiro-cli powers install "$PWD/.kiro/powers/balance-gate"`.

In Kiro IDE, open **Powers → Add Custom Power → Import power from a folder**, select `.kiro/powers/balance-gate` in the checkout, then click **Install**. Once this directory is public, use **Import power from a repository URL** (called **Import power from GitHub** in earlier versions) and paste its GitHub directory URL. With a game workspace open, ask “Run the paired balance gate on ci/plan.json and pairs.json. Which cohort and rule explain the verdict?” The Power contains the input contract and CLI instructions. [Power directory](https://github.com/alejandro-publius/cowboys-vs-wizards/tree/25dfcf2afef3c03a2046ad8e79cd6f1e6aa9abf2/.kiro/powers/balance-gate) · [Kiro installation guide](https://kiro.dev/docs/powers/installation/)

### Reproduce the Poker controls

From the root of this checkout, replay both Cowboy discard policies against the Wizard's standard policy. The baseline Cowboy always stands pat. This exercises the same gate as the Action.

```sh
poker=experiments/boot-hill-poker
pairs=$(mktemp)
node "$poker/balance-evidence.mjs" standard > "$pairs"
node packages/frontier-kit/balance-gate.mjs "$poker/balance-plan.json" "$pairs"  # exit 0
node "$poker/balance-evidence.mjs" pat > "$pairs"
node packages/frontier-kit/balance-gate.mjs "$poker/balance-plan.json" "$pairs"  # exit 2
node --test tests/game/frontier-balance-gate.test.js  # includes invalid evidence at exit 1
```

Codex CLI measured these controls on November 27, 2026. Each cohort contains 1,000 games per arm. The unchanged stand-pat candidate failed NSB-1 in both cohorts.

| Seeds | Baseline Cowboy wins | Standard Cowboy wins | Opening seat win share, baseline → candidate | Changed winners |
| --- | ---: | ---: | ---: | ---: |
| Tune 1–500 | 295 | 500 | 49.5% → 48.8% | 291 |
| Holdout 501–1,000 | 308 | 500 | 47.1% → 48.6% | 274 |

GitHub ran the published Action by SHA and verified exits 0, 2 and 1. PR #245 records the successful Kiro CLI 3.5.0 installation after an earlier attempt returned `Operation not permitted`. Native Power activation during the November 29 replay was outside its scope. [Hosted Action](https://github.com/alejandro-publius/cowboys-vs-wizards/actions/runs/46261871175/job/141343159745) · [Installation report](https://github.com/alejandro-publius/cowboys-vs-wizards/pull/245) · [Two-game replay](https://github.com/alejandro-publius/cowboys-vs-wizards/blob/25dfcf2afef3c03a2046ad8e79cd6f1e6aa9abf2/docs/evidence/frontier-kit-two-games.md)

## What is shared

Two modules.

`paired-cohort.js` is the deterministic paired-duel cohort audit
(`measurePairedCohort`, `PairedCohortError`, `DRAW`, `MAX_DEALS`). It was
moved here unchanged from `src/review/paired-duel-kit.js`, which is now a
re-export so existing callers keep working. `index.js` exports this module
and nothing else.

| Game | Consumer | Import path |
| --- | --- | --- |
| Showdown | `scripts/field-trial-confirm.mjs`, `tests/game/field-trial-repair.test.js` | `src/review/paired-duel-kit.js` (re-export) |
| Boot Hill Poker | `scripts/verify-poker-kit.mjs` | `packages/frontier-kit/index.js` |

## Seeded deals in both games

Showdown and Boot Hill Poker call the same `mulberry32` implementation. The package exposes it from `packages/frontier-kit/seeded-rng.js`. The dependency-free source lives in `src/game/frontier-kit/seeded-rng.js` so archived `src/game` snapshots include every input needed to reproduce a Showdown deal.

| Consumer | Call site | Seed handling |
| --- | --- | --- |
| Showdown, including the illustrated and reference builds | `random(seed)` in `src/game/showdown/rules.js` | Coerce to uint32 using `seed >>> 0`. |
| Boot Hill Poker, in the browser and terminal | `createRng(seed)` in `experiments/boot-hill-poker/engine.js` | Use Poker’s existing numeric and decimal seed parsing, or FNV-1a for other text. |

Each call creates an independent stream of numbers in [0, 1). The package entry for the paired audit stays at `index.js`. Each game owns its rules, shuffling order, rendering and input.

## Browser packaging

The Showdown pages bundle the generator. Poker’s import map resolves the public package import to `./frontier-kit/seeded-rng.js` within its own URL. Staging copies the implementation into that location as a regular file. On a source checkout the same relative path is a symbolic link, so the existing single-folder HTTP server still works. For a checkout with symbolic links disabled, serve the output of `node scripts/stage-pages.mjs` from `dist/web`.

## Checks

- `node --test tests/game/frontier-kit-package.test.js` builds a clean tarball, installs it offline in an independent Git repository, runs Switchyard Draft and verifies a source-free repack.
- `node --test tests/game/frontier-kit-seeded-rng.test.js tests/game/dec4-frontier-kit.test.js` checks the real entry points, an independent BigInt oracle across 4,096 seeds, old deals, 120 Showdown duel outcomes, and 1,000 mirrored Poker outcomes. The recorded inputs predate the move to the shared generator.
- `node scripts/check-pages-tree.mjs --browser` checks the staged module graph, follows the saloon link, and compares Poker’s shuffled deck and dealt state against Node for numeric and text seeds. Stage with a commit identity before running it.
- To compare Showdown before and after a build change, record complete public duels with `scripts/referee/browser-transcripts.mjs --source public` on the original commit, then run `scripts/referee/browser.mjs --cohort --transcripts <file>` on the staged page.
