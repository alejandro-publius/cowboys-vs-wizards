# Kiro and Antigravity review of the expansion spec

## What Kiro contributed

Kiro CLI read the existing requirements, the 17 annotated readings, the three arc designs, the 12-character roster and the recorded Coast study. It drafted the per-arc decisions, the eligible opportunities to count, the division of work between Showdown and Frontier Kit, and the short developer brief. It also paired two illustrative results that are easy to confuse. Picking Satchel in 6 of 8 offers measures usage. An opponent population changing from 50% to 80% Rush can give a deck six more expected wins per hundred without changing the card. Kiro’s native session completed successfully (`d1bc493b-7806-47cf-9af6-c8c491a04eab`).

## Antigravity’s independent critique

Google Antigravity CLI’s **Orchestrator (Carbon)** reviewed the completed requirements, design, tasks, bibliography and Kiro configuration. The provider identified the model as `gemini-pro-orchestrator`. Its first verdict was “Overbuilt for early R&D.” It recommended keeping the matchup explanation, measuring the defender’s chance to answer, and distinguishing a card change from a change in the opponent mix. The review completed successfully (`4293a75e-9650-4d54-a42b-2b9edf91b9af`). An earlier request to the direct Carbon High model timed out before giving an opinion.

| What Carbon challenged | Change to the spec |
| --- | --- |
| Advanced statistics and extra data formats came before finding out whether anyone understands the cards. Carbon suggested 5–10 human games per arc to refine wording. | Start with paper odds, the existing report and a concrete player decision. After the build, begin with one unprompted observation per arc if a player is available. More observations depend on what remains unclear. The report keeps human findings distinct from win-rate evidence. |
| A single hidden deck order can make a mill or Gear choice look obvious in hindsight. Recording only the first eligible turn can miss a later recovery combo. | Preserve the exact replay as a witness. For a player-perspective estimate, pair both actions across multiple hidden deals compatible with what the player knew. Declare decision stages in advance, include relevant later opportunities, and first establish that the pilot can use the payoff. |

The reviewer described the cast as unbuilt. The arc branch already contains playable drafts and an archived trap study. The spec’s sequencing refers to the intended 12-recruit build for the next study. [Playable arc designs](https://github.com/alejandro-publius/cowboys-vs-wizards/blob/b9dc59791e10d2302fe90e18a354a78e3ad08634/docs/design/arc-cardplay.md) · [Revised design](design.md) · [Reordered tasks](tasks.md)

## Carbon’s verdict on the revised spec

Carbon recommended **“Approve and freeze the spec”** after reading the five revised files. It judged the workload practical because a solo designer can stop after the first brief. It endorsed sampling early and later decisions, preserving revealed cards, grouping the results by original deal and withholding an estimate when hidden state cannot be reconstructed.

Its remaining concern was that action comparisons measure a particular bot’s policy. Two hidden hands may both fit the public history while a human opponent’s earlier choices make one more likely. A model of those choices needs independent evidence. The report should state whose strategy it measured. Carbon’s suggested first move after the build is one observed turn per arc, starting with whether a Frostcrown defender realizes cover can clear Scorch. The second native review completed successfully (`5555a6ff-2a9f-44ce-9397-0f0aae1b7813`).
