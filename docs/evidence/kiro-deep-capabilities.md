# December 1 Showdown development checks

Six parallel Kiro CLI 3.8.0 jobs used Claude Opus 5.5 in separate checkouts from `1065501`. Kiro authored the scripts, review Skill, Power tutorial, and Hellfire packet. Codex integrated the files, tightened input handling in the two proposal tools, and repeated their main checks.

| Job | Native Kiro session | Observed result |
| --- | --- | --- |
| Proposal silhouettes | `sess_e2535e0b-35a7-4b36-84ef-7b4472439175` | With the Gravedigger draft and the existing Wizard as a stand-in, the rendered gate passed at both board sizes. Wizard overlaps Bone Wall by 20% desktop and 19% phone, and Dynamiter by 55% and 60%. A self-comparison exited 2. A planted equal mask failed at both sizes. [Roster pass and draft context](showdown-roster-silhouettes.md) |
| Weekly developer queue | `sess_2b723361-e35b-4e34-bab9-84938a6c56de` | Rail Yard starts in **awaiting decision**. A synthetic approval matched the draft, a changed title made that fingerprint stale, and malformed JSON appeared as invalid. The queue returned `deployPermission: false` for the matching approval control. [Queue instructions](../design/showdown-update-proposals.md#pick-up-the-next-draft) |
| Balance Gate Power | `sess_90c7cdf7-deef-43c6-9301-fb2823ff2492` | The native CLI installed and updated the Power in a disposable profile. The tutorial ran from a separate designer folder through the real Frontier Kit CLI. The accept case exited 0, faction and seat rejects exited 2, and three malformed cases exited 1. The profile was signed out, so authenticated activation remains open. [Power tutorial](../../.kiro/powers/balance-gate/POWER.md) |
| Review Skill | `sess_741e9f1d-b70d-4e50-8e87-f4a6734b6a09` | Native sessions `sess_b312df81-25cc-4e86-b104-2a32a9d5ce73` and `sess_dca23f69-963f-45e1-adcd-101113d9d44c` loaded `showdown-update-review` for proposal review. The unrelated control `sess_a1b601ac-7a90-4886-b7a1-cb93767de5cd` completed without loading it. [Skill](../../.kiro/skills/showdown-update-review/SKILL.md) |
| Listen replay check | `sess_f2601436-0d7c-4233-8087-ea62bb1ffdfb` | Kiro and Codex observed 35 passing browser assertions at desktop and phone sizes, including missing Web Speech and private hotseat handoffs. Three planted faults failed at the expected checks. The harness records Web Speech calls. Physical-device testing and a human play-by-ear run remain open. [Reusable browser check](../../scripts/check-showdown-listen-replay.mjs) |
| Hellfire ruling | `sess_010c0c52-3d44-48e6-b2e4-8135731a99e3` | Six focused tests reproduced and bounded the seed-109 engine/referee disagreement. The packet documents both rulings and their effects across Trail and Even Fight. The design-owner ruling remains open. [Decision packet](showdown-hellfire-decision-packet.md) |

The silhouette verdict applies to mechanical separation between the rendered stand-in and the named comparisons. Gravedigger still needs its own implemented asset and a visual review. The proposed Rail Yard changes still need a design decision. The checks used fixed fixtures and controls without a new large Showdown simulation.

## Reproduce the checks

```sh
node scripts/review-showdown-update.mjs report tasks/showdown-updates/rail-yard.json
node scripts/showdown-update-queue.mjs tasks/showdown-updates --format md
node scripts/check-showdown-proposal-silhouettes.mjs --proposal draft.json --candidate candidate-troop-id
node --test tests/game/referee-legal-branches.test.js tests/game/card-specs.test.js tests/game/showdown-catalog-fast-check.test.js
npm run build -- --diorama --contest
node scripts/check-showdown-listen-replay.mjs dist/cowboys-vs-wizards-showdown-3d.html --playwright /absolute/path/to/playwright/index.mjs
```

The workbook rose from 100 of 122 to 108 of 130 verified. Five new entries cover the checks closed in this batch. Three record earlier verified work on silhouette-aware proposals, the Listen implementation, and the Lantern Race Frontier Kit example. The Hellfire reproduction advances an existing open row.
