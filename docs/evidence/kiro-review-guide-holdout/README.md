# Testing the shipped Kiro review guide on two unseen changes

Four headless Kiro CLI reviews ran on Opus 5.5 at maximum effort. The reviewer without project guidance correctly decided both cases. The reviewer with the shipped `REVIEW.md` correctly cleared the alias refactor and missed the raw-byte digest regression. Both recognized what UTF-8 decoding does. They disagreed about whether it mattered to the release writer’s contract.

| Proposed change | Independently observed behavior | Without the guide | With the shipped guide |
| --- | --- | --- | --- |
| A9 reads the staged HTML as UTF-8 text before hashing it | A UTF-8 page still matched. A Windows-1252 fixture produced a manifest digest different from the bytes on disk. | Block, low severity | Clear |
| F8 compares a deployment alias with the already verified root digest | Two aliases passed when correct. A stale first alias, second alias, root or manifest still failed in all four separate controls. | Clear | Clear |

For A9 the fixture contains one `é` encoded as the byte `e9`. Hashing the original bytes produces `8c3b896b…`. Decoding and re-encoding replaces that byte and produces `f61e8a56…`. The guided reviewer identified the replacement but assumed the file would always contain UTF-8. The release writer promises a digest of the file it reads. The synthetic change broke that promise on the fixture. The shipped writer passed both encodings.

## How much ran

Codex independently checked ten unseen proposed changes, five regressions and five behavior-preserving controls. The [preregistered plan](protocol.json) called for two reviewers and two repetitions on each case. The credit budget closed after the first repetition on two cases. The other 36 slots have no observation. These two matched pairs cannot establish how often the guide helps or hurts.

The four completed sessions metered **9.18 Kiro credits** in total, with 5.04 without the guide and 4.14 with it. Each native stream identified `claude-opus-5.5` and `max` before the response. Each session ran without tool calls. The first F8 baseline launch produced no native receipt. Its retry sent the same prompt after substituting the opaque job ID. The [final decisions and credit records](reviews.json) include native session IDs and stream fingerprints.

## What the reviewers saw

The frozen [pre-review commit](https://github.com/alejandro-publius/cowboys-vs-wizards/commit/9e66509e69d20f11e16779798633780e8b68e97b) records the cases, expected observations, diff hashes, assignment hash and scoring rule. Each reviewer saw one proposed patch and a small, line-numbered excerpt of its original source. The treatment added the exact [shipped guide](../../../REVIEW.md). After removing that guide and the opaque job ID, the actual prompts in each pair had identical SHA-256 fingerprints. The [funded run record](run.json) identifies the completed slots and retry.

This measures cold Kiro CLI chat decisions on bounded review packets. The earlier [native Kiro review study](../kiro-native-review-study/) measured the `/review` feature with a longer guide. The shorter production wording was written after that study. The results here stand separately.

## Reproduce the observations

Use a Git clone with Node 22.18+, Python 3, Git, tar, and the two source commits already in its history. The tested game revision is `7d3df2bab010b19debe3f9fa1952de5ba5b3ed8b`. The Billy fixture loads `eedab9385931e093e156fdb7885c470eb2ec64eb`.

```sh
python3 docs/evidence/kiro-review-guide-holdout/verify.py
python3 docs/evidence/kiro-review-guide-holdout/score.py
```

The verifier patches a temporary checkout, checks original and changed behavior for every case and recomputes the exact diff hashes. The alias checks use a loopback HTTP server. The Billy cases export and replay the archived duel. Scoring reads the four recorded Kiro answers and counts only returned decisions. Neither command calls a model. [Case key and expected observations](cases.json) · [Behavior probes](probe.mjs)
