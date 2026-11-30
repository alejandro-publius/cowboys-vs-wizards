# One shuffle, two games

Showdown deals troops and spells. Boot Hill Poker deals five-card hands. Both call the same Frontier Kit random-number generator, then apply their own shuffle order, opening rules and win conditions. Both games’ verification tools also use the same function to compare two versions on identical deals. These are the two shared components we can demonstrate for the Skeleton Crew category.

Codex reproduced the checks on November 29, 2026, using Node 24.22.3 and game revision [07e2b79](https://github.com/alejandro-publius/cowboys-vs-wizards/commit/07e2b791a08b29e72bd07a840b1759ecf4897d81).

| Question | Check and observation |
| --- | --- |
| Do the games consume the same random stream? | The first 16 values across 4,096 numeric seeds matched both games and an independent BigInt implementation. Showdown coerces a seed to an unsigned 32-bit number. Poker also accepts names and hashes them before calling the generator. |
| Does it reach real game behavior? | The archived fingerprints matched for 120 completed Showdown duels and 1,000 Poker outcomes. Each game's deals also matched reconstructions from the shared stream. |
| Can the games use the same review procedure? | Showdown’s verifier imports the paired-cohort function through its compatibility module. Poker’s verifier imports the same binding from the package. The tests check both imports and exercise the two consumers. |

All 39 focused tests passed with zero skips. The archived Showdown cohort also matched the recorded SHA-256 of every paired outcome.

### A player decision the Kiro Power can review

In Poker, should the Cowboy keep all five cards or discard according to the standard policy? The Wizard used the standard policy in both arms. Each cohort used 500 seeds with both opening seats, for 1,000 games per arm. The [Power](../../.kiro/powers/balance-gate/POWER.md) describes the Night Shift bounds and how to report a verdict. Codex ran its underlying CLI on both cohorts.

| Cowboy policy | Cowboy wins on seeds 1–500 | Cowboy wins on seeds 501–1,000 | Gate |
| --- | ---: | ---: | --- |
| Always keep all five | 295/1,000 | 308/1,000 | Rejected, exit 2 |
| Standard discard policy | 500/1,000 | 500/1,000 | Passed, exit 0 |

Removing the last holdout pair produced exit 1 and identified the incomplete holdout. GitHub independently ran the published Action by its pinned SHA and checked all three exit codes. PR #245 records the earlier native Kiro CLI 3.5.0 Power installation. The November 29 replay used Node. [Hosted job](https://github.com/alejandro-publius/cowboys-vs-wizards/actions/runs/46261871175/job/141343159745) · [Power installation report](https://github.com/alejandro-publius/cowboys-vs-wizards/pull/245)

### Reproduce

From the verified revision, run the focused suites below. The archived Showdown comparison also needs the Git objects for `eedab9385931e093e156fdb7885c470eb2ec64eb`. In a partial clone, running the archive command first retrieves the required objects. Setting `GITHUB_ACTIONS=true` makes missing inputs fail the test.

```sh
git fetch --no-tags origin eedab9385931e093e156fdb7885c470eb2ec64eb
git archive eedab9385931e093e156fdb7885c470eb2ec64eb -- src/game .kiro/specs/duel-card-pipeline/cards scripts/sync-card-specs.mjs prototypes/showdown/rules.js > /dev/null
GITHUB_ACTIONS=true node --test tests/game/frontier-kit-seeded-rng.test.js tests/game/dec4-frontier-kit.test.js tests/game/frontier-balance-gate.test.js experiments/boot-hill-poker/engine.test.mjs
```

The [package instructions](../../packages/frontier-kit/README.md#reproduce-the-poker-controls) reproduce the Poker verdicts. The evidence supports reuse of seeded deals and paired review across two games. A third-party game built from a template would be a separate claim.
