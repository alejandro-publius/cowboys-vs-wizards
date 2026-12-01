# Native Kiro Crew selective-retry trial

The owner-authorized run retained the accepted baseline and dispatched a new worker for the stale candidate. The replacement browser exited before producing its receipt. See the [owner Conductor ledger](owner-conductor.json) and [schedule restoration record](schedule-restoration.json).

The [November 30 follow-up](../../kiro-crew-selective-retry-native.json) records the successful replacement and the scheduled repeat.

## Initial isolated gateway

On November 29, 2026, Kiro Crew 0.13.1 opened a Conductor goal for the Boot Hill practice renderer. It created two ledger items and bound each to a different native worker. Both workers stopped during startup. The Board recorded zero acceptances. KNA-05 was still open after this attempt, and the KNA-06 one-shot had yet to be registered.

| Native item | Worker session | Last native event |
| --- | --- | --- |
| Baseline `it_f5ff1878` | `chat-1-1795954273` | Bound at 12:11:13 UTC |
| Candidate `it_9f744f3f` | `chat-2-1795954292` | Bound at 12:11:32 UTC |

The [Conductor record](conductor.json) preserves the native goal ID, event IDs, worker bindings and both terminal errors. The worker launcher found its shared template older than the default agent it mirrors. The isolated gateway could read that template but lacked authority to refresh it. This occurred before either worker executed the fixture. The supported worktree pod also requires a Kiro Crew Python source checkout. The game checkout has no such package. The trial gateway was stopped.

## Frozen input

Two headless Chrome measurements supplied the initial receipts. Each built the historical Boot Hill practice screen and counted one rewrite of the turn-status text after Cancel. The [work order](order.json) requests `d06c1d1` for baseline and `3c771b3` for candidate. The second input deliberately presents the older build for the candidate item. The [offline check](input-check.json) accepts the baseline and selects only the candidate for reassignment. The [baseline](baseline.receipt.json) and [stale candidate](initial-candidate.receipt.json) files preserve the original bytes. These are inputs to the native workers.

Run the following from a checkout of `bd556125e26930441d8bbdafd000e228844c86e1` to use the original worker digest. The archived checker exits 3 and selects only the candidate.

```sh
evidence=docs/evidence/crew-selective-retry/native
node scripts/night-watch-crew/night-watch-crew.mjs check \
  --order "$evidence/order.json" \
  --baseline "$evidence/baseline.receipt.json" \
  --candidate "$evidence/initial-candidate.receipt.json"
```
