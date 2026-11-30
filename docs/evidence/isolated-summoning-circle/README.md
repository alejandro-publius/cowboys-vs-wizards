# Card Summoning Circle · Bone Wall

Bone Wall has Guard, so opposing troops must get through it before attacking the base. We tested what happens when it can absorb one extra orb of damage. The retail card has four health. This experiment gives it five.

| Same 200 deals | Four health | Five health |
| --- | ---: | ---: |
| Wizard wins | 75 | 88 |
| Cowboy wins | 125 | 112 |
| Draws | 0 | 0 |
| Games that played Bone Wall | 163 | 169 |
| Bone Wall plays | 229 | 254 |

Seeds 0–99 ran once from each opening seat with the standard even-match decks and level-2 bots. Fifteen deals flipped to the Wizards and two to the Cowboys. Seed 2 with the Wizard opening is one of the fifteen. These results describe this matchup. Human playtesting and balance approval remain separate.

Kiro CLI 3.7.1 V3 launched the original four-step saved workflow with Claude Opus 5.5 on game revision `07e2b791a08b29e72bd07a840b1759ecf4897d81`. The author changed the card in a dedicated checkout. The canonical card test expected four health, and the completion hook refused the handoff without a passing release stamp. The author step ended in error. The original run did not reach the three downstream steps.

The independently reproduced trial registered the two catalogs in a disposable snapshot and recorded every deal. Node on macOS and Linux produced the same two record hashes. [Native refusal and matched results](receipt.json).


## Completed native run

Kiro CLI 3.7.1 completed the saved workflow on `c34b1815f769a3d675b56867335d2b2637c46639` after the release checks passed. Run `wf_acdce0513862f208` used four separate Claude Opus 5.5 step sessions. The reviewer accepted the five-health request for measurement. The registration step confirmed four and five health in the two catalogs. The sampling step measured 200 matched deals per version, and both outcome hashes matched the independent replay. Bone Wall appeared in 163 games at four health and 169 at five. The CLI exited 0. The shipped spec and generated catalog matched HEAD after the run. [Step handoffs and replay evidence](receipt.json)

## Replay on this branch

Run from a dedicated checkout with Git, Node and tar available.

```sh
mkdir -p .artifacts/circle
printf '%s\n' '{"card":"wizard-bone-wall","proposal":"health = 5"}' > .artifacts/circle/request.json
node scripts/card-summoning-trial.mjs check
node scripts/card-summoning-trial.mjs sample
```

The runner archives committed HEAD, then uses the same engine and decks twice. The record hashes identify the deals. Later changes to the game can produce different results. Each invocation removes its temporary catalog when it finishes. The trial supports one field per proposal and reads both inputs as data.

For the native handoff, start from a dedicated checkout with dependencies installed. Run `node scripts/contest-release-gate.mjs release` and require a passing, current stamp. In Kiro CLI V3 start the saved `card-summoning-circle` recipe with the same card and proposal. The four terminal handoffs are recorded under `revisedNative` in the receipt.
