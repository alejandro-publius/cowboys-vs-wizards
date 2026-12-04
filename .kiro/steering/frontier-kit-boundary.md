---
inclusion: fileMatch
fileMatchPattern:
  - "packages/frontier-kit/**"
  - "src/review/paired-duel-kit.js"
  - "src/game/frontier-kit/**"
  - "experiments/boot-hill-poker/**"
  - "examples/frontier-kit-consumer/**"
  - "scripts/verify-poker-kit.mjs"
  - "scripts/stage-frontier-kit.mjs"
  - "scripts/verify-frontier-kit-download.mjs"
  - "tests/game/dec4-frontier-kit.test.js"
  - "tests/game/frontier-kit-*.test.js"
  - "tests/game/frontier-balance-gate.test.js"
  - "tests/game/frontier-field-mix.test.js"
---

# Frontier Kit boundary

Use when changing the shared kit, Boot Hill Poker or a caller of either. `packages/frontier-kit/` holds the shared paired-cohort code. Each game owns its rules.

- Neither game imports the other, and the kit imports neither game. The kit's runtime graph is `index.js` and `paired-cohort.js`, with no package or `node:` import and no DOM, storage, network or process use. Poker reaches only its own folder, the kit and `src/game/frontier-kit/seeded-rng.js`.
- `src/review/paired-duel-kit.js` re-exports the kit for older callers. Keep it a re-export of the kit's own bindings, never a copy.
- Both games deal from `src/game/frontier-kit/seeded-rng.js`, which the kit re-exports as `packages/frontier-kit/seeded-rng.js`. Changing it changes every recorded deal in both games, and it sits under `src/game/` (approved-spec rule in `goal.md`).
- A simulator joins the kit by playing one complete game as a pure function of seed, opener and rules version and returning the real `{winner, endTurn}`. A timeout or crash fails; it never becomes a win or a draw.
- Poker's balance result is descriptive: a share outside the Showdown band is reported, not a defect, and a pass is not a fairness claim.
- The packed `frontier-kit-0.1.0.tgz` must install offline, play the Switchyard Draft consumer and repack identically.

Checks: `node --test tests/game/dec4-frontier-kit.test.js`; `node scripts/verify-poker-kit.mjs`; `node --test experiments/boot-hill-poker/*.test.mjs`; `node --test tests/game/frontier-kit-package.test.js` for packaging.

Sources: [kit README](../../packages/frontier-kit/README.md) · [kit API](../../packages/frontier-kit/API.md) · [package workflow](../../.github/workflows/frontier-kit-package.yml) · [Poker balance gate workflow](../../.github/workflows/balance-gate-demo.yml) · [scorecard frontier-kit row](../../docs/SCORECARD.md#targets-and-accepted-evidence)
