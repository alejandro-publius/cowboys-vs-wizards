# First catalog balance cohort

Status: open

Codex reviewed engine `07e2b791a08b29e72bd07a840b1759ecf4897d81` on 500 seeds played from both seats. Each of the nine arms finished 1,000 games. The table counts a win only if the card reached its owner’s hand. For a substituted card, the last column gives all-game outcomes that flipped to an owner win / away from an owner win versus the control on the same seed and seat.

## Verification follow-up

Ordinary verification accepted an altered but arithmetically possible owner-win count in the published card summary. Full replay caught the discrepancy. The receipt verifier now compares the summary with the recorded draw counts before replay. All nine cohort receipts passed the stricter check, and the regression test rejected an altered numerator. This checks consistency within a receipt. Full replay still independently checks the underlying game outcomes and draw counts.

A scorecard integration test found a second path that bypassed this check. A temporary copy of the Office receipt with a later timestamp and 354 wins from 708 draws displaced the verified 509 wins from 708 draws. The scorecard now applies the receipt verifier to each catalog study before accepting its games or card estimates. The regression exercises both receipts through the scorecard and checks that it retains the verified numerator.

### Distinct deal seeds

Full replay reproduced both seats for seed 0 and seed 4,294,967,296 with identical per-card counts, yet verification credited four games. The shuffle wraps seed numbers at 32 bits. The runner, receipt verifier and scorecard now reject a range that starts outside that domain or crosses its upper end. The final valid seed, 4,294,967,295, still works in both seats. Rechecking the two temporary receipts accepted only the two games at seed 0. The original nine study arms use seeds 70,000–70,499 and were unaffected.

### Draws at the hand cap

A replay of the 1,000 Sheriff’s Office games recorded 44 burns. In 31 game/card-type pairs, a card burned and no copy of that type reached the hand. Counting those burns as draws would inflate the corresponding denominators. Seed 70011 illustrates the difference across seats. Hex burned with Cowboys opening and reached the Wizard hand with Wizards opening. Only the latter game counts for Hex. In that same game, Scout drew Deadeye on the Cowboy turn and Cowboys won, contributing one win in one draw for Deadeye across the pair. The regression in `tests/game/dec4-balance-evidence.test.js` checks the engine events against the receipt counts.

## Contested location follow-up

On the same 500 seeds from both seats, replacing one Sheriff with Sheriff’s Office gained 73 net Cowboy wins per 1,000 games against the default Wizard deck (226 gains, 153 losses). Against a Wizard deck with one Boneyard replacing one Skeleton, the same change gained 76 net wins (242 gains, 166 losses). The observed difference between the two deck effects was three games in this cohort.

Office’s owner won 416 of 689 games when Office was drawn against the Boneyard deck (60.38%), down from 509 of 708 (71.89%). Drawing Office selects a different subset of games in each matchup. The paired all-game comparison above gives little indication that adding Boneyard removed the benefit of the Office substitution. These exploratory games reuse the original study seeds. The reserved confirmation seeds remain available.

Reproduce from the PR checkout with `node docs/evidence/contested-locations/measure.mjs`. The script checks the engine against the original cohort commit. [Recorded comparison](../../../docs/evidence/contested-locations/result.json)

## B1. Faction imbalance spans both default decks

- **Status:** open. Fifteen cards still fall outside the target band in the exploratory Billy trial. The shipped engine still has 27 outside.

The control Cowboys won 613 of 1,000 games. All ten control Cowboy cards exceeded 55% when drawn and all eleven control Wizard cards fell below 45%. Adjusting individual outliers before testing the known Billy proposal could obscure a shared faction imbalance.

Bone Armor and Captured Wraith were the only two cards inside the target band. Boneyard exceeded the upper boundary by 0.46 percentage points. The two seats share a seed, so a holdout analysis should preserve those pairs when estimating uncertainty.

### Billy attack trial

Reducing Billy’s attack from 2 to 1 moved Cowboys from 613 to 539 wins in the 1,000 control games. On the same seeds and starting seats, Cowboys gained 37 wins and lost 111. With attack 1, Cowboys won 308 of 500 games when opening and 231 of 500 when Wizards opened.

Repeating every deck arm with this one change brought 14 of 29 observed drawn-win rates inside 45–55%, up from two. Billy moved from 561/915 to 487/915. Sheriff’s Office remained high at 496/720 (68.89%), and Boneyard rose from 371/669 to 431/687 (62.74%). The faction change helps explain the catalog-wide pattern, but the two location substitutions still favor their owners in this cohort.

