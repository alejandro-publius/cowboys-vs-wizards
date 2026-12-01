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

## Run as a separate repository

Copy this directory, including its hidden workflow, to the new repository root. On push, pull request or manual dispatch, the workflow packs Frontier Kit from its public source into `vendor/` and runs the same offline install and tests. It uses the producer's `main` by default. Set the repository variable `FRONTIER_KIT_REF` to the full commit that supplies the package to pin subsequent runs. The game itself imports only its installed dependency. [Consumer workflow](.github/workflows/check.yml)

## Try a rule from your game

Keep the original rule and one proposed change. Run both on the same seeds with both starting seats, then pass the paired outcomes to the CLI. To share a field test, include the game, the rule, the number of held-out games, the verdict and what you decided. A short quote is optional. [Paired-outcome format](https://github.com/alejandro-publius/cowboys-vs-wizards/blob/main/packages/frontier-kit/API.md) · [Share a field test](https://github.com/alejandro-publius/cowboys-vs-wizards/issues/new?title=Frontier%20Kit%20field%20test&body=Game%20or%20repository%3A%0ARule%20tested%3A%0AHeld-out%20games%3A%0AGate%20output%20or%20link%3A%0ADecision%3A%0AOptional%20words%20you%20give%20permission%20to%20quote%3A)
