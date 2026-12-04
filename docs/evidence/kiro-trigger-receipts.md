# Kiro hook trigger receipts

Kiro CLI on Claude Opus 5.5 drafted this watchlist audit. The Nov 30 native probes added runtime records for SessionEnd and Stop and confirmed shell dispatch on PreToolUse and PostToolUse.

This table covers the 14 lifecycle triggers configured in the Night Shift hook file on `732bf6a`. The separate `dec2/lane-specs` table was unavailable. The [native SubagentStop receipt](native-reviewer-handoff/correction/native-stop.json) covers the reviewer handoff hook in its own file.

## Rules for this table

- A **receipt** is a record written when the Kiro runtime fired the configured hook during a real session. Raw records live in ignored `.artifacts/` paths; the committed note or log that quotes them is cited.
- A configuration, a `/hooks` listing, a hand-run command, piped JSON or a unit test is **not** a receipt.
- **Unobserved** means no receipt was found in the cited notes. It does not mean the trigger is broken.

## Triggers and receipts

The source row for each trigger is its line in [`.kiro/hooks/night-shift-activity.json`](../../.kiro/hooks/night-shift-activity.json), the one file that binds all 14 types. Two rows use a narrower hook whose receipt carries a Kiro session ID.

| Trigger | Source row | Receipt | Surface |
| --- | --- | --- | --- |
| SessionStart | `night-shift-activity.json:6` | Record `a-9afd57719a2a6383298e93d7`, 2026-11-23 04:32:55.187Z. [Lifecycle audit](native-saloon-lifecycle.md#evidence-table-native-hook-records-this-session) | Native Kiro agent session; the note does not name the client |
| SessionEnd | `night-shift-activity.json:14` | Record `a-e390629c662ad117dec517e7`, 2026-12-01T00:58:03.502Z. [Nov 30 native trace](kiro-trigger-receipts/v3-opus-5.5.json) | Kiro CLI 3.8.0 V3 |
| UserPromptSubmit | `night-shift-activity.json:22` | Record `a-8900d26c68df48d760d85635`, 04:32:55.329Z. [Lifecycle audit](native-saloon-lifecycle.md#evidence-table-native-hook-records-this-session) | Native Kiro agent session |
| Stop | `night-shift-activity.json:30` | Record `a-daf85c61be5bf075cd6e7178`, 2026-12-01T00:58:02.991Z. [Nov 30 native trace](kiro-trigger-receipts/v3-opus-5.5.json) | Kiro CLI 3.8.0 V3 |
| PermissionRequest | `night-shift-activity.json:38` | Record `a-67cf3ecc56817aaec0155b27`, 04:33:10.952Z, for a shell call outside the allowlist. [Lifecycle audit](native-saloon-lifecycle.md#evidence-table-native-hook-records-this-session) | Native Kiro agent session |
| PreToolUse | `night-shift-activity.json:46` | Record `a-d31199c21ae1367b04d5204e`, 04:33:33.637Z, before an `fs_write` create. [Lifecycle audit](native-saloon-lifecycle.md#evidence-table-native-hook-records-this-session) | Native Kiro agent session |
| PostToolUse | [`check-showdown-guard-access.json:7`](../../.kiro/hooks/check-showdown-guard-access.json) | Log line 2, 2026-11-20T17:17:11.929Z: `str_replace` → `failed`, session `sess_3212e1c1-466b-46f1-9c15-796eda97f20b`. [Dispatch log](showdown-guard-access/kiro-cli-v3-hook-dispatch.jsonl) | Kiro CLI 3.5.0, V3 engine |
| PostFileCreate | `night-shift-activity.json:62` | Record `a-daf1922ec976489cf5215503`, 04:33:33.829Z. [Lifecycle audit](native-saloon-lifecycle.md#evidence-table-native-hook-records-this-session) | Native Kiro agent session |
| PostFileSave | [`check-project-doc-links.json:6`](../../.kiro/hooks/check-project-doc-links.json) | Log line 1, 2026-11-17T06:21:54.395Z: `failed`, 1 broken link, session `sess_88cb21c9-4565-49b1-a423-4535069dba51`. [Hook recheck](parallel-closeout-2200/hook-recheck.jsonl) | Kiro CLI 3.4.0, V3 engine |
| PostFileDelete | `night-shift-activity.json:78` | On November 30, the native `delete_file` tool fired the project hook in a disposable workspace. The shell deletion control recorded PostToolUse only. [Dispatch and controls](kiro-cli-post-file-delete.json) | Kiro CLI 3.8.0 V3 |
| PreTaskExec | `night-shift-activity.json:86` | Runtime record `sess_fc5a9e47-4698-4f40-9193-aae996c1fc1d`, 2026-12-01T01:23:17.902Z. [Native receipt](kiro-trigger-receipts/v3-compaction-spec-task.json) | Kiro CLI 3.8.0 V3 |
| PostTaskExec | `night-shift-activity.json:94` | Runtime record `sess_fc5a9e47-4698-4f40-9193-aae996c1fc1d`, 2026-12-01T01:23:38.679Z. [Native receipt](kiro-trigger-receipts/v3-compaction-spec-task.json) | Kiro CLI 3.8.0 V3 |
| PreCompact | `night-shift-activity.json:102` | Runtime record `a-d12ffbf6823a6145466f371c`, 2026-12-01T01:13:44.547Z. [Native receipt](kiro-trigger-receipts/v3-compaction-spec-task.json) | Kiro CLI 3.8.0 V3 |
| PostCompact | `night-shift-activity.json:110` | Runtime record `a-fac185cfd1d57e76a6f763df`, 2026-12-01T01:13:52.054Z. [Native receipt](kiro-trigger-receipts/v3-compaction-spec-task.json) | Kiro CLI 3.8.0 V3 |

The Nov 30 CLI probe paired PreToolUse and PostToolUse around one `execute_bash` call using the `shell` matcher. The three native workflow children also reported Opus 5.5 and completed 27 focused tests. [Nov 30 native trace](kiro-trigger-receipts/v3-opus-5.5.json)

The two PostToolUse and PostFileSave receipts are the strongest here because the log line carries the Kiro session ID. The Saloon journal stores no session or tool name. In the [lifecycle audit](native-saloon-lifecycle.md), each record is matched to a tool call by its order and count.

The [live browser witness](kiro-saloon-live-witness.md#native-samples-real-hooks-fired-by-kiros-write-tool-not-synthetic) separately recorded PreToolUse, PostToolUse, PostFileCreate, PostFileSave and one PermissionRequest from a native Kiro CLI session on November 22, 2026.

The Kiro CLI V2 engine does not load `.kiro/hooks/*.json`. A V2 probe logged no dispatch. [Guard note](showdown-guard-access/README.md#kiro-cli-posttooluse-hook)

Both compaction phases were recorded around one native `/compact` in the Showdown checkout. The spec-task evidence comes from Kiro’s `/spec run` in an isolated one-task fixture using the same v1 trigger names. [Compaction and spec-task receipt](kiro-trigger-receipts/v3-compaction-spec-task.json)

On December 1, Kiro IDE 1.6.8 ran an isolated `fileEdited` workspace hook for a matching save. The matching save wrote one receipt line. The control save used a different filename and left the receipt absent. [Native IDE file-save witness](kiro-native-ide-hook-130.md)

## Other configured hooks of the same types

These hooks add matchers or agents, not new trigger types. Each has its own receipt state:

- `showdown-presenter` agent SessionStart: a fresh Kiro CLI 3.5.0 session ran 18 Showdown tests, 18 passed ([PR 153](https://github.com/alejandro-publius/cowboys-vs-wizards/pull/153)). The retired `duel-presenter` agent produced the [19-test output](kiro-ui-hook.txt).
- `sync-duel-card-specs.json` PostFileSave: a Kiro CLI 3.3.0 save regenerated the catalog. [Card pipeline](kiro-card-pipeline.md)
- `contest-gates.json` (PostFileSave, PreTaskExec, PostTaskExec, Stop, PreToolUse `send_message`), `contest-tasks-guard.json` (PreToolUse on `fs_write`, `str_replace` and `fs_append`) and `night-shift-saloon.json` (PreToolUse and PostToolUse on `task_update`): no native dispatch receipt is found. [Contest gates](kiro-contest-gates.md)
- The PreToolUse and PostToolUse hooks of the `showdown-balancer` and `contest-balance-preparer` agents: no receipt is cited here.

## Evidence that is not proof of firing

- **IDE contest gates:** the December 1 witness covers one isolated file-save hook. Native dispatch evidence for the separate contest-gate hooks and the IDE Post Task Execution hook planned in the [build log](../kiro-build-log.md) remains open.
- **Registration only:** on November 23, Kiro CLI 3.5.0 V3 `/hooks` listed `PreTaskExec` and `PostTaskExec`. This confirms the spelling, not a dispatch. [Contest gates](kiro-contest-gates.md)
- **Application-level mocks:** the Saloon tests send constructed payloads for all 14 phases. The live witness wrote one synthetic `PreTaskExecution` record. The guard and gate scripts were run by hand with piped JSON. These checks test decoding and decisions only. [Native presence vs synthetic](native-saloon-lifecycle.md#native-presence-vs-decodedsynthetic-coverage)
- **Negative observation:** `scripts/saloon-hooks.mjs` notes that standalone task-execution triggers did not dispatch in two observed `/spec` runs. Those runs predate the November 23 spelling check.

<a id="smallest-native-exercise-for-each-unobserved-trigger"></a>

## Reproduce native trigger checks

For each exercise, use a disposable checkout with an empty `.artifacts/night-shift-saloon/activity/` and the V3 engine: `kiro-cli chat --agent-engine v3 --no-interactive --trust-workspace "<prompt>"`. Then sort the activity records by `at` and record the phase, time and record ID. Exercising a trigger does not by itself prove it fired. Record the result only from the journal.

| Trigger | Exercise | Side effect to expect |
| --- | --- | --- |
| Stop, SessionEnd (verified above) | Prompt "Reply OK and use no tools." List the activity records after the process exits. | `contest-gates.json` Stop also runs the release checks when the stamp is stale |
| PostFileDelete | Ask Kiro to create, then delete, `.artifacts/saloon-native/delete-probe.txt` with its own file tools. A shell `rm` does not count. If the client has no delete tool, record that. | none |
| PreTaskExec, PostTaskExec | Add a scratch `.kiro/specs/trigger-probe/tasks.md` with one trivial task and run it through the native spec task runner (`/spec` in Kiro CLI). Look for `PreTaskExecution` and `PostTaskExecution` records, which are the journal's internal names. Delete the scratch spec afterwards. | `contest-gates.json` PostTaskExec runs the release checks. Each task uses credits |
| PreCompact, PostCompact | In an interactive V3 session, run the client's compaction command (`/compact`) once. | the `showdown-presenter` compaction scripts run if that agent is active |
