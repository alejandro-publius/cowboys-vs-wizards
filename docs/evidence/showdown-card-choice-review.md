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

## What Kiro asked us to check

Kiro CLI reviewed the recorded matchups and the project's balance guidance using Opus 5.5 at maximum effort. It recommended keeping the Office under review and looking at the games where the Sheriff won the slot. The archived outcomes let us check the first part of that recommendation immediately. Each starting faction has 500 games.

| Opening faction | Cowboy wins with Sheriff | Cowboy wins with Office | Wins gained by the Office | Wins lost by the Office |
| --- | ---: | ---: | ---: | ---: |
| Cowboys | 348 | 373 | 108 | 83 |
| Wizards | 265 | 313 | 118 | 70 |

The Office gained 25 wins with Cowboys opening and 48 with Wizards opening. On seed 70003 with Cowboys first, replacing the Sheriff flipped a Cowboy win to a Wizard win. Both arms used the same pilot and seed. The recorded winners alone cannot explain the turn that caused the flip. [Sheriff outcomes](../../reports/balance/catalog-drawn-control.json) · [Office outcomes](../../reports/balance/catalog-drawn-cowboy-sheriffs-office.json)

Kiro proposed testing whether quicker Wizard decks reward the troop. Select the opposing list before running fresh deals, then repeat the swap against it and stock Wizards on a fixed build. The separate four-orb Sheriff experiment remains on hold. Player picks and field share still need human play. [Sheriff health study](showdown-sheriff-update.md)

## Reproduce the comparison

```sh
node docs/evidence/catalog-deck-effects/measure.mjs
node --test tests/game/frontier-balance-gate.test.js tests/game/showdown-balancer-loop.test.js
```

Codex checked the archived counts and implemented the study fields. The CLI regressions exercise a genuine zero, an absent measure, the 55% card boundary, both sides of the joint deck watch and conflicting counts. Kiro CLI 3.8.0 validated all three agent profiles. The first native dispatch failed. A later signed-in session completed the design review above with the recorded study and steering as input. [Steering](../../.kiro/steering/card-balance-review.md) · [Study input](../../packages/frontier-kit/API.md#card-choices-and-deck-watch)
