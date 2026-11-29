# Native Kiro adoption for Showdown

## Purpose

Use Kiro to reproduce, build and independently review a player-visible Showdown change. The first complete example takes one illustrated duel effect from an executable rule to a clip with the observed orb result. A judge should be able to replay the result from one build and seed.

The project already has engine checks, dedicated agents, steering, workflow recipes and Powers. This spec adds native evidence for open trials and connects existing capabilities to a real change. The release baseline examined for this spec is `efe72344783941281a3de5157fab1a440ce16814`. The installed Mac CLI reported `3.5.0` on November 27. Use a verified V3 harness at 3.6.0 or later for the new stop and guided-compaction trials.

## Requirements

- KNA-01 When a native run starts, the review workflow SHALL record the harness, version, model when observable, requested and actual build SHA, task ID and the fixture seed. A mismatched build yields a refused result before evidence is accepted.
- KNA-02 When the designated Billy reviewer returns a verdict in a V3 session with `SubagentStop` support, the hook SHALL bind the child session, agent and stated build to the requested claim and the child's own receipt. An absent or mismatched receipt requests one follow-up. A matching receipt returns directly. Preserve the ordinary project Stop hook.
- KNA-03 When a bounded read-only MCP fixture requests a tool call, the V3 hook trial SHALL prove that a `PreToolUse` rewrite reached the fixture and that a `PermissionRequest` answer applied to one call. A second call receives its own decision. An independent deny takes precedence.
- KNA-04 When a workflow stage presents a Showdown render result, the next independent stage SHALL consume the prior step's evidence artifact, validate its build, fixture, action and digest, and reject the wrong build even when the clip plays. Reuse the existing release-review workflow and preview harness.
- KNA-05 When a Crew conductor trial receives one stale worker result, it SHALL reassign that item alone, retain the valid result, and return both intended commit identities with the measured verdicts. The ledger records the initial result, reassignment and corrected result.
- KNA-06 After the supervised Crew trial passes, one scheduled run SHALL use the same revisions and inputs, report its actual trigger time and run identity, and agree on the measured outcomes. The one-run trial ends after its evidence is collected.
- KNA-07 When a fresh checkout is reopened inside Kiro IDE's Dev Container, the reviewer SHALL execute the two Billy gate arms and record exit 2 for the historical baseline and exit 0 for the proposal, with the container build identity and console evidence.
- KNA-08 When the tracked balance spec is opened in the Kiro VS Code extension, the extension session SHALL recover both thresholds from the exact revision. NSB-1 is the inclusive 45–55% faction band. NSB-2 limits growth in opening-seat skew to one percentage point.
- KNA-09 When the trial issues a guided `/compact` with the current build, unresolved empty-board Hellfire question and exact next referee command, the resumed V3 session SHALL preserve all three verbatim in the material evidence and keep the ruling open.
- KNA-10 When one bounded `/goal` starts from a reproducible failing check, it SHALL stop after the failing case, one reviewed change and the relevant passing checks are recorded. The receipt records usage only if the native surface reports it.
- KNA-11 When a specialized art or rules task starts, its Kiro agent SHALL receive the applicable repo steering and pinned Power or tool instructions. Verify an actual activation on a matching task and a control on an unrelated one. An installed package is recorded separately from a tool or skill activated at runtime.
- KNA-12 When an art clip is offered as gameplay evidence, the renderer SHALL use the ordinary engine action and contact sequence. Record source card, target, expected and observed orbs, frame of contact, build, named render route and decoded media result. Tie governing rules to existing property checks or a named regression case. Record art review as a separate outcome.
- KNA-13 When the Dragon onboarding study runs, record five first-time participants on the same build. The study SHALL pass only if at least four find a scouting choice within 60 seconds unaided and can explain free scouting and five real hunt wins. Use the existing participant protocol and retain individual timings.
- KNA-14 When the workbook or submission claims an adoption goal is complete, the report SHALL link an independently checkable native receipt with date, build, outcome and an identified reviewer. Count automation, render checks and human findings according to their own evidence. Keep completed G08, G09 and G11 receipts available as baseline controls.

## Workbook mapping

| Goal | Requirement | Starting evidence |
| --- | --- | --- |
| G01 · Child stop referee | KNA-02 | Opt-in configuration and offline guard checks. Previous dispatch attempt did not prove native worker follow-up. |
| G02 · Night Watch conductor | KNA-05 | Earlier Crew gateway and scheduled Night Watch exist. Selective conductor reassignment remains open. |
| G03 · Single scheduled run | KNA-06 | Existing Night Watch schedule provides a baseline for the new input pair. |
| G04 · Judge container | KNA-07 | Hosted Linux logged both arms on `c5864749`. Interactive Kiro IDE container evidence remains open. |
| G05 · VS Code | KNA-08 | The tracked spec contains both thresholds. The extension trial is pending. |
| G06 · Guided compaction | KNA-09 | Earlier compaction and resume are separate receipts. Guided compaction on the named question is pending. |
| G07 · Bounded goal | KNA-10 | Pick one current red test after the compaction trial. |
| G08 · Billy balance contract | KNA-14 | Existing audit and frozen-engine controls. |
| G09 · Native task hook | KNA-14 | Stale-stamp refusal and passing control already recorded. |
| G10 · Find and recruit Dragon | KNA-13 | Automated scaffolding and protocol. Human participants remain pending. |
| G11 · Wanted handoff | KNA-14 | Browser evidence in PR #239. |

The older capability tracker is broader than these 11 trials. Its totals include prior missions and scopes. Keep distinct denominators for Showdown capability coverage, source use and completed actions. [Kiro Resource Progress](https://chatgpt.com/library?file_id=libfile_fde3_f-53b84fb60ab481919c1b39eb82e00a9a_c938da7bdb20819184c509fd2d482d25&account_id=personal) · [Kiro Integration Goals](https://chatgpt.com/library?file_id=libfile_fde3_f-96d6afc8dc548191910c30fc52fab8b7_c938da7bdb20819184c509fd2d482d25&account_id=personal)