The 9,000 candidate games reuse the exploratory seeds. The script changes the stat only in its own process. These results do not count toward the shipped-engine scorecard. The confirmation seeds remain unused. Reproduce with `node docs/evidence/catalog-billy/measure.mjs` from the PR checkout. [All arm counts, outcome hashes and card denominators](../../../docs/evidence/catalog-billy/result.json)

### What the eight substitutions changed

Captured Wraith and Bone Armor both fell within the drawn-win target, but substituting them for a basic troop moved match results in opposite directions. Replacing one Sheriff with Captured Wraith cost Cowboys 57 wins across 1,000 games. Replacing one Skeleton with Bone Armor gained Wizards 87 wins. The largest observed gain was Boneyard’s 135 additional Wizard wins.

| Card substituted | Change in owner wins (percentage points) | Approximate 95% interval (percentage points) |
| --- | ---: | ---: |
| cowboy-captured-dragon | +0.4 | -4.14 to +4.94 |
| cowboy-captured-wraith | -5.7 | -10.04 to -1.36 |
| cowboy-gatling-crew | +2.9 | -1.44 to +7.24 |
| cowboy-sheriffs-office | +7.3 | +3.07 to +11.53 |
| cowboy-six-shooter | +4.1 | -0.23 to +8.43 |
| wizard-bone-armor | +8.7 | +4.69 to +12.71 |
| wizard-boneyard | +13.5 | +9.51 to +17.49 |
| wizard-lantern-wraith | +3.9 | -0.09 to +7.89 |

For each of 500 seeds, the comparison pairs a substitution with the control for the same starting seat and averages the two seat differences. The interval uses the sample standard deviation of those 500 averages divided by the square root of 500, with a normal multiplier of 1.96. These are pointwise exploratory intervals under a representative-seed assumption. They describe the one-copy substitutions in these matchups, with no adjustment for examining eight cards. The calculation reads the existing outcomes and uses no confirmation seeds. [Reproduce the comparison](../../../docs/evidence/catalog-deck-effects/measure.mjs)

## B2. The opposing deck had no competing location

- **Status:** answered. The contested location follow-up above measures the requested matchup.

Sheriff’s Office had the highest observed rate at 71.89% across 708 games where it reached the hand. The opposing default deck has no location card. Measure it against an opposing location as well before attributing that whole difference to the card.

| Card | Owner wins when drawn | Games drawn | Observed rate | Paired gains / losses |
| --- | ---: | ---: | ---: | ---: |
| cowboy-bear-trap | 481 | 701 | 68.62% | control |
| cowboy-billy | 561 | 915 | 61.31% | control |
| cowboy-captured-dragon | 440 | 708 | 62.15% | 213 / 209 |
| cowboy-captured-wraith | 379 | 708 | 53.53% | 172 / 229 |
| cowboy-covered-wagon | 580 | 891 | 65.10% | control |
| cowboy-deadeye | 471 | 705 | 66.81% | control |
| cowboy-dynamiter | 392 | 688 | 56.98% | control |
| cowboy-gatling-crew | 465 | 708 | 65.68% | 207 / 178 |
| cowboy-lasso | 451 | 690 | 65.36% | control |
| cowboy-mounted-billy | 425 | 688 | 61.77% | control |
| cowboy-outrider | 580 | 929 | 62.43% | control |
| cowboy-ranger | 419 | 665 | 63.01% | control |
| cowboy-sheriff | 611 | 993 | 61.53% | control |
| cowboy-sheriffs-office | 509 | 708 | 71.89% | 226 / 153 |
| cowboy-six-shooter | 477 | 708 | 67.37% | 216 / 175 |
| wizard-bone-armor | 323 | 669 | 48.28% | 235 / 148 |
| wizard-bone-wall | 345 | 902 | 38.25% | control |
| wizard-boneyard | 371 | 669 | 55.46% | 272 / 137 |
| wizard-dragon | 279 | 696 | 40.09% | control |
| wizard-headless-horseman | 263 | 729 | 36.08% | control |
| wizard-hellfire | 284 | 699 | 40.63% | control |
| wizard-hex | 260 | 647 | 40.19% | control |
| wizard-imp | 306 | 756 | 40.48% | control |
| wizard-jack-o-lantern | 255 | 710 | 35.92% | control |
| wizard-lantern-wraith | 275 | 669 | 41.11% | 208 / 169 |
| wizard-raven-familiar | 250 | 697 | 35.87% | control |
| wizard-singularity | 280 | 692 | 40.46% | control |
| wizard-skeleton | 383 | 993 | 38.57% | control |
| wizard-wizard | 357 | 915 | 39.02% | control |

[Measurement protocol](requirements.md) · [Nine game receipts](../../../reports/balance/) · [Billy proposal and held-out results](../../../docs/evidence/billy-seat-audit/README.md)
