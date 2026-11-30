# Executable spec review

The Nov 26 competitive scorecard credited GOLEM for running assertions derived from its specs. Showdown's trace index already identifies the named tests that cite a clause. The new reviewer runs those files and matches the test runner's observations to each declaration. The project author still decides whether the assertion fully expresses the requirement.

Codex exercised the verifier on the Mac checkout at `58211c2` on November 29. Each row can be repeated with `node scripts/spec-acceptance.mjs SPEC`.

| Spec | Clauses with passing checks | Exit |
| --- | ---: | ---: |
| beginner-seat-privacy | 4/4 | 0 |
| showdown-bounty-pipeline | 8/8 | 0 |
| deck-builder-readability | 0/24 | 1 |
| spec-acceptance | 3/3 | 0 |

The deck-builder criteria call for real Chrome measurements. The trace index found no named tests linked to these 24 clauses. This run measures the available evidence and does not establish whether the UI meets those criteria.

With `KIRO_REVIEW_SPEC=deck-builder-readability`, the existing PreToolUse command exited 2 on a success handoff and 0 on an error handoff when fed the two hook payloads locally. The regression controls also exercised an assertion failure, runtime skip, todo, missing registration, missing link and an unrelated failure in a referenced file. Native Kiro dispatch and a per-task IDE receipt remain open in resource K-003.
