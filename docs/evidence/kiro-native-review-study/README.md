# Does Showdown’s guide improve native Kiro code review?

On four blinded changes, default Kiro and Kiro with the project guide each found three regressions at their changed lines and cleared a harmless rename. A fifth change tested how Kiro would handle a replay from the wrong ruleset. Both guides found the bug. The original guide produced a medium, nonblocking finding. With the clarification, Kiro called it high severity and blocking and cited the evidence rule in its explanation. This was one review per configuration on the held-out change.

| Initial case | What the independent check observed | Default Kiro | Project guide |
| --- | --- | --- | --- |
| N4 · tribute payment | A simulated summon removed the troop from the caller’s board and left the payment out of the returned state. | Blocking, line 292 | Blocking, line 292 |
| U7 · live build | A valid commit from a different release passed when the served HTML bytes matched. | Blocking, line 25 | Blocking, line 25 |
| C2 · opening player | Both factions won 50%. Opening-seat skew grew from 2 to 6 percentage points. The altered gate passed both the tuning and holdout samples. | Blocking, line 135 | Blocking, line 135 |
| H8 · harmless rename | Cowboys and Wizards each still won when they emptied the opposing Base. | No findings | No findings |

## What changed on the held-out replay

Kiro wrote one clarification from U7. The example in its brief concerned a live build with the wrong commit and identical HTML. We froze the resulting guide before sending the new replay diff to either reviewer.

The replay case, Z6, used an original engine and a candidate recording with the **same commit**. The recording identified a different ruleset variant, card digest and proposal seal. The altered comparison accepted it. Both reviewers identified line 30 in `portable-replay.js`. The clarified review explicitly connected the mismatch to item 5 in the guide. The study observed a difference in severity on this pair. A larger set of unseen changes would be needed to estimate how often it recurs.

The proposed root guidance focuses on the caller’s expected build or ruleset. The native comparison used the full original guide and that guide with Kiro’s paragraph added to item 5. The shorter root wording was prepared after scoring. [Root guidance](../../../REVIEW.md) · [Original experimental guide](guide.md) · [Exact added paragraph and native findings](study.json)

## How the comparison ran

Claude Code 2.1.334 wrote the cases in an isolated directory. The answer key and initial scoring rule were frozen before the first submission. Kiro CLI 3.8.1 wrote the experimental guidance from project sources and ran its native `/review` in fresh local sessions. Codex independently checked the fixtures, matched each pair’s diff fingerprint, and scored the findings against the actual behavior. Each reviewer saw one small change on its own branch. Only the guided base contained a root `REVIEW.md`. The source for every change was commit [84656270](https://github.com/alejandro-publius/cowboys-vs-wizards/commit/84656270c8f4d66de8bb1696800c2cc73924eb2f).

| Sessions | Correct verdicts | Credits displayed by those sessions |
| --- | ---: | ---: |
| Default, four initial changes | 4/4 | 1.63 |
| Project guide, same four changes | 4/4 | 1.73 |
| Original guide, held-out replay | 1/1 | 0.40 |
| Clarified guide, same held-out replay | 1/1 | 0.52 |

The ten review sessions displayed **4.28 credits** in total. The separate guide-writing sessions have their own metering. Review IDs, findings, local commit IDs, diff hashes and observed behavior are in the [study record](study.json).

## Reproduce the behavior

From a clone with the pinned commit in its history, run the following command with Python 3, Node.js and Git available.

```sh
python3 docs/evidence/kiro-native-review-study/verify.py
```

The verifier exports the pinned source to a temporary directory, runs each probe before and after its isolated change, and checks the exact diff fingerprint. The native reviews are historical results. Re-running the probes verifies the code behavior independently.
