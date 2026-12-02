# Kiro capability scorecard

On December 2 the scorecard found **110 verified entries out of 130** across ten categories. Workbook version 57 records the same totals. Of the remaining 20, ten have a defined player, device, submission or native-tool check, nine are optional, and Alex retired the lane trap. Each open row names its owner and the evidence that would close it. [Project register and closure evidence](../design/kiro-130-antigravity-handoff.md)

## Run the scorecard

```sh
node scripts/kiro-capability-register.mjs
node scripts/kiro-capability-register.mjs --json
node --test tests/game/kiro-capability-register.test.js
```

The text report lists the ten categories and the next proof for each outstanding entry. The JSON includes every ID with its baseline and current status. A consistent register exits 0. A failed integrity check exits 1, and an unrecognized command-line option exits 2. [Scorecard](../../scripts/kiro-capability-register.mjs) · [Tests](../../tests/game/kiro-capability-register.test.js)

## What earned credit

The script reads the 130 IDs directly from the version 53 appendix. That baseline had 108 verified entries. Two later closures have supporting files in the repository.

| ID | What changed | Evidence |
| --- | --- | --- |
| K-008 | The Hellfire rule, referee and regression test agree on eligible troops. | [Decision and proof](showdown-hellfire-decision-packet.md) |
| K-025 | A matching file save fired the native IDE hook. An unrelated save left the receipt unchanged. | [IDE witness](kiro-native-ide-hook-130.md) |

A new closure needs a verified status and a nonempty evidence file inside the repository. Duplicate or missing IDs, missing owners or next steps, and broken local proof links produce errors. The repository's Markdown check covers section anchors. Reviewing the underlying playtest, IDE session or approval remains a separate step.

## Native run

Kiro CLI 3.8.1 wrote the scorecard, its initial tests and the first version of this note from `0e9baa17dc40`. Its session `f2ba77e3-bd6f-4756-9cdd-88553c79bdc8` ended successfully. Codex ran the commands, added a regression for invalid closure evidence, and compared the computed result with the workbook. The controls include a missing ID, a duplicate ID, a missing file and a directory supplied as proof.

A second Kiro CLI session independently executed the final scorecard and the 12 focused checks. It returned 110 of 130, reproduced the ten required and nine optional next steps and the one retired row, and observed the expected usage error for an invalid option. Its native session ID is `sess_9df96f55-53a4-40df-8ce1-56ecba02a579`.

A third native Kiro session hardened proof-file validation. An empty document, a dangling link and a link outside the repository all leave the capability open. A link to nonempty evidence inside the repository still passes. All 14 focused checks passed. The session was `sess_07796f85-0ce1-4113-9f6f-273c1ad4b39e`.
