# What the beginner Wizard can see

On seed 6, swap the top two cards in the Cowboy’s draw pile before the Wizard opens. The Wizard sees exactly the same table. The November version nevertheless changed its summon from Jack-o’-Lantern to Skeleton. The current Wizard makes the same choice on both deals. The test also follows every choice until a draw or trap reveals something new.

Boot Hill is the first attack lesson. Its beginner attacks before playing another card on alternating turns when an attack is available. Other beginner encounters use the previously tested seat-view policy. The ten published Outrider lessons replay the policy that produced their recorded choices. Both branches of all ten still match, and the original digest for 120 historical duels still matches. [Original investigation](../antigravity-issue-223-hidden-info.md) · [Recorded Outrider cases](../outrider-gate/)

Kiro’s archived Boot Hill Power receipt also replays its original moves. New MCP games write a version 2 proof that repeats the new opponent. The inspector still marks the original unfingerprinted receipt as unbound. [Proof creation and replay](../../../.kiro/powers/orb-duel-review/showdown.mjs)

## Difficulty on the same deals

Each cell counts Cowboy wins. The Cowboy picks the first legal attack, then the first available card action, then ends the turn. That is the player in the existing Boot Hill acceptance test. The comparison uses the same decks, opening seat and Cowboy policy for all three Wizard versions. The independent comparison uses seeds 845100 through 845499 on each map.

| Wizard policy | Original Boot Hill test, 40 deals | Boot Hill, 400 deals | Raven Roost, 400 deals | The Bone Fence, 400 deals |
| --- | ---: | ---: | ---: | ---: |
| November snapshot | 36 | 347 | 373 | 21 |
| November public-view experiment | 26 | 269 | 375 | 13 |
| Current game | 36 | 366 | 375 | 13 |

The Cowboy also has two fixed Boot Hill practice deals. On seed 0 this exact sequence of clicks used to win on turn 26 and now loses on turn 20. On seed 60 it still wins, now on turn 24 instead of turn 26. Players can try different moves on both deals. [Practice seed 0](https://alejandro-publius.github.io/cowboys-vs-wizards/?practice=0) · [Practice seed 60](https://alejandro-publius.github.io/cowboys-vs-wizards/?practice=60)

From the repository root, run the comparison, the hidden-card and historical regression tests, and the recorded replay check.

```sh
node docs/evidence/beginner-wizard-privacy/compare.mjs
node --test tests/game/beginner-hidden-info.property.test.js tests/game/frontier-kit-seeded-rng.test.js tests/match/showdown-session.test.js
node scripts/outrider-gate.mjs --check
```

The property test permutes the opponent’s hidden hand and draw pile, their face-down traps, and the acting seat’s unseen draw pile across 200 generated cases. It checks both the normal beginner and Boot Hill’s opening behavior. The historical version remains a positive control so the test can still find and shrink the original defect. [Property test](../../../tests/game/beginner-hidden-info.property.test.js) · [Reproduction script](compare.mjs)
