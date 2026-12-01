# Kiro preflight checks for Showdown

Kiro CLI 3.8.0 with Claude Opus 5.5 authored four local checks in independent checkouts from `6696b4a`. The checks were reviewed and verified together in the integration checkout. The register also records two previously completed workflows with existing receipts. This pass used fixed positions and synthetic controls. The archived 1,000-game replay predates this pass.

| Register | Capability | Verified result |
| --- | --- | --- |
| K-117 | [Showdown update proposals](../design/showdown-update-proposals.md) | Regenerated the Rail Yard report byte for byte. It covers a region, outlaw, card and attack, and traces possible effects on 11 current cards across troops, spells and traps. [Report](showdown-rail-yard-proposal.md) |
| K-118 | [Replay verification for balance receipts](../../scripts/balance-evidence.mjs) | The earlier native Kiro run replayed all 1,000 games from `f5e83b7`. It rejected a modified outcome whose regenerated hashes passed the static check. [Archived receipt](kiro-cli-balance-canary-f5e83b7.json) |
| K-119 | [Native Kiro agent profile preflight](../../scripts/check-kiro-agent-profiles.mjs) | Kiro validated 24 of 24 tracked profiles in the integration checkout. Malformed JSON, mismatched or duplicate IDs and an unavailable CLI failed in controls. |
| K-120 | [Attack cue preflight](../../scripts/check-showdown-attack-cues.mjs) | Five fixed combat cases agreed with engine events. Four injected failures were caught, covering cover, early orb updates, Hex and the wrong cue source. An artist can use the result alongside a visual playback review. |
| K-121 | [Seeded player-report regression](../../scripts/check-showdown-regression-case.mjs) | The pinned Sheriff case reproduced through the shipped match session. Wrong outcome, stale rules revision, illegal move and hidden-hand assertions were rejected. The case output uses public state and hand counts. |
| K-122 | [Proposal approval check](../../scripts/review-showdown-update.mjs) | A synthetic decision matched the Rail Yard draft, including after JSON reformatting. Edits to the draft or referenced evidence and decisions marked pending or declined were rejected. The check reads a supplied decision record and grants no deployment permission. |

Run the checks from the repository root. The profile check requires `kiro-cli` on the path. The other commands run in Node.

```sh
node scripts/check-kiro-agent-profiles.mjs
node scripts/check-showdown-attack-cues.mjs
node scripts/check-showdown-regression-case.mjs --demo
node scripts/review-showdown-update.mjs report tasks/showdown-updates/rail-yard.json
```

For a player report, get the rules fingerprint with `--revision` and pass a case with `--case <file.json>`. The script includes the demo's full case shape. Record the shipped practice seed, public move choices and the outcome to check. If a choice is ambiguous, the check stops at that step.

| New check | Native Kiro session |
| --- | --- |
| Agent profiles | `sess_91881e11-8f0c-4856-90d6-b9764c4379f0` |
| Attack cues | `sess_6d25ea73-60b4-4292-8197-22f7963c3b62` |
| Player reports | `sess_a1e481b0-dd37-4d32-96c4-a21c481e3548` |
| Proposal approval | `sess_fa263632-beef-462e-bbf3-fc4f73408e09` |
