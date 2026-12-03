# Does one less orb bring Switchman into range?

**Keep Frostcrown Divide in playtest.** Kiro proposed reducing Switchman's health from two orbs to one. That change removed 37 Cowboy wins from the full arc on fresh deals, but Cowboys still won 478 of 800 games (59.75%). The release band is 45–55%.

The December 2 hosted release check reproduced the earlier result on the original card. Cowboys won 521 of 800 tuning games and 538 of 800 held-out games with all three Frostcrown cards. The stock decks won 446 of those same 800 held-out games. The original stock simulation also matched the baseline outcome for every deal. The two historical cohorts had both been seen before this investigation. [Hosted release check](https://github.com/alejandro-publius/cowboys-vs-wizards/actions/runs/47016198224)

## Fresh training deals

Kiro's prediction was that matching Dynamiter's one-orb health might bring Switchman's individual effect within five percentage points for either opening faction. We selected seeds 731491–731890 before running the variant and used both starting factions on every deal. Each row uses the same 800 games and Level-2 pilots at engine revision `92dfe77`. The last two columns are the change in Cowboy win rate against stock, in percentage points, on the 400 games in each starting seat.

| Deck | Cowboy wins | First-player wins | Cowboys open | Wizards open |
| --- | ---: | ---: | ---: | ---: |
| Stock Even Fight | 399 | 413 | 0.00 | 0.00 |
| Two-orb Switchman only | 506 | 360 | +6.75 | +20.00 |
| Original full arc | 515 | 381 | +10.50 | +18.50 |
| One-orb Switchman only | 460 | 378 | +3.25 | +12.00 |
| Full arc with one-orb Switchman | 478 | 382 | +6.00 | +13.75 |

The original Switchman exceeded the one-card allowance in both seats. The one-orb version still exceeded it when Wizards opened. That rules out health alone as the fix on these deals. No games ended in a draw. A future candidate needs an unused confirmation cohort. The draft also requires final terrain and registration and art for its three cards.

## Reproduce

From this branch, run the script with Node 22.18 or newer. It uses the arc's existing deck builder, deterministic pilots and balance contract. It changes Switchman's health inside the diagnostic process and restores it when the run ends. The output includes the first deal that changes in each comparison.

```sh
node docs/evidence/frostcrown-switchman/measure.mjs
```

## Switching the deck slot and restoring Conductor’s fourth orb

Switchman and Outrider both cost three stars. Replacing an Outrider keeps Dynamiter in the deck and trades one of the Cowboys’ existing ways to bypass defenders. The proposed Switchman also has one orb. Whiteout Conductor gains the fourth health orb its replaced Wizard already had. Its original attack and summon cost stay in place.

The original full arc won 252 of 400 games for Cowboys on training seeds 831250–831449. Changing only Switchman’s slot brought that to 235. Combining the new slot with one health orb brought it to 223. Restoring Conductor’s fourth orb as well brought it to 215 of 400 (53.75%).

The same candidate then played 400 previously unused deals, seeds 921800–922199, in both opening orders. The same level-two bots played each arm. Each of the three single-card changes stayed within five percentage points of the stock Cowboy win rate in either starting seat. In the full arc the Cowboys won **453 of 800 games (56.625%)**. That is 13 wins above the release band. The first player won 403 games, compared with 433 for stock. The draft keeps its original cards and the confirmation set is now published.

| Confirmation deck | Cowboy wins / 800 | First player wins / 800 | Change when Cowboys open | Change when Wizards open |
| --- | ---: | ---: | ---: | ---: |
| Stock | 423 | 433 | 0.00 pp | 0.00 pp |
| One-orb Switchman in the Outrider slot | 433 | 419 | −0.50 pp | +3.00 pp |
| Four-orb Conductor only | 435 | 417 | −0.50 pp | +3.50 pp |
| Boiler Plate only | 430 | 432 | +0.75 pp | +1.00 pp |
| All three changes | 453 | 403 | 0.00 pp | +7.50 pp |

Run the two comparisons from the repository root. The script restores all card values after each process.

```sh
node docs/evidence/frostcrown-switchman/deck-slot.mjs
node docs/evidence/frostcrown-switchman/deck-slot.mjs --confirm
```
