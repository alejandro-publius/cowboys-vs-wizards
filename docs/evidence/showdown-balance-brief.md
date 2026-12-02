# Showdown balance bulletin

**Put Billy’s attack change in front of the designer. Hold the Sheriff and Skeleton edits. Keep the Coast trap question open.** The change to Billy improved faction balance on the recorded decks. An opening advantage survived the change. The Coast study exposed a different problem that the faction average concealed.

## Three card decisions

Kiro CLI proposed one change at a time. Both sides used the same level-2 bots and stock Even Fight decks. For each version, the reviewer had 400 tuning games and 400 holdout games. Cowboy wins started at 60.75% on tuning and 59.00% on holdout. Each faction needed to finish within 45–55% in both groups. [Native proposals and reviewer results](kiro-contest-run.md#balance-run)

| Proposed edit | Cowboy wins on tuning | Cowboy wins on holdout | Developer decision |
| --- | ---: | ---: | --- |
| Sheriff health from 3 to 2 | 56.50% | 52.00% | Hold. Tuning missed the faction target. |
| Skeleton health from 3 to 4 | 57.00% | 53.25% | Hold. Tuning missed the same target. |
| Billy attack from 2 to 1 | 50.25% | 51.00% | Review the replay and decide. The campaign still uses two attack. |

A separate frozen Billy comparison used 25,000 fresh seeds with both openers and both versions, for 100,000 games total. Cowboy wins fell from **59.792% to 51.920%**. The opening player still won **58.136%**, down from **59.412%**. On move 23 the lower attack lets Bone Wall survive with one orb. That gives the designer both a reason to consider the edit and a reason to keep watching the opener. [Frozen audit](billy-seat-audit/README.md) · [Replay the shot](https://alejandro-publius.github.io/cowboys-vs-wizards/replay/#move=23)

## An expansion can look even and still have a bad matchup

In an earlier Veiled Coast draft, Coast Cowboys won **404 of 800** games against Coast Wizards. Against stock Wizards, a separate held-out study found the following result when one trap changed in the same deck slot. Both versions played the same 512 deals with both openers.

| Coast Cowboys against stock Wizards | Foghorn | Bear Trap |
| --- | ---: | ---: |
| Cowboy wins | 391 / 1,024 (38.2%) | 559 / 1,024 (54.6%) |
| Cancellations when the first Wizard attack into the armed trap targeted a troop | 0 / 639 | 244 / 639 |

Foghorn protects the Base. The Wizards often attacked a troop first. The designer can keep Foghorn as specialized Base protection or give that deck a way to defend a troop. The result describes one opposing strategy and the practice bot. The arc contained multiple card changes, so a separate comparison with unchanged decks would be needed to attribute a shift to the land. [Draft study](https://github.com/alejandro-publius/cowboys-vs-wizards/blob/b9dc59791e10d2302fe90e18a354a78e3ad08634/docs/design/arc-cardplay.md#why-the-coast-lost-to-stock-wizards) · [Matched trap experiment](https://github.com/alejandro-publius/cowboys-vs-wizards/blob/b9dc59791e10d2302fe90e18a354a78e3ad08634/experiments/coast-trap.mjs)

## What the developer gets from Kiro

The [generated Sheriff report](showdown-sheriff-update.md) reviews a separate proposal to **increase** Sheriff health from three to four. It reads four archived game files and checks each against its recorded digest. On holdout, Cowboy wins rose **61.05% → 65.30%**. The opening-seat check passed, median duration stayed at **13 turns**, and **153 of 2,000** paired outcomes flipped. The first changed deal was **seed 1015, Wizards opening**. Its map was unrecorded. [Original bundle and bot scope](night-shift/guard-sheriff-health-3-to-4/README.md)

Kiro CLI read that report and returned a hold recommendation with the correct failed faction check, passing opening-seat check and first changed seed. The read and explanation took **5.224 seconds** and the CLI reported **0.112 credits** across its two metering entries. Those figures cover that one explanation. The historical matches had already been recorded. During development an earlier response confused the faction threshold with the opening-seat rule, so the report prints both machine-calculated verdicts explicitly. [Native Kiro read and metering](showdown-rd-kiro-receipt.json)

To read the archived games and reproduce the Sheriff report from the repository root, run the following command. Exit 2 carries the measured rejection.

```sh
node scripts/review-sheriff.mjs
```

For the next set, declare the deck pairings and battlefields before review. Measure slower games, changed winners, counter opportunities and which decks players actually choose when those observations exist. A scheduled bot matchup alone cannot establish a deck’s share of the live field. This is also a distinction professional play designers make when evaluating a format. [Use Frontier Kit in another game](../../packages/frontier-kit/API.md#review-a-card-or-battlefield-update) · [Wizards of the Coast on testing card interactions](https://magic.wizards.com/en/news/making-magic/playtesting) · [Wizards of the Coast on metagame share and win rate](https://magic.wizards.com/en/news/announcements/banned-and-restricted-november-30-2026)

The expansion review specification uses Gear searches, milling and Scorch to define card access, changes in win probability and the defender’s chance to answer. The first three decision briefs follow a playable turn in each region and identify what to observe with a player. [Three opening decisions](showdown-arc-opening-review.md) · [Requirements](../../.kiro/specs/frontier-expansion-review/requirements.md) · [Design for the three arcs](../../.kiro/specs/frontier-expansion-review/design.md) · [Annotated research](../../.kiro/specs/frontier-expansion-review/sources.md) · [Kiro and Antigravity review](../../.kiro/specs/frontier-expansion-review/review.md)
