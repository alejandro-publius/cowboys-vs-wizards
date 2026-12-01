# Kiro provenance index · November 30, 2026

Kiro CLI session `sess_6729cb62-c1f1-43de-80ae-e7fb0df13568` (requested model `claude-opus-5.5`) wrote this file on November 30, 2026, between about 19:31 and 19:40 PST. The task was K-099. It is pinned to `main` at `732bf6a63ef2d621f47dda56b147961ef769c77f` (merge of PR #251). This session read files and ran two offline verifiers. The coordinator linked this index from the build log and verified the follow-up receipts separately.

Each row names a native Kiro ID, the surface and version recorded in the receipt, who did the work, who checked it, and the Git blob of the cited file at the base commit. Git authorship does not identify the author: most commits, including Kiro work, are authored by `Alex` or `Codex`. Authors therefore come from receipt contents, as in the [public evidence pack](kiro-public-evidence/index.md#who-did-what).

## Build log review

These points describe [`docs/kiro-build-log.md`](../kiro-build-log.md) (blob `11523a407aea`, last changed in `4bdd86b`):

- The newest dated entry is November 22, 22:15 PST. Native receipts from November 23 to 29 are recorded only in evidence notes (rows W1, H1, S1 below).
- The log is not in date order. Four undated "November 20 ·" summaries come before "Project direction", and some November 19 entries follow November 20 entries. Headings switch between `##` and `###`.
- Workflow IDs appear in only some entries (`wf_beff7e5cc43679d8`, `wf_0caa098302291536`, `wf_7842c6f41bde684c`). Other entries say "Kiro CLI session" with no session ID or CLI version.
- Some entries mix personal confirmations and approvals into the work record. This index leaves them out.

## How a row is admitted

1. **Date.** The date is in America/Los_Angeles and comes from the receipt. UTC times are converted, so `2026-11-23T02:12Z` is November 22 PT. Without a timestamp, the row shows "≤" and the date of the commit that added the record.
2. **Native ID.** A row needs a workflow run `wf_…`, a session or subagent ID, or a Crew job and run ID. Notes without an ID are listed separately at the end.
3. **Surface and version** come from the receipt, never from `.kiro/` configuration.
4. **Check** separates a check this session ran on November 30, a check recorded by a coordinator, and no check.
5. **Pin** is the first 12 characters of `git rev-parse 732bf6a:<path>`, followed by the last commit that changed the file.
6. **Excluded:** Codex, Claude Code and Antigravity runs counted as Kiro work (they appear only as checkers), human playtest claims, design ratings, approvals and personal reflections.

## CLI Workflow runs

| ID | Date (PT) | Surface | Native ID | What ran, recorded outcome | Actual author | Check | Pin |
| --- | --- | --- | --- | --- | --- | --- | --- |
| W1 | 11-29 | Kiro CLI 3.7.1, recipe `card-summoning-circle` | `wf_acdce0513862f208`, parent `sess_5b923895-b760-48e4-9f36-72da9f684b6c` | All 4 steps completed and the CLI exited 0 on `c34b1815`. Bone Wall health 4→5 on 200 matched deals: Wizard wins 75→88 | Four `wf-coder` step sessions, `claude-opus-5.5` | Recorded: both record hashes (`c63067b2…`, `50bec37f…`) match an independent replay on macOS and Linux. The note does not name who ran it | [`receipt.json`](isolated-summoning-circle/receipt.json) `25f6ae703b22` @ `aa6d046` |
| W2 | ≤ 11-29 | Same recipe on `07e2b791` | `wf_337d054c2ef416b8`, session `sess_03655397-…`, author `sess_550a7125-…` | Failed at `author-proposal`. The PreToolUse hook refused success because there was no passing release stamp | `wf-coder` | Same receipt | Same as W1 |
| W3 | ≤ 11-22 | Kiro CLI, recipe `billy-seat-audit` | `wf_27f8bf0bb063c889` | The independent audit completed and all four commands exited 0. Kiro CLI `sess_80b77245-2802-4723-8ea0-d34651c4851e` recorded the original 100,000 duels | Kiro CLI recorder and workflow reviewer | Replay with `node scripts/billy-seat-audit.mjs --verify` (not run here) | [`README.md`](billy-seat-audit/README.md) `202d10163156` @ `ab38315` |
| W4 | ≤ 11-22 | Kiro CLI, recipe `night-shift-review` | `wf_3e26f2fcd93c25a1` | Kiro chose six one-number edits and the reviewer rejected all six. The run stopped at its attempt limit. No live card changed | `showdown-balancer` and the reviewer step | Recorded in the same note | Same as W3 |
| W5 | 11-22 | Kiro CLI 3.5.0, `night-shift-review` | `wf_87723b3404bba1fc` | The workflow still covers reset, preparation and proposal. The separate completed local run passed attempt 3 (Billy attack 2→1), and the fence blocked a write to `src/` | Kiro CLI workflow and local review | Recorded: `contest-balance.mjs verify --attempt 3` returned ok for the local run | [`kiro-contest-run.md`](kiro-contest-run.md) `095fbcbb6c5e` @ `4339361` |
| W6 | 11-22 | Native Kiro CLI, `claude-opus-5.5` | `wf_80aa97dac058694f` (failed, exit 1), `wf_ca086c54e37eac39` (failed), `wf_d5aad547ec014474` (arena, completed), `wf_2ce9a1d3d1df7891` (failed), `wf_a81a1969da647d72` (forge, completed) | Repair scout, Agent Arena and Card Forge runs | Workflow agents | A Kiro session audit on 11-23 found these IDs only in a hand-assembled record with no exported run log ([audit](kiro-native-sheriff-replay-audit.md)) | [`native-runs.json`](night-shift-repair/native-runs.json) `6fe13117fcbb` @ `e1e2d32` |
| W7 | 11-20 | Kiro CLI 3.5.0, `independent-release-review` | `wf_5fb9b905dc2ad28d`, `wf_3f3cc7a5856eef24`, parent `sess_98f1d7e4-a218-4879-b0f4-0b8e370efdee` | On `c529330`: Node 167/167 and six browser checks passed. Supplying the wrong SHA stopped the run with exit 3 | Reviewer step | Recorded in the note | [`showdown-native-release-workflow.md`](showdown-native-release-workflow.md) `d7f41cc9775e` @ `377afe9` |
| W8 | 11-20 | Kiro CLI, `night-shift-review` on a staged input | `wf_0756c413da3e189f`, steps `sess_589bad8d-…`, `sess_406a6f44-…`, `sess_805fed90-…` | Staged Sheriff health 3→4 was drafted and rejected, and `verify --rerun` returned ok. This tested the tooling and was not a balance finding | `wf-coder` and `wf-code-reviewer` | Recorded in the note | [`night-shift-native-showdown.md`](night-shift-native-showdown.md) `e83f953358f7` @ `6a464e0` |

## CLI subagent and hooks

| ID | Date (PT) | Surface | Native ID | What ran, recorded outcome | Actual author | Check | Pin |
| --- | --- | --- | --- | --- | --- | --- | --- |
| H1 | 11-29 | Kiro CLI 3.7.1 V3 subagent dispatch | Correction: parent `sess_b016c736-c5fe-41a1-9ed4-95fb503258e5`, child `c1ab3dcf-…`, order `dde868bb-…`. Clean: parent `sess_4ee84fef-7e85-4baf-aa5f-890fc9c719c7`, child `4adcc188-…`, order `912d4bf5-…` | The Stop hook blocked a review with no receipt. The same child then returned candidate `PASS`. The clean order returned baseline `RED` on its first turn | `showdown-evidence-reviewer` child | **Rerun 11-30 by this session:** `verify-return` exited 0 for both folders and printed the same claims | [`README.md`](native-reviewer-handoff/README.md) `26e5f1929708` @ `f07a00e` |

## Specs

| ID | Date (PT) | Surface | Native ID | What ran, recorded outcome | Actual author | Check | Pin |
| --- | --- | --- | --- | --- | --- | --- | --- |
| S1 | 11-29 | Kiro CLI 3.7.1, `claude-opus-5.5` | Session `a630ea9e-1778-4253-bbd8-dc6f8b2d04d6` | Wrote the `showdown-play-by-ear` spec, the duel control changes and a Chrome regression | Kiro | Recorded by Codex: the check failed on `d06c1d1` and passed 6/6 plus 8 first-match checks on the revised build | [`kiro-boot-hill-keyboard.json`](kiro-boot-hill-keyboard.json) `ca20c1d84699` @ `3c771b3`. Spec `f6a6415f590b` |
| S2 | 11-20 | Kiro IDE 1.4.178 Bug Fix flow | IDE session titled "Generate Showdown Bear Trap Combat Log Spec" (no ID recorded) | Produced `showdown-bear-trap-log/bugfix.md` and `.config.kiro` | Kiro IDE | Claude Code linked its clauses to tests on 11-25. That was not a Kiro run ([trace](kiro-bugfix-spec-trace.md)) | [`showdown-bear-trap.md`](showdown-bear-trap.md) `b487f32934de` @ `fcaa7e6`. Spec `b34c69c981f2` |

## ACP, Power and Crew

| ID | Date (PT) | Surface | Native ID | What ran, recorded outcome | Actual author | Check | Pin |
| --- | --- | --- | --- | --- | --- | --- | --- |
| A1 | 11-20 | Native Kiro CLI over ACP v3, with a synthetic client that approved only the installed replay tool | 80 trial records, each with its own session field | 0 target calls in 60 hint trials. 20/20 reveal replies matched. 12/12 snapshot matches, scored by a separate Fable session. No human took part | `showdown-duel-coach` profile | Counts are recorded in the file | [`trials.json`](showdown-replay-room/trials.json) `f7e2915ac2af` @ `a89752e` |
| P1 | 11-20, 08:38–08:43 | Kiro CLI 3.5.0, installed `orb-duel-review` Power 1.3.0, run in an empty directory | `sess_1ad3f289-6eaf-4a06-8744-7e24c48c89cc`, `sess_38b344e8-727c-4aed-ab65-3d524fc280de`, `sess_37925237-fc84-4188-abc3-b14d760c55dd` | A 23-action Boot Hill win. The receipt passed on the matching engine and went stale after a one-comment change to `rules.js` | Kiro CLI worker | **Not rerun 11-30.** The `inspect_showdown_receipt` call failed because this non-interactive session could not answer its permission request | [`showdown-installed-power.md`](showdown-installed-power.md) `8e6f664dd6e7` @ `e050956` |
| C1 | 11-20, 02:00 scheduled | Kiro Crew, Night Watch app | Job `62736a74`, run `9d81f577a1b2`, receipt `4195c6c07cda` | Succeeded with a steady result. 2,000 games per revision compared `4d52642` and `5421633`, which share the same rules blob | Night Watch app. Kiro CLI wrote the backend and Codex connected the scheduler ([summary](frontier-workflows.md)) | Recorded in the receipt | [`crew-scheduled-2026-11-20.json`](night-shift/crew-scheduled-2026-11-20.json) `80cba02e345d` @ `3bcdf92` |

## Recorded without a native ID (not indexed as receipts)

- Replay Room in Crew (gateway 0.12.2), 11-20. A screenshot shows the panel, but the note gives no job or session ID. [Note](showdown-replay-room.md) `ce10f53861ef`.
- Kiro CLI notes from 11-23: [release readiness](kiro-release-readiness.md) (agent `swarm-21-release-evidence-index`) and [referee triage](kiro-referee-disagreement-triage.md). Neither records a session ID.
- Power installation in PR #245 (Kiro CLI 3.5.0). It is cited by [frontier-kit-two-games.md](frontier-kit-two-games.md) and exists only on GitHub. It was not checked here. The November 29 Poker gate in that note was run by Codex through the Power's underlying CLI, not through Kiro.
- [Executable spec review](kiro-spec-acceptance.md) was run by Codex. Native dispatch remains open as K-003.
- This session's own hook receipts are in the Git-ignored `.artifacts/kiro-contest-usage/receipts.jsonl`, so they are not pinned.

## Verify this index

```sh
git rev-parse 732bf6a:docs/evidence/isolated-summoning-circle/receipt.json   # 25f6ae703b22…
git show 732bf6a:docs/evidence/isolated-summoning-circle/receipt.json | grep -c wf_acdce0513862f208
node scripts/native-review-handoff.mjs verify-return docs/evidence/native-reviewer-handoff/correction
node scripts/native-review-handoff.mjs verify-return docs/evidence/native-reviewer-handoff/clean
```

Repeat the first two commands for each pin and native ID above. Every ID should appear in its pinned blob.

## Pending

- Most runs have no per-step transcript in the repository. The W6 IDs are not linked to any exported run log.
- P1 has not been rerun against the current engine. PR #245 and the CI links have not been checked.
- Build log entries for November 23–30 have not been written, and the log does not yet link this index.


## Later November 30 receipts

- [Installed Orb Duel Review 1.7.0](showdown-installed-power/preflight-732bf6a.json) returned matching and stale verdicts in isolated native Kiro CLI profiles.
- [PR readiness workflow](kiro-swarm-accelerated-1130/pr-readiness.json) ran in Kiro CLI and compared an authenticated green snapshot with the requested head and a stale control.
- [Vim ACP bridge and bounded goal](kiro-swarm-followthrough-1130/README.md) records Opus 5.5 accessed from a real external editor and a native goal that turned a failing fixture into a passing one.
- [Current verification batch](kiro-to-ninety-1130/README.md) records Kiro IDE Focus and checkpoint restore, CLI cloud continuity, local memory, and the served build identity.
