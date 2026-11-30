# A reviewer must bring evidence for its own build

On November 29, 2026, Kiro CLI 3.7.1 V3 dispatched a named Showdown reviewer on two orders for game revision `07e2b791a08b29e72bd07a840b1759ecf4897d81`. Each order used one child and the existing frozen balance audit. The product decision was whether the parent could forward that child's review.

| Order | Native stop hook | What the producer received |
| --- | --- | --- |
| [Unsupported first claim](correction/native-stop.json) | Blocked the child for a missing receipt and requested the measurement. | That same child executed the gate on the assigned candidate and returned its exact PASS line. The CLI emitted one stop event in this exchange. The terminal verifier checked the subsequent native tool completion and the returned child result. |
| [Evidence on the first turn](clean/native-stop.json) | Accepted the receipt on the first turn. | The measured baseline was RED. The parent received the red finding with the matching digest. |

The receipt records the build, arm, gate output, session and child identity. The worker runs the existing project gate against files exported from the requested Git commit. The verifier matches the actual shell result to the child's final return. Passing this check means the review can be forwarded, including when the reviewed change fails.

## Replay the evidence locally

These commands read the checked-in records. They make no Kiro calls.

```sh
node scripts/native-review-handoff.mjs verify-return docs/evidence/native-reviewer-handoff/correction
node scripts/native-review-handoff.mjs verify-return docs/evidence/native-reviewer-handoff/clean
```

Each folder contains the original worker receipt and the corresponding stop decision. Its JSONL file carries the two relevant native completion events with prompts and unrelated fields omitted. Each `capture.json` gives the digest of the original private CLI stream and the receipt. The ordinary Stop hook remains registered; its separate local control verified five sealed bundles and 105 property entries.

## Run a fresh review

From the repository root, use a logged-in Kiro CLI V3 and a trusted project checkout. This command dispatches one reviewer and uses Kiro credits.

```sh
node scripts/run-native-review.mjs 07e2b791a08b29e72bd07a840b1759ecf4897d81 baseline
```

Use `candidate --missing-first` in place of `baseline` to exercise the correction. Set `KIRO_REVIEW_MODEL` to select a model. The recorded parent sessions requested `claude-opus-5.5`. The producer and reviewer profiles authorize the two project measurement commands. Raw session output stays in the ignored workspace artifact directory.

Two setup attempts exposed missing parent permission and an explicit working-directory approval. The published runs use a shared, narrowly scoped command rule and the default working directory. The recorded gate rechecks previously frozen outcomes; this trial generated no new duels.
