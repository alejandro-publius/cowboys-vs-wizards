# One public Wizard decision in two hidden deals

This study measures one decision by Kiro playing the Wizard. It asks whether choosing an opening action from what the player can see changes the eventual winner under a fixed beginner continuation. It extends [the earlier policy comparison](../antigravity-issue-223-hidden-info.md) with a third, independently chosen opening action and paired counterfactuals for every legal option. Alex and Fable own the [beginner bot decision](https://github.com/alejandro-publius/cowboys-vs-wizards/issues/223).

## Position selection

Use source revision `7d3df2bab010b19debe3f9fa1952de5ba5b3ed8b`. Sample the first six eligible, distinct visible positions in each group below. Each group has a separate window of 250 consecutive seeds, beginning at 22300 plus 250 times the zero-based group index. Inspect seeds in ascending order. Select by visible eligibility before computing any continuation outcomes.

| Group | Table | Starts | Wizard decision |
| --- | --- | --- | --- |
| 0 | Standard Showdown | Wizard | Start of first turn |
| 1 | Standard Showdown | Cowboy | Start of first turn |
| 2 | Raven Roost | Cowboy | Start of first turn |
| 3 | Raven Roost | Cowboy | Start of second turn |
| 4 | The Bone Fence | Cowboy | Start of first turn |
| 5 | The Bone Fence | Cowboy | Start of second turn |

Use standard default decks or the actual Trail opponent, Base orbs and Cowboy deck after the preceding rewards, with no rematch bonus. Boot Hill supplies sixteen Skeletons, so it cannot offer a choice between two summon types. Each position must offer at least two different Wizard troop types to summon and a pair of different Cowboy types in its unseen draw pile. Other legal options, including passing, remain available.

Before the sampled opening, Cowboy follows the recorded practice player's policy. It takes the first legal attack, then the first legal action other than cover or end, then ends. Any earlier Wizard turn uses the seat-private beginner candidate. Human preferences, response times and player understanding are outside this measurement.

## What the worker sees

One fresh native Kiro CLI session per unique position gets the same game instructions, the Wizard's `viewFor` projection, relevant visible card text and a sorted exhaustive action list. Copy numbers are stripped. The hand is sorted while slot, discard and trap order are preserved. The packet contains neither seed, case membership, source code, unseen card identities nor comparator choices or results. The worker label is derived solely from the public packet fingerprint. Inputs are deduplicated by that fingerprint across all six groups. The coordinator launches independent `claude-opus-5.5` sessions at `max` effort with no tools in empty workspaces.

World A preserves the original state. In world B, the first card in the Cowboy draw pile trades places with the first later card of a different type. The engine's seat view, worker material and complete legal action mapping must be identical across the pair. The worker sees the material once. Its response is reused for both worlds. This tests the exposure boundary without treating two calls to a stochastic model as a privacy proof.

## Frozen scoring rule

Accept a response only for a successful session that returns a JSON object with the single field `choice` and a value exactly matching a registered legal ID. Keep failed sessions and invalid content in the denominator, without changing the answer or making another attempt. Compare finish outcomes across policies only for positions with one accepted Kiro response.

Run every legal opening in each of the two worlds using the pinned engine and save the eventual winner. For the released and the seat-private baseline, recover the first action from the complete before/after transition and emitted events of `playTurn(state, 0)` using its corresponding option. Apply only that action. For all three arms use the same seat-private level-0 Wizard and first-legal Cowboy from the following action onward. For any given world and chosen action the continuation is identical.

Primary outcome is Wizard wins across the matched two-world pairs. Report position-level wins, ties and losses for the difference in Wizard victories against each comparator. Secondaries are legal response count, baseline first-action changes under the hidden swap and the number of positions where alternative legal openings actually yield different two-world Wizard win totals. The pairs share information and are not independent observations. Eligibility deliberately selects boards with a meaningful summon choice. This study cannot estimate a general win rate, determine beginner difficulty for people or authorize a rules change.

The registration freezes the selected seeds, public packet fingerprints, task text digest, scoring source, selection code and input modules before native Kiro dispatch. A historical session records what Kiro answered at that time. Re-running the engine verifies the outcome of that answer.
