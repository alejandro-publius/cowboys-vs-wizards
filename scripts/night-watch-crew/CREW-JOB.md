# Crew job: Night Watch selective retry on the Boot Hill Cancel announcement

Requirements: KNA-05 (supervised conductor trial) and KNA-06 (one scheduled repeat), from
`.kiro/specs/native-kiro-adoption/requirements.md`. Tool: `scripts/night-watch-crew/night-watch-crew.mjs`.

**Player question.** On Boot Hill (`?practice=0`), a Cowboy picks a troop to attack and then presses
**Cancel**. Is the turn status line (`#sd-status`, `role=status`) rewritten with the same text, so a
screen reader would hear "Practice: Boot Hill · turn 3 · your turn" again? The worker counts DOM mutation
records in headless Chrome. It runs no screen reader. Do not start VoiceOver or any other screen reader.

**Inputs, identical for the supervised and the scheduled run.**

| Input | Value |
| --- | --- |
| Work order | `scripts/night-watch-crew/boot-hill-cancel.order.json` |
| Baseline | `1b2136f40ffb21c040006a3c6e70dfb5fa3fba03` (Boot Hill practice links added) |
| Candidate | `07e2b791a08b29e72bd07a840b1759ecf4897d81` (origin/main) |
| Intentionally stale revision, supervised round 1 only | `efe72344783941281a3de5157fab1a440ce16814` (candidate's parent) |
| Checkout | this repository at the commit that adds `scripts/night-watch-crew/`, with `npm ci` done |
| Needs | Node 22.18+, Git, Google Chrome (`CHROME` overrides the macOS path) |

Each worker builds its commit from `git archive` in a temporary directory. It does not change the
checkout. In the local trial on 2026-11-29 each worker took 2 to 3 seconds. Editing `receipts.mjs`,
`probe.mjs` or `night-watch-crew.mjs` changes the worker digest, which makes every earlier receipt stale.

## Supervised conductor trial (KNA-05)

Set `D=.artifacts/kiro/native-adoption/<crew-run-id>` and `RUN=<crew-run-id>`. Create two work-ledger
items, `nw-baseline` and `nw-candidate`. Every worker writes only its own receipt and appends to
`$D/ledger.jsonl`. No worker edits tracked files, commits or pushes.

1. **Dispatch round 1, one session per item.**
   - `nw-baseline`: `node scripts/night-watch-crew/night-watch-crew.mjs work --order scripts/night-watch-crew/boot-hill-cancel.order.json --item baseline --out $D/baseline.receipt.json --ledger $D/ledger.jsonl --run-id $RUN`
   - `nw-candidate`, handed the stale revision on purpose: the same command with `--item candidate --revision efe72344783941281a3de5157fab1a440ce16814 --out $D/candidate.receipt.json`
2. **Verify the claims as data.** Run
   `node scripts/night-watch-crew/night-watch-crew.mjs check --order scripts/night-watch-crew/boot-hill-cancel.order.json --baseline $D/baseline.receipt.json --candidate $D/candidate.receipt.json --ledger $D/ledger.jsonl --run-id $RUN --out $D/check-1.json`.
   Expect exit 3, `"rerun": ["candidate"]`, and baseline `valid`. Record the baseline receipt's `sha256` from
   the output. Record in the Crew ledger the candidate's initial result and the stale reason.
3. **Reassign only the listed item.** Dispatch one new session for `nw-candidate` with the round-1 command
   minus `--revision`. Do not dispatch `nw-baseline` again or touch `baseline.receipt.json`.
4. **Check again.** Repeat step 2 with `--out $D/check-2.json`. Expect exit 0, and the baseline `sha256`
   unchanged from step 2.
5. **Report.** `node scripts/night-watch-crew/night-watch-crew.mjs report --order scripts/night-watch-crew/boot-hill-cancel.order.json --baseline $D/baseline.receipt.json --candidate $D/candidate.receipt.json --run-id $RUN --out $D/report.json`
6. **Return as data:** both full commit IDs, `repeatsTurnAnnouncement` and `statusMutations` for each,
   the stale reason from round 1, the baseline receipt sha256 before and after, the Crew run and session
   IDs of all three workers, and the three ledger events (initial result, reassignment, corrected result).
   Stop when the report is written.

If `check` exits 1 (rejected or malformed), stop and report it. Do not retry.

## One scheduled repeat (KNA-06)

After the supervised report exists, the owner registers one scheduled run of this command from the
checkout root, with `D2=.artifacts/kiro/native-adoption/<scheduled-run-id>`:

`node scripts/night-watch-crew/night-watch-crew.mjs scheduled --order scripts/night-watch-crew/boot-hill-cancel.order.json --dir $D2 --agree-with $D/report.json --run-id <scheduled-run-id>`

It uses the same order, both intended commits and no stale injection. `$D2/report.json` records
`trigger: "scheduled"`, `triggeredAt` and `run`. Exit 0 means both commits and the measured fields agree
with the supervised report. Exit 4 means they disagree. Exit 1 means a receipt failed its check. Remove
the schedule after this one run.

## Local reproduction without Crew

`node scripts/night-watch-crew/night-watch-crew.mjs trial --order scripts/night-watch-crew/boot-hill-cancel.order.json --dir <dir>`
performs the same three worker runs and two checks in one process. Its receipts are local evidence. It
does not demonstrate Crew dispatch, a Crew ledger or a scheduler trigger.
