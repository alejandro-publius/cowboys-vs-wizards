---
name: workflow-kiro-crew-selective-retry
description: Run the Night Watch Crew selective-retry job for KNA-05 and KNA-06 on the Boot Hill Cancel case, locally or under a Kiro Crew Conductor and one scheduled repeat. Use when someone asks to dispatch the Boot Hill Cancel work order, rerun only a stale worker receipt, check worker receipts as data, write the Crew report or verify a scheduled repeat agrees with the supervised one. Not for the Night Watch balance dashboard and its scheduled balance check (see workflow-night-watch-crew-app).
license: MIT
compatibility: Node 22.18 or later, Git and Google Chrome (CHROME overrides the path), npm ci done in the checkout. The Conductor and scheduled runs need Kiro Crew 0.13 or later. The job never starts a screen reader.
metadata:
  game: cowboys-vs-wizards
  area: kiro-crew
  version: "1"
---

# Night Watch Crew selective retry

The authority is [`scripts/night-watch-crew/CREW-JOB.md`](../../../scripts/night-watch-crew/CREW-JOB.md).
Follow it step by step; this page is a checklist. The work order is
`scripts/night-watch-crew/boot-hill-cancel.order.json`, which names the baseline, the candidate and the
stale revision used only in round 1.

## Checks before any dispatch

- `node --test scripts/night-watch-crew/receipts.test.mjs`. One test starts a real worker, which needs
  the checkout's `node_modules`; without `npm ci` it fails with "node_modules not found".
- Editing `receipts.mjs`, `probe.mjs` or `night-watch-crew.mjs` changes the worker digest and makes every
  earlier receipt stale.

## Local reproduction, no Crew

`node scripts/night-watch-crew/night-watch-crew.mjs trial --order scripts/night-watch-crew/boot-hill-cancel.order.json --dir <dir>`
runs the three worker runs and both checks in one process. It is local evidence only. It shows no Crew
dispatch, no Crew ledger and no scheduler trigger.

## Supervised Conductor trial (KNA-05)

Set `D=.artifacts/kiro/native-adoption/<crew-run-id>`. One ledger item and one session per worker.
Workers write only their own receipt and append to `$D/ledger.jsonl`; none edits tracked files,
commits or pushes.

1. Dispatch `work --item baseline` and `work --item candidate --revision <stale revision>`.
2. `check`: expect exit 3, `"rerun": ["candidate"]` and a valid baseline. Record the baseline `sha256`.
3. Reassign only the candidate, without `--revision`. Never redispatch the baseline.
4. `check` again: expect exit 0 and the same baseline `sha256`.
5. `report`, then return both full commits, `repeatsTurnAnnouncement` and `statusMutations` for each,
   the round-1 stale reason, the baseline hash before and after, all three worker session IDs and the
   three ledger events. If `check` exits 1, stop and report it. Do not retry.

## One scheduled repeat (KNA-06)

After the supervised report exists, the owner registers one run of
`node scripts/night-watch-crew/night-watch-crew.mjs scheduled --order scripts/night-watch-crew/boot-hill-cancel.order.json --dir $D2 --agree-with $D/report.json --run-id <id>`.
Exit 0 agree; 4 disagree; 1 a receipt failed its check. Remove the schedule after its one run.

## Status and limits

Both tasks are ticked in `.kiro/specs/native-kiro-adoption/tasks.md` with the
[native receipt](../../../docs/evidence/kiro-crew-selective-retry-native.json); a new run is a new
receipt. The probe counts DOM mutation records in headless Chrome. It is not screen-reader evidence.
