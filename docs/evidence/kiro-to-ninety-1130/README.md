# November 30 Kiro capability verification

The Opus 5.5 project swarm used separate checkouts at `732bf6a`.
Runtime experiments used disposable Showdown workspaces or isolated Kiro profiles.

| Check | Verified result |
| --- | --- |
| Global steering | Two fresh workspaces returned the test convention. The empty-profile control returned absent. [Receipt](global-steering.json) |
| Memory | The same native memory ID was created and read from two fresh sessions. A separate profile returned absent. Sync stayed off. [Receipt](memory-round-trip.json) |
| Cloud continuity | A second CLI process resumed the same Kiro cloud session by ID and returned the marker. The IDE displayed both turns. [Receipt](cloud-continuity.json) |
| IDE Focus, checkpoint and historical spec metadata | The Focus task read NSB-1 and NSB-2 from the pinned project spec and edited the fixture. Native Restore returned the file to its original bytes. The archived requirements-first IDE receipt records 34 task entries. [Receipt](native-ide-checks.json) |
| Official Registry | Pinned and installed Kiro’s Build a Power in an isolated profile. The native CLI loaded its Agent Plugins skill. The package audit distinguished the two Showdown manifest formats. [Receipt](registry-power.json) |
| Public build identity | A new independent signed-out request checked both HTML paths against GitHub CI’s digest for `0bb9ca3`. Final submission build selection is pending. [Receipt](public-pages-identity.json) |
| Session metrics | The project dashboard groups 13 native terminal runs in 12 sessions and sums per-turn metering. Identical input is deduplicated and separate resume turns remain visible. [Dashboard](session-metrics.md) · [Sanitized input](session-metrics-input.jsonl) |
| Kiroignore control | The V3 direct read returned a dummy file in both isolated workspaces. Protected direct reads remain unverified. [Receipt](ignore-control.json) |

The [pinned provenance index](../kiro-provenance-index-1130.md) links each audited
Kiro result to its evidence and records the author and reviewer.

## Pages test repair

The current-main deployment stopped at the scorecard test in a depth-one
checkout. Kiro repaired the fixture and ran all 1,463 checks successfully
in the same shallow layout. On the CI Node version, the coordinator
reproduced the failure first and then verified 17 passing focused tests.
[Repair receipt](pages-scorecard-recovery.json)
