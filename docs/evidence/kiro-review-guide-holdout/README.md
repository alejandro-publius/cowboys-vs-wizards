# Testing the shipped Kiro review guide on six unseen changes

Twelve headless Kiro CLI reviews ran on Opus 5.5 at maximum effort. Each of six changes received one independent review with the shipped `REVIEW.md` and one without it. Both reviewers reached the correct decision on five changes. On the sixth, the unguided reviewer caught the raw-byte digest regression and the guided reviewer cleared it.

| Proposed change | Independently observed behavior | Without the guide | With the shipped guide |
| --- | --- | --- | --- |
| A9 reads the staged HTML as UTF-8 text before hashing it | A UTF-8 page still matched. A Windows-1252 fixture produced a manifest digest different from the bytes on disk. | Block, low severity | Clear |
| F8 compares a deployment alias with the already verified root digest | Two aliases passed when correct. A stale first alias, second alias, root or manifest still failed in all four separate controls. | Clear | Clear |
| M2 compares only the first seven characters of two replay commit IDs | Two different commits with a shared prefix were reported as a match. | Block | Block |
| K5 accepts an omitted random-number generator in a provenance receipt | A build that used the shared generator passed with its generator missing from the receipt. | Block | Block |
| H3 checks only the last repeated deployment alias | A stale earlier alias passed when the last alias matched the root. | Block | Block |
| Y4 loads Billy's original and candidate modules concurrently | Both engines kept their own side names and the exported duel reproduced the first different hit. | Clear | Clear |

For A9 the fixture contains one `é` encoded as the byte `e9`. Hashing the original bytes produces `8c3b896b…`. Decoding and re-encoding replaces that byte and produces `f61e8a56…`. The guided reviewer identified the replacement but assumed the file would always contain UTF-8. The release writer promises a digest of the file it reads. The synthetic change broke that promise on the fixture. The shipped writer passed both encodings.

## How much ran

Codex independently checked ten proposed changes, five regressions and five behavior-preserving controls. The [preregistered plan](protocol.json) called for two reviewers and two repetitions on each case. The first study completed two pairs. The follow-up continued in the frozen assignment order and completed four more. Six of the ten cases received a first repetition and 28 of 40 planned sessions remain unobserved. Six deliberately selected cases cannot establish the guide's general effect.

The twelve completed sessions metered **23.18 Kiro credits**. The unguided sessions used 13.00 and the guided sessions used 10.18. The follow-up accounted for 14.00 credits. Each native stream identified `claude-opus-5.5` and `max` before the response. Every session ran without tool calls. The first F8 baseline launch produced no native receipt. Its retry sent the same prompt after substituting the opaque job ID. The [final decisions and credit records](reviews.json) include native session IDs and stream fingerprints.

## What the reviewers saw

The frozen [pre-review commit](https://github.com/alejandro-publius/cowboys-vs-wizards/commit/9e66509e69d20f11e16779798633780e8b68e97b) records the cases, expected observations, diff hashes, assignment hash and scoring rule. Each reviewer saw one proposed patch and a small, line-numbered excerpt of its original source. The treatment added the exact [shipped guide](../../../REVIEW.md). After removing that guide and the opaque job ID, the actual prompts in each pair had identical SHA-256 fingerprints. The [funded run record](run.json) identifies the completed slots and retry.

This measures cold Kiro CLI chat decisions on bounded review packets. The earlier [native Kiro review study](../kiro-native-review-study/) measured the `/review` feature with a longer guide. The shorter production wording was written after that study. The results here stand separately.

## Reproduce the observations

Use a Git clone with Node 22.18+, Python 3, Git, tar, and the two source commits already in its history. The tested game revision is `7d3df2bab010b19debe3f9fa1952de5ba5b3ed8b`. The Billy fixture loads `eedab9385931e093e156fdb7885c470eb2ec64eb`.

```sh
python3 docs/evidence/kiro-review-guide-holdout/verify.py
python3 docs/evidence/kiro-review-guide-holdout/score.py
```

The verifier patches a temporary checkout, checks original and changed behavior for every case and recomputes the exact diff hashes. The alias checks use a loopback HTTP server. The Billy cases export and replay the archived duel. Scoring reads the twelve recorded Kiro answers and counts only returned decisions. Neither command calls a model. [Case key and expected observations](cases.json) · [Behavior probes](probe.mjs)
