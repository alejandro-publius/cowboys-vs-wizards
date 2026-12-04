---
inclusion: fileMatch
fileMatchPattern:
  - "proof/replays/**"
  - "src/game/showdown/portable-replay.js"
  - "src/game/showdown/replay-schema.js"
  - "src/ui/billy-replay.data.js"
  - "apps/replay-inspector/**"
  - "scripts/showdown-replay.mjs"
  - "scripts/showdown-replay-engines.mjs"
  - "scripts/billy-replay-engine.mjs"
  - "scripts/record-billy-replay.mjs"
  - "scripts/verify-billy-replay.mjs"
  - "scripts/check-showdown-regression-case.mjs"
  - "scripts/browser-showdown-practice.mjs"
---

# Deterministic replays

Use when recording, comparing or repairing a Showdown replay, a player-report regression case or a practice-deal receipt.

- A replay is data: a ruleset identity (full 40-hex commit plus variant), a setup (seed, deck IDs, options) and the accepted actions. Artifact data never chooses a module, URL, patch or revision to run. The trusted mapping in `scripts/showdown-replay-engines.mjs` does.
- Compare public information only: events reduced to the contract's public fields and one seat's view. A fixture or expectation never holds a hidden hand, face-down trap or deck order.
- Keep a divergence with `--minimize`, save the pair, then prove it: `grep` the comparison for the first-divergence index and kind, and `cmp` a second minimization against the saved bytes. Matching streams are not a regression; `--minimize` then exits 1 with `no-divergence`.
- Turn a player report into a case for `scripts/check-showdown-regression-case.mjs`. The case pins the rules revision (`--revision` prints the current one), a canonical practice deal and the reporter's public moves. Exit 0 reproduces, 1 is a live mismatch or wrong report, 2 rejects the case. After a rules change a pinned case exits 2 until someone re-checks the report and re-pins it. Record the player-facing reason and the check (DSC-5).
- Practice deals are exactly `?practice=0` and `?practice=60`; `?seed=N` fixes Camp duels. The practice workflow's join accepts one seed-0 and one seed-60 receipt of the same build and refuses duplicate, swapped, relabelled, missing and stale ones.
- Pinned engines are rebuilt from Git objects. When those objects are missing, fetch the commits `.github/workflows/ci.yml` fetches or report the check as blocked. Never re-record a fixture to make a comparison pass.

Checks: `node scripts/showdown-replay.mjs --billy`; `node scripts/check-showdown-regression-case.mjs --case <case.json>`; `node scripts/verify-billy-replay.mjs`.

Sources: [replay README and schema](../../proof/replays/README.md) · [practice replay workflow](../workflows/showdown-practice-replay.workflow.json) · [seat audit workflow](../workflows/billy-seat-audit.workflow.json) · [regression case runner](../../scripts/check-showdown-regression-case.mjs)
