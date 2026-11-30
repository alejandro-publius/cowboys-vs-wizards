# Executable review of a Kiro spec

## Requirements

- SAC-1: WHEN every named check linked to each clause executes and passes, the reviewer SHALL receive the clause IDs, source locations, observed outcomes and a successful exit.
- SAC-2: WHEN a linked assertion fails, is skipped, is marked todo or never registers, or a clause has no linked check, the reviewer SHALL receive a nonzero exit.
- SAC-3: WHEN the selected spec is unknown, malformed or ambiguous, or a referenced test file fails outside a mapped assertion, the reviewer SHALL receive a nonzero exit.
