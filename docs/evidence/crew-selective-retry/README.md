# Night Watch and the stale worker result

Night Watch compares how two revisions play. An older build can produce a perfectly plausible observation. If a worker tests the wrong commit, the result can mislead a release decision. This trial gives Crew one correct baseline and one such stale result. The unit of retry is a single revision.

## Native result on November 29

| Stage | What happened |
| --- | --- |
| Kiro CLI local control | The worker ran once for the baseline and twice for the candidate. The corrected candidate passed and the original baseline bytes were retained. [Local report](../night-watch-crew-selective-retry/report.json). |
| Native Crew 0.13.1 | The authenticated Conductor created and bound two Board items. Both worker slots refused to start. The Board had two open items and zero accepted results. [Board events and worker diagnostics](native/conductor.json). |
| Scheduled repeat | Pending. The spec requires a successful supervised run before submitting one scheduled repeat. |

The native [order](native/order.json) names baseline `d06c1d1` and candidate `3c771b3`, both available in game PR #255. The supplied [baseline](native/baseline.receipt.json) and [initial candidate](native/initial-candidate.receipt.json) were measured in headless Chrome before dispatch. The initial candidate was deliberately measured on the baseline revision. The checker retained baseline digest `6dd392c2…1195e` and requested only the candidate. The Board records creation and binding. Neither native child executed the measurement.

Crew reported that the shared worker profile was derived from an older default agent. It refused to use outdated permissions, and the isolated gateway could not regenerate that shared profile. The regular gateway was offline with an enabled schedule. The original frozen order and input receipts are available for a supervised retry after the owner reconciles the profiles.

## What the worker observes

On Boot Hill the probe plays a troop, ends the turn, selects a Cowboy attacker and cancels target selection. It compares the turn text and counts writes to the status element. Rewriting the same text is an observable browser behavior. The worker uses headless Chrome and records the commit it built, the source blobs, the staged HTML digest and the browser observation.

## How to inspect a decision

The [worker and job instructions](../../../scripts/night-watch-crew/) live alongside the receipt checker. In a checkout containing the game revisions, reproduce the native input decision from the repository root. A fresh clone can fetch the review commits with `git fetch origin refs/pull/255/head`.

```sh
node scripts/night-watch-crew/night-watch-crew.mjs check \
  --order docs/evidence/crew-selective-retry/native/order.json \
  --baseline docs/evidence/crew-selective-retry/native/baseline.receipt.json \
  --candidate docs/evidence/crew-selective-retry/native/initial-candidate.receipt.json
```

The check exits 0 when both receipts match. Exit 3 identifies the specific item to retry. An unreadable receipt or one with conflicting source evidence blocks acceptance. A corrected receipt must record a new run of the worker at the intended revision.

The local `trial` command exercises the decision in one process. Native Crew evidence requires its own project, worker activity and scheduler records.
