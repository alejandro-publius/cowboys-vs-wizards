# Three Kiro CLI demonstrations

Kiro CLI 3.8.2 ran these demonstrations on December 4, 2026. Each has its own receipt.

| Demonstration | Observed result | Evidence |
| --- | --- | --- |
| Independent review | A named reviewer ran the frozen Billy baseline gate. It returned `RED`, and the native stop hook accepted the review after matching its receipt. The gate checked the archived cohort. | [Reviewer receipt](reviewer.json) · [Frozen Billy audit](../billy-seat-audit/README.md) |
| Native save hook | Kiro saved a scratch change from one orb to two when an Outrider rides past a defender. `PostFileSave` marked all 10 recorded positions stale. Kiro restored the original line in a second save and all 10 positions passed again. | [Save receipts](save-hook.json) · [Hook source](../../../.kiro/hooks/check-outrider-gate.json) |
| Play through MCP | Kiro started Boot Hill once and won as the Cowboys on turn 9. The verifier replayed all 17 actions, checked each against the legal choices, and reached the same result on the bound engine. The demonstration used a fixed seed for repeatability. | [Duel proof](boot-hill.json) · [MCP tools](../../../.kiro/powers/orb-duel-review/showdown.mjs) |

The [screenshot walkthrough](https://alejandro-publius.github.io/cowboys-vs-wizards/demo-atlas/) includes the receipt excerpts and the playable screens. The game trial uses prepared demo saves and browser automation. First-time player feedback is tracked in [issue #20](https://github.com/alejandro-publius/cowboys-vs-wizards/issues/20).
