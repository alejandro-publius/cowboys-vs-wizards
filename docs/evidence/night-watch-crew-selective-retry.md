# Night Watch Crew selective retry: local trial (KNA-05)

Date: 2026-11-29, 04:10 PST (America/Los_Angeles). Recorded by Kiro CLI (Claude Opus 5.5) in the
`kiro/crew-selective-retry` worktree. **This is a local run of the worker and check. It is not a native
Crew conductor run or a scheduled run.** Crew dispatch, the Crew work ledger and the scheduler are still
pending for KNA-05 and KNA-06. The job instructions are in
[`scripts/night-watch-crew/CREW-JOB.md`](../../scripts/night-watch-crew/CREW-JOB.md).

## Question and inputs

On Boot Hill (`?practice=0`), the Cowboy plays the first playable hand card and ends the turn. At turn 3
the Cowboy clicks the Sheriff to attack and then presses **Cancel**. The trial asks whether the turn
status line (`#sd-status`, `role=status`) is rewritten with unchanged text. A rewrite with unchanged text
would likely make a screen reader read the turn again. The worker counts DOM mutation records in headless
Chrome 158.0.8127.89 with real CDP mouse presses. No screen reader was run.

| Input | Value |
| --- | --- |
| Work order | [`boot-hill-cancel.order.json`](../../scripts/night-watch-crew/boot-hill-cancel.order.json), canonical sha256 `dda936b6…315e8` |
| Baseline | `1b2136f40ffb21c040006a3c6e70dfb5fa3fba03` |
| Candidate | `07e2b791a08b29e72bd07a840b1759ecf4897d81` (origin/main) |
| Stale revision given to the candidate worker in round 1 | `efe72344783941281a3de5157fab1a440ce16814` |
| Worker digest | `62c09457…beaf78`, Node v26.0.0 |

Command, run once from the worktree root:

```sh
node scripts/night-watch-crew/night-watch-crew.mjs trial \
  --order scripts/night-watch-crew/boot-hill-cancel.order.json \
  --dir .artifacts/kiro/native-adoption/local-trial-20261129
```

The command exited 0 after 11.6 s. Local run ID `nwc-20261129121006-42200`.

## Observed

| Step | Result |
| --- | --- |
| Round 1 check | Baseline `valid`. Candidate `stale`: "played efe723447839, the order names 07e2b791a08b". The check exits 3 on this receipt. |
| Reassignment | Only the candidate ran again, at `07e2b791a08b`. In total, the baseline worker ran once and the candidate worker ran twice. |
| Round 2 check | Both `valid`. The check exits 0. |
| Retained result | Baseline receipt sha256 `0f509d82…57fd5` before and after the rerun |

| Commit | Status rewritten on Cancel | Text before → after | Feedback region | Cancel closed |
| --- | --- | --- | --- | --- |
| `1b2136f40ffb` | yes, 1 mutation record | "Practice: Boot Hill · turn 3 · your turn" → same | 1 mutation record | yes |
| `07e2b791a08b` | yes, 1 mutation record | "Practice: Boot Hill · turn 3 · your turn" → same | 1 mutation record | yes |

Both revisions rewrite the turn status with identical text when a target pick is cancelled. The finding
is unchanged between them (`comparison.same: true`). The stale `efe72344` receipt also observed a
rewrite. It was rejected because it ran on the wrong commit, whatever it measured. This trial does not
show whether VoiceOver or another screen reader actually speaks the turn line again.

## Files

| File | sha256 |
| --- | --- |
| [report.json](night-watch-crew-selective-retry/report.json) | `63dd4098…41d33` |
| [ledger.jsonl](night-watch-crew-selective-retry/ledger.jsonl) | initial result, check, reassignment, corrected result, retained |
| [baseline.receipt.json](night-watch-crew-selective-retry/baseline.receipt.json) | `0f509d82…57fd5` |
| [candidate.stale.receipt.json](night-watch-crew-selective-retry/candidate.stale.receipt.json) | `d4c4efcf…8515c` |
| [candidate.receipt.json](night-watch-crew-selective-retry/candidate.receipt.json) | `27a67fda…230fa` |

The files are byte-identical copies of the run directory. Check logic tests:
`node --test scripts/night-watch-crew/receipts.test.mjs` passed 9 of 9 once, with no browser. They cover a
stale commit, order, case or worker version, a missing receipt, a receipt filed under the wrong item,
sources that disagree with git, malformed JSON and the order's own validation.

## Pending

- KNA-05 native: a Crew 0.13.1 conductor dispatching the three worker sessions from `CREW-JOB.md`, and its
  Crew ledger and session IDs.
- KNA-06: one scheduled `scheduled --agree-with <supervised report>` run, its trigger time and run ID.
- A screen-reader observation of the repeated announcement. That needs a human or an approved assistive
  technology run, and it was out of scope here.
