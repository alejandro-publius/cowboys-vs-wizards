# Kiro maintenance checks on November 30

## Tracker actions verified from recorded runs

| Action | Result | Receipt |
| --- | --- | --- |
| A-008 Night Watch at 2 a.m. | The scheduler started job `62736a74` at 02:00:00 Pacific on November 20. Run `9d81f577a1b2` produced report `4195c6c07cda`. The installed dashboard later reloaded that same report and displayed 59.4% Cowboy wins and 57.1% first-player wins. | [Clock-time scheduler](night-shift/crew-scheduled-2026-11-20.json), [dashboard reload](nightwatch-authenticated-reload-4195c6c07cda.json) |
| A-021 persistent Crew Bot | Overnight Rival had standing goal `g9c63562f`, a dedicated thread and its own memory. Its scheduled check-in `c5ed075046d2` recalled the seed-3 claim and seed-70 reversal. The separate Daily Goal Reminder returned 409. | [Bot setup](../../experiments/showdown-dragon-strategy/rival-crew-receipt.json), [scheduled check-in](showdown-rival-checkin.md) |
| A-029 Agent Focus and Firebase | Native Agent Focus read both balance thresholds at `732bf6a` and restored the QA fixture. A Kiro CLI session loaded the Firebase Power and checked the staged Hosting directory through the Firebase MCP read tool. | [Focus receipt](kiro-to-ninety-1130/native-ide-checks.json), [Firebase preflight](kiro-firebase-hosting-preflight.json) |

The review used the original scheduler, IDE and Firebase receipts. The dashboard reload was an independent later check on the recorded report.

## CLI agent config validation

Kiro CLI 3.8.0 ran `kiro-cli agent validate --path <profile>` for all 24 tracked profiles from `f5e83b7`. All 24 passed. The validator refused malformed JSON, wrong field types and missing required names. It accepted an unknown top-level field.

The native upgrade found two legacy Wizard lesson profiles. Kiro upgraded disposable copies, validated both, and saw a no-op on the second upgrade. Prompts and tool lists stayed byte-equivalent as data. The migration adds a workspace-read permission rule, so the project retains the original profiles. Kiro CLI session `sess_578b1ab4-0b94-428f-b5e3-8b57698fe6d3`.

## Crew selective retry

Kiro Crew 0.13.1 fired two one-shot command jobs against the archived Boot Hill Cancel work order. The scheduled worker used the corrected probe and the same baseline and candidate builds as the local trial.

| Native job | Trigger at UTC | Result |
| --- | --- | --- |
| `4c30dff7` | 2026-12-01T05:50:42.633Z | The worker rejected both receipts after the DevTools connection closed with code 1006. |
| `5baa131d` | 2026-12-01T05:52:14.966Z | The worker rejected both receipts after the DevTools connection closed with code 1006. |

The second trial used Playwright's headless Chromium binary. Both jobs were removed from their disposable gateways. An agreed supervised and scheduled result remains pending. [Earlier native and local retry evidence](kiro-swarm-followthrough-1130/crew-selective-retry-review.json)
