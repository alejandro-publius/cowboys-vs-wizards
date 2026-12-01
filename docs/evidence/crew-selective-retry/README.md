# Night Watch and the stale worker result

Night Watch compares how two revisions play. An older build can produce a perfectly plausible observation. If a worker tests the wrong commit, the result can mislead a release decision. This trial gives Crew one correct baseline and one such stale result. The unit of retry is a single revision.

## November 30 native follow-up

The Conductor kept the baseline receipt byte for byte, abandoned the stale candidate, and accepted one replacement on the intended revision. A one-shot scheduled agent ran the same order and reproduced both results. Cancelling a target selection caused one turn-status rewrite on the baseline and zero on the candidate. [Conductor and scheduled-agent receipt](../kiro-crew-selective-retry-native.json) · [Earlier browser failures and recovery](../kiro-cli-maintenance-checks.md#crew-selective-retry).

## What ran on November 29

| Stage | Outcome |
| --- | --- |
| Kiro CLI local control | The worker ran once for the baseline and twice for the candidate. It corrected the stale candidate and kept the original baseline bytes. [Local report](../night-watch-crew-selective-retry/report.json). |
| Isolated Crew gateway | Crew bound two workers. Both refused to launch with an outdated shared permission profile. [Initial Board record](native/conductor.json). |
| Owner-authorized Crew run | The Conductor accepted the baseline, rejected the candidate for playing the wrong revision, and dispatched one replacement worker for that same candidate. The baseline digest remained unchanged. [Decision, worker identities and command outcomes](native/owner-conductor.json). |
| Replacement result | The replacement invoked the actual measurement on the correct revision. Both browser launches ended with Node exit 13 before writing a receipt. The Board retained one accepted item and one open item. |
| Independent terminal control | The identical worker and order completed on revision `3c771b3` outside Crew. Cancelling target selection rewrote the status once on the baseline and zero times on the corrected revision. [Terminal receipt](terminal-control/candidate.receipt.json). |
| One-shot scheduled repeat | Pending. The spec requires a successful supervised result before the scheduler runs the same order. |

The [native order](native/order.json) requests baseline `d06c1d1` and candidate `3c771b3`, both in game PR #255. Two headless Chrome runs prepared the original [baseline](native/baseline.receipt.json) and [intentionally stale candidate](native/initial-candidate.receipt.json). Baseline digest `6dd392c2…1195e` was identical before and after the native retry decision.

In Crew goal `a09507ad550e07a1`, the Conductor recorded its decision on the original candidate item and sent the replacement worker a native session message. Crew 0.13.1 refused a second formal binding to that item. The independent terminal result is a control for the browser failure. A corrected native replacement receipt was still pending at the end of the November 29 run.

Night Watch was paused before the regular gateway started, then re-enabled after the gateway stopped. Its run count stayed unchanged. The pause/resume bookkeeping counter advanced twice. [Restoration record](native/schedule-restoration.json).

## What the worker observes

On Boot Hill the probe plays a troop, ends the turn, selects a Cowboy attacker and cancels target selection. It compares the turn text and counts writes to the status element. Rewriting the same text is an observable browser behavior. The worker uses headless Chrome and records the commit it built, the source blobs, the staged HTML digest and the browser observation.

## How to inspect a decision

The [worker and job instructions](../../../scripts/night-watch-crew/) live alongside the receipt checker. Use the worker from `bd556125e26930441d8bbdafd000e228844c86e1` to review the November 29 inputs. Its digest is the one recorded in both receipts. A fresh clone can fetch the game revisions with `git fetch origin refs/pull/255/head`.

```sh
git worktree add --detach /tmp/showdown-crew-20261129 bd556125e26930441d8bbdafd000e228844c86e1
cd /tmp/showdown-crew-20261129
node scripts/night-watch-crew/night-watch-crew.mjs check \
  --order docs/evidence/crew-selective-retry/native/order.json \
  --baseline docs/evidence/crew-selective-retry/native/baseline.receipt.json \
  --candidate docs/evidence/crew-selective-retry/native/initial-candidate.receipt.json
```

The archived check exits 3 and selects only the candidate. The current worker marks both archived receipts stale because its digest changed. An unreadable receipt or one with conflicting source evidence blocks acceptance. A corrected receipt must record a new run of the worker at the intended revision.

The local `trial` command exercises the decision in one process. Native Crew evidence requires its own project, worker activity and scheduler records.
