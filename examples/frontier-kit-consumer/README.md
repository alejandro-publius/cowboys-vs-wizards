# Switchyard Draft

Copper and Slate unload a shuffled train of six freight carts worth 1 through 6. Each turn, the active crew takes one of the two exposed carts. A crew with priority takes the more valuable end. The other crew must take the cheaper end. After six turns, the crew with more freight wins. The total value is 21, so a tie is impossible.

The baseline gives priority to the opening crew. The first candidate gives both crews priority. The negative control reserves priority for Copper. Both candidates play the same seeded trains from both seats, over 100 tune seeds and 100 holdout seeds. Each cohort contributes 200 games per arm.

## Run with a Frontier Kit tarball

From this game's directory, place the archive in `vendor/` and install it with Node 22.18+ and npm.

```sh
mkdir -p vendor
cp /path/to/frontier-kit-0.1.0.tgz vendor/
npm install --offline --ignore-scripts --no-audit --no-fund --no-package-lock
npm test
```

The test simulates each candidate twice and checks for byte-identical paired evidence. It runs the installed CLI and requires PASS (exit 0) for shared priority, REJECT (exit 2, NSB-1) for Copper's priority, and INVALID (exit 1) after removing a holdout row. To inspect a full report, record either candidate and run the gate directly.

```sh
node record.mjs both > pairs.json
npm run --silent balance -- plan.json pairs.json
```

With a Frontier Kit build that includes developer reviews, use the same recorded pairs to get a plain-English ruling and a seed to inspect.

```sh
npm run --silent balance -- --review study.json
```

To adapt the study to your game, replace the two deck names and map, keep both opening seats for each seed, and name the candidate rule you actually recorded. The workflow uses the recorded shared-priority pairs for its job summary. In your repository, set `FRONTIER_KIT_REF` to a producer revision that includes developer reviews. [Study format and optional matchup, field and card measurements](https://github.com/alejandro-publius/cowboys-vs-wizards/blob/codex/card-rd-report/packages/frontier-kit/API.md#review-a-card-or-battlefield-update)

## Run as a separate repository

Copy this directory, including its hidden workflow, to the new repository root. On push, pull request or manual dispatch, the workflow packs Frontier Kit from its public source into `vendor/` and runs the same offline install and tests. It uses the producer's `main` by default. Set the repository variable `FRONTIER_KIT_REF` to the full commit that supplies the package to pin subsequent runs. The game itself imports only its installed dependency. [Consumer workflow](.github/workflows/check.yml)
