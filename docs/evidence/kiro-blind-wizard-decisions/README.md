# Kiro plays a Wizard opening with hidden cards masked

On standard seed **32343**, Kiro chose **Bone Wall** from its hand. We applied that one choice to two deals that looked identical to the Wizard. The Wizard won both. The released beginner bot also chose Bone Wall. The seat-private bot chose Imp and also won both. Passing produced one Wizard win and one Cowboy win. [Legal options and finishes](challenge-registration.json) · [Native Kiro response](challenge-decisions.json)

## Completed decisions

The study froze **36** distinct public decisions before dispatch. It also registered a separate **12**-position challenge set. The coordinator stopped admitting workers when reconciling the account's credit budget. Session and credit counts below include actual native responses. Each response controls one action in both hidden worlds.

Kiro returned legal choices for **2 of 36** primary positions and **1 of 12** diagnostic positions. Those three verified sessions used **42.02 Kiro credits**. Two configuration preflights ended before an answer. The other 43 registered positions received no model call. The full engine screens below remain reproducible for every registered position.

| Cohort and seed | Kiro's choice | Released choice | Seat-private choice | Wizard wins in the two worlds | Kiro credits |
| --- | --- | --- | --- | --- | ---: |
| Primary, standard 22550 | Skeleton | Skeleton | Jack-o'-Lantern | 2 for each policy | 14.26 |
| Primary, Raven Roost 22800 | Raven Familiar | Raven Familiar | Skeleton | 0 for each policy | 15.51 |
| Diagnostic, standard 32343 | Bone Wall | Bone Wall | Imp | 2 for each policy | 12.25 |

The two primary boards gave the same final winner for every legal opening in each world under the fixed continuation. On the diagnostic board, Kiro chose one of the two best-tied summons. Both baselines also chose a best-tied summon. These three decisions show Kiro made legal choices from masked material. A comparative strength claim would need many more informative positions.

In this study, “released” means the beginner before the December 2 fix. “Seat-private” means the experimental opponent that chose from the same information the player could see. New duels now use the acting seat’s view, with an opening attack lesson at Boot Hill. [Shipped behavior and replay checks](https://github.com/alejandro-publius/cowboys-vs-wizards/blob/172fd07e36fce5400c8911e705456cbd80383900/docs/evidence/beginner-wizard-privacy/README.md)

The historical responses preserve the original JSON, session ID, model, effort and native metering. Rows marked `not-dispatched-budget` have no native session. A preflight failure means the account or service did not confirm the requested configuration before a decision prompt was sent. The model and effort fields on unrun rows identify the requested settings. [Primary responses](decisions.json) · [Challenge responses](challenge-decisions.json)

## What the full engine screen showed

The engine evaluated **302** legal opening/world combinations for the 36 primary positions. Two distinct troop types had to be available to summon. We screened 39 seeds, rejected two without a qualifying choice and deduplicated one public position. Boot Hill itself contains sixteen Wizard Skeletons, so it cannot answer this particular question.

Swapping two unseen Cowboy draw cards changed the released beginner's opening on **13 of 36** positions. The seat-private baseline changed on **0 of 36**. Both earned **48 Wizard wins in 72** matched continuations when their chosen opening was followed by the same fixed players. Only **5 of 36** positions had legal openings with different paired win totals. That helps explain how hidden information can change a move without changing the aggregate winner count. [Primary registration](registration.json) · [Earlier issue #223 evidence](../antigravity-issue-223-hidden-info.md)

For the diagnostic, the engine screened a separate **384 seeds**. There were 47 without two summon types and 106 repeated public positions. Of the 231 remaining, 182 had the same paired Wizard win total for every legal action, and 49 had at least one action that changed it. The preregistered ordering selected 12 of those 49. The diagnostic deliberately emphasizes outcome-sensitive choices. Counts from it are reported separately. [Diagnostic protocol](challenge-protocol.md) · [Fixed population and per-action results](challenge-registration.json)

Each worker received the Wizard's visible hand and board, the opponent's public zones, the relevant printed card text, and all legal actions. The engine asserted byte-identical material and legal mappings before and after every hidden swap. Starting positions and continuations use the existing game code. The Cowboy follows the published first-legal practice policy. The Wizard uses the seat-private beginner after the single action being evaluated. Players may choose different continuations. [Release decision](https://github.com/alejandro-publius/cowboys-vs-wizards/issues/223)

## Reproduce

From the repository root, use Node 22.18 or later and open the revision that contains the three native answers and their original rules. These commands regenerate the public packets, check the registration fingerprints, replay each legal opening and score the saved native answers. Add `--all` to the scoring commands for each action and both finishing outcomes.

```sh
git worktree add --detach ../showdown-kiro-wizard-study b1364fa73f934f11aa1fedaad20134c209a0e68a
cd ../showdown-kiro-wizard-study/docs/evidence/kiro-blind-wizard-decisions
node positions.mjs
node score.mjs
node challenge.mjs --score
```

Codex registered the cohorts, generated the seat-visible packets, coordinated the runs and independently scored the engine outcomes. Kiro CLI performed the decisions marked `success` using Claude Opus 5.5 at maximum effort. The first registration predates the separate diagnostic. [Primary protocol](protocol.md) · [Primary registration commit](https://github.com/alejandro-publius/cowboys-vs-wizards/commit/bd37a630eb361370fc017d377375a540e0f1155a) · [Diagnostic registration commit](https://github.com/alejandro-publius/cowboys-vs-wizards/commit/d609d77b985e9a4e62d8cfa58a1ed0b166e08aea)
