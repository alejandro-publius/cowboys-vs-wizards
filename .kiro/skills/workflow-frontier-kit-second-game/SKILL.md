---
name: workflow-frontier-kit-second-game
description: Verify Boot Hill Poker, the second Frontier Kit game, through the shared paired-duel kit, and check its staged /poker/ route and the no-cross-import boundary for the second-game scorecard line. Use when someone changes experiments/boot-hill-poker, asks whether Poker still plays through the shared kit, wants the poker kit check or the Poker balance-gate controls reproduced, or needs evidence for the second-game line. Not for Showdown balance or for packaging the kit tarball (see workflow-frontier-kit-package).
license: MIT
compatibility: Node 22.18 or later. The Pages check needs npm ci; the browser pass needs Google Chrome. The live part of the second-game line needs network access.
metadata:
  game: cowboys-vs-wizards
  area: frontier-kit
  version: "1"
---

# Boot Hill Poker on the shared kit

Sources: [Poker README](../../../experiments/boot-hill-poker/README.md),
[two-game audit](../../../docs/evidence/frontier-kit-two-games.md), and the second-game line in
`.kiro/steering/goal.md`.

## Engine and kit

- `node --test experiments/boot-hill-poker/engine.test.mjs`. Name the file: `node --test
  experiments/boot-hill-poker/` on Node 26 tries to load the folder as a module and fails before any test.
- `node scripts/verify-poker-kit.mjs [--first-seed 1] [--deals 500]` plays `playPokerDuel` as both arms
  through `packages/frontier-kit`, replays it and checks completeness, replay, classification,
  fail-closed fixtures and the NSB-1 and NSB-2 evaluation. The evaluation is descriptive, because Poker
  is not Showdown. Exit 0 pass; 1 a check failed; 2 usage error.

## Balance-gate controls

From the kit README's "Reproduce the Poker controls":

```sh
poker=experiments/boot-hill-poker
pairs=$(mktemp)
node "$poker/balance-evidence.mjs" standard > "$pairs"
node packages/frontier-kit/balance-gate.mjs "$poker/balance-plan.json" "$pairs"   # exit 0
node "$poker/balance-evidence.mjs" pat > "$pairs"
node packages/frontier-kit/balance-gate.mjs "$poker/balance-plan.json" "$pairs"   # exit 2
rm "$pairs"
```

## Staged route and boundary

- `node scripts/stage-pages.mjs --commit <sha>` and `node scripts/check-pages-tree.mjs --commit <sha>`
  check that `/poker/` holds exactly its six browser files with no root-absolute links. `--browser`
  also compares Poker's shuffled deck and deal with Node.
- Boundary check on code files only (the kit README names Poker paths in prose). Both commands must
  print nothing and exit 1:

  ```sh
  git grep -n "experiments/boot-hill-poker" -- 'src/*.js' 'src/*.mjs' 'packages/frontier-kit/*.js' 'packages/frontier-kit/*.mjs'
  git grep -n -E "src/game/showdown|prototypes/showdown" -- 'experiments/boot-hill-poker/*.js' 'experiments/boot-hill-poker/*.mjs' 'packages/frontier-kit/*.js' 'packages/frontier-kit/*.mjs'
  ```

## The second-game line

goal.md scores it from the deployed `build.json` commit and `scripts/verify-poker-kit.mjs`, through the
shared kit (`src/review/paired-duel-kit.js` re-exports `packages/frontier-kit/paired-cohort.js`). The
scorecard's `frontier-kit` row measures a related but different condition, so report both separately.
Local passes say nothing about the deployed commit until the live `build.json` is checked (see
workflow-pages-release-prep).
