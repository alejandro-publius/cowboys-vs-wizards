---
inclusion: fileMatch
fileMatchPattern:
  - "tests/game/*fast-check*.test.js"
  - "tests/game/*.property.test.js"
  - "tests/game/dec4-showdown-properties.test.js"
  - "tests/game/showdown-properties.test.js"
  - "tests/helpers/dec4-prop-harness.js"
  - "tests/helpers/boundary-properties/showdown/**"
  - "scripts/showdown-dec4-properties.mjs"
  - "scripts/run-dec4-property-suite.mjs"
  - "scripts/contest-gate-properties.mjs"
  - "reports/properties/**"
  - ".kiro/specs/dec4-hundred-properties/**"
---

# Property tests

Use when adding or changing a fast-check property, its harness or the property receipt.

- One property checks one requirement and cites its ID in its own test title (`PROP-001` to `PROP-085`, the 20 rulebook properties, `G1` to `G4`).
- Build every case from the real engine's `legalActions`, so a shrunk case is still a legal game, and quote the rule text the property checks. Assert the engine's own bounds, such as its turn cap, not a target from a brief.
- Each property has its own seed derived from the base seed and its ID (`propSeed` in `tests/helpers/dec4-prop-harness.js`). Record `numRuns` and the seed, and keep a real failing seed with its shrunk input beside the fix (`build-evidence.md`).
- Regenerate `reports/properties/latest.json` (`cvw-property-receipt/1`) from a clean checkout with `node scripts/run-dec4-property-suite.mjs`; never edit it by hand. It counts once per ID, and only `passed` entries with at least one run from a test file that imports fast-check. Property names found in test files never count.
- Saving a Showdown rules or card file runs G1–G4 through the `contest-gates.json` hook. `release` runs them at the fixed seed and writes the stamp.

Checks: `node --test <changed property file>`; `node scripts/showdown-dec4-properties.mjs --report .artifacts/showdown-properties.json` for the rulebook properties alone (without a path, `--report` overwrites the tracked 105-property receipt); `node scripts/contest-release-gate.mjs fast`. These need the `fast-check` dev dependency from `npm ci`.

Sources: [property requirements](../specs/dec4-hundred-properties/requirements.md) · [receipt contract](../../docs/SCORECARD.md#report-contracts) · [suite runner](../../scripts/run-dec4-property-suite.mjs) · [release gate hooks](../hooks/contest-gates.json)
