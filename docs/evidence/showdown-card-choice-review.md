# Does Sheriff’s Office crowd out a Sheriff?

**Keep Sheriff’s Office under review.** Replacing one Sheriff with the location raised Cowboy wins from 613 to 686 on the same 1,000 stock matchups. That makes the slot worth testing in other lists. Sheriff is a troop and the Office is a location, so the experiment answers what happened to this deck slot. It leaves open which Cowboy strategies still prefer the troop. [Matched substitution](catalog-deck-effects/measure.mjs)

| Measure in starting Cowboy lists | One Sheriff in the slot | One Sheriff’s Office in the slot |
| --- | ---: | ---: |
| Cowboy wins across all games | 613/1,000 (61.30%) | 686/1,000 (68.60%) |
| Winning Cowboy lists containing the Office | 0/613 (0%) | 686/686 (100%) |
| All Cowboy lists containing the Office | 0/1,000 (0%) | 1,000/1,000 (100%) |
| Cowboy wins when the Office reached hand | 0 observations | 509/708 (71.89%) |
| Picks when offered and player-chosen field share | Unmeasured | Unmeasured |

Level-2 bots played seeds 70,000–70,499 from each opening seat at engine `07e2b791`. The study assigned both deck lists. Every candidate winner had the Office because every candidate had the Office. The 71.89% drawn-win figure crosses the local card watch. The one-slot comparison gained 226 wins and lost 153 on the same deals, for a net **+7.30 percentage points**. Its approximate 95% paired interval spans +3.07 to +11.53 points across these seeds. [Stock receipt](../../reports/balance/catalog-drawn-control.json) · [Office receipt](../../reports/balance/catalog-drawn-cowboy-sheriffs-office.json) · [Catalog review and interval method](../../.kiro/specs/showdown-card-balance-study/cohort-review.md)

Giving Wizards a competing Boneyard brought the Office's drawn-win figure down to 416/689 (60.38%). The Office swap still gained 76 Cowboy wins per 1,000 against that list. The next design question is which opposing strategy rewards keeping the Sheriff. Choose that matchup before running fresh deals. This study used exploratory seeds. [Contested-location counts](contested-locations/result.json)

## Reproduce the comparison

```sh
node docs/evidence/catalog-deck-effects/measure.mjs
node --test tests/game/frontier-balance-gate.test.js tests/game/showdown-balancer-loop.test.js
```

Codex checked the archived counts and implemented the study fields. The CLI regressions exercise a genuine zero, an absent measure, the 55% card boundary, both sides of the joint deck watch and conflicting counts. Kiro CLI 3.8.0 validated all three agent profiles. A signed-in native review attempt ended with a dispatch failure before the model returned an answer. [Steering](../../.kiro/steering/card-balance-review.md) · [Study input](../../packages/frontier-kit/API.md#card-choices-and-deck-watch)
