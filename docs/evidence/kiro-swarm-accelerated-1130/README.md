# Kiro swarm closeout

Verified November 30, 2026 Pacific.

| Tracker row | Verified result | Receipt |
| --- | --- | --- |
| K-028 | A native Kiro shell tool read one disposable Showdown fixture. The runtime reported an active macOS Seatbelt sandbox with a blocked network mode. | [Sandbox and tool result](sandbox-read.json) |
| K-055 | The new native PR-readiness workflow returned READY on PR #262’s matching green head. The same green snapshot with a different expected SHA returned HOLD. A separate draft PR was also held by the verifier. READY routes the result to human review. | [Native workflow cases](pr-readiness.json) |
| K-060 | The native CLI reported Auto as its selected model and returned all five expected fields from the Billy card spec. | [Selected Auto mode](auto-selection.json) |
| K-078 | The archived native Crew one-shot started on its scheduled clock time and succeeded in 22.2 seconds. The fresh review verified the scheduled job and run identifiers. The separate Daily Goal Reminder remains unresolved. | [Archived check-in verification](crew-checkin-verification.json) |
| A-054 | Recomputed 14 scorecard rows on `1dd92a1`. The checkbox audit mapped 207 of 342 open boxes to explicit requirement IDs with named test files. The unlinked tasks and unmet scorecard targets remain visible. | [Scorecard and checkbox reconciliation](scorecard-reconciliation.json) |

The [PR-readiness recipe](../../../.kiro/workflows/kiro-pr-readiness.workflow.json) consumes the local order shape preserved in the two receipts. The [verifier](../../../scripts/kiro-pr-readiness.mjs) emits a machine-readable verdict. GitHub supplied the authenticated check snapshots, and the expected SHA was pinned independently for each case.

The configured hook count and the native dispatch count have separate denominators. The card-specific trace still has 442 linked clauses out of 443, with empty-board Hellfire open. The [ignore fixture](ignore-boundary-probe.json) remains open because both protected arms returned the synthetic marker. The probe used disposable content.
