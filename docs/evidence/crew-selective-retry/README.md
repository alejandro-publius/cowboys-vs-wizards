# Night Watch and the stale worker result

Night Watch compares how two revisions play. An older build can produce a perfectly plausible observation. If a worker tests the wrong commit, the result can mislead a release decision. This trial gives Crew one correct baseline and one such stale result. The unit of retry is a single revision.

## What the worker observes

On Boot Hill the probe plays a troop, ends the turn, selects a Cowboy attacker and cancels target selection. It compares the turn text and counts writes to the status element. Rewriting the same text is an observable browser behavior. The worker uses headless Chrome and records the commit it built, the source blobs, the staged HTML digest and the browser observation.

## How to inspect a decision

The [worker and job instructions](../../../scripts/night-watch-crew/) live alongside the receipt checker. From the repository root:

```sh
node scripts/night-watch-crew/night-watch-crew.mjs check \
  --order path/to/order.json \
  --baseline path/to/baseline.receipt.json \
  --candidate path/to/candidate.receipt.json
```

The check exits 0 when both receipts match. Exit 3 identifies the specific item to retry. An unreadable receipt or one with conflicting source evidence blocks acceptance. A corrected receipt must record a new run of the worker at the intended revision.

The local `trial` command exercises the decision in one process. Native Crew evidence requires its own project, worker activity and scheduler records.
