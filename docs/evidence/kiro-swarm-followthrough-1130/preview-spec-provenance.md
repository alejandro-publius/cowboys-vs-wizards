# Clash Log and CPU preview provenance

Kiro CLI 3.8.0 V3, Opus 5.5, audited the historical preview contracts on
November 30. The read-only review ran at
[732bf6a](https://github.com/alejandro-publius/cowboys-vs-wizards/commit/732bf6a63ef2d621f47dda56b147961ef769c77f).
The coordinator independently checked the Git timestamps and the original CPU receipt.

| Lane preview | Implementation | Specification |
| --- | --- | --- |
| Clash Log `?log=1` | Rachel’s commit [4fb0f88](https://github.com/alejandro-publius/cowboys-vs-wizards/commit/4fb0f88eeb5109d38db367f1fbcaf4c4fe8589ce), Nov 16, 21:25 PT. | The issue #44 receipt attributes the retrospective specification and property suite to Kiro CLI. Its commit `e138149` was recorded at 21:39 PT. |
| CPU difficulty `?cpu=easy\|normal\|hard` | The original receipt identifies Fable 5.2 in Rachel’s Claude Code session. Rachel’s commit `ece20ab` was recorded at 21:38 PT. | The issue #44 receipt describes Kiro’s work as parallel acceptance planning for issue #34. The spec was recorded in `e138149`. The visible commits do not establish spec-first implementation. |

The [issue #44 receipt](../kiro-preview-contracts.md) records six passing
Clash Log properties and two failures when a fault removed a simultaneous
hit. The [original CPU receipt](../cpu-difficulty.md) records 12 focused CPU
tests and eight browser replay steps passing on its historical candidate.
Additional browser and assistive-technology acceptance items in the preview
spec still lack a scoped historical receipt.

The former lane UI entry was removed in `132876a`. The review confirmed the
Showdown entry points have no imports of either lane preview. These receipts
describe historical lane work. No lane harness was rerun for this audit.
