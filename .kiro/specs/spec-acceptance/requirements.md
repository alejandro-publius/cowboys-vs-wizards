# Executable review of a Kiro spec

## Requirements

- SAC-1: WHEN every named check linked to each clause executes and passes, the reviewer SHALL receive the clause IDs, source locations, observed outcomes and a successful exit.
- SAC-2: WHEN a linked assertion fails, is skipped, is marked todo or never registers, or a clause has no linked check, the reviewer SHALL receive a nonzero exit.
- SAC-3: WHEN the selected spec is unknown, malformed or ambiguous, or a referenced test file fails outside a mapped assertion, the reviewer SHALL receive a nonzero exit.
- SAC-4: WHEN the review root is the top level of a Git work tree, the reviewer SHALL receive a revision field with the HEAD commit and the SHA-256 of the bytes on disk of the spec requirements file and of every linked test file; WHEN the root is not a Git work tree and no expected commit is named, the reviewer SHALL receive the report without a revision field and with unchanged results.
- SAC-5: WHEN the reviewer names an expected commit with --expect-sha, IF the value is invalid THEN the reviewer SHALL receive exit 2. IF the commit or Git work tree is unavailable, HEAD differs, a hashed input differs from its committed bytes, or Git reports a changed, deleted, staged, or untracked nonignored path before or after testing, THEN the reviewer SHALL receive a nonzero exit with a revision issue naming the cause. The reviewer SHALL also receive a revision issue if HEAD or a hashed input changes while tests run.
