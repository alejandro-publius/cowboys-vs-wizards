# Kiro capability checks

Verified November 30, 2026 Pacific on Kiro CLI 3.8.0 V3. The fixture and asset reviews used Opus 5.5 against `732bf6a`.

| Rows | Verified result | Evidence |
| --- | --- | --- |
| K-026, A-063 | A native pre-tool hook changed the fixture label from `rewrite-before` to `rewrite-after`. The server and post-tool hook both received the effective value. A separate permission trial allowed one call, then two hooks disagreed about the next call. The deny won, and the server never received that input. | [Hook and server records](tool-hooks.json) |
| K-043, K-091, A-063 | The installed Orb Duel Review 1.7.0 Power inspected six character GLBs. Their direct Git blob hashes, byte counts, GLB headers and inventory counts matched. A fresh session on the same checkout and profile read only the license and loaded no Power tool. | [Inventory and activation control](installed-power-asset-inventory.json) |
| K-016, K-024 | The earlier native PreCompact and PostCompact dispatches are recorded separately. The follow-up session quoted the restored hold on the Hellfire referee command and stopped without calling a tool. | [Guardrail resume and prior dispatch links](compaction-guardrail.json) |
| K-053 | The native bounded repeat first rejected a draft that called Billy a Wizard. Its author corrected the draft to match the card. An independent reviewer approved the second round and the workflow stopped. | [Rejection, revision and approval](lore-review-repeat.json) |
| K-063 | Two low-effort and two high-effort Opus 5.5 runs read the same five Billy card fields. The CLI reported the selected effort in each run, and all four answers matched. The receipt includes observed wall times for this one concurrent workload. | [Effort controls](effort-controls.json) |
| K-065 | The interactive `/context` command opened the context-window panel and showed 2% used for the scoped checkout. | [Native panel receipt](context-panel.json) |

The hook test used an echo-only MCP server in an isolated checkout. Asset structure work measured the six source GLBs. Motion quality, source rights and owner approval remain separate. The lore fixture changed only its draft and verdict. No game rule, shipped card or asset changed.
