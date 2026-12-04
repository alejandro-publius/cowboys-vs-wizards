---
inclusion: fileMatch
fileMatchPattern:
  - ".kiro/specs/duel-card-pipeline/**"
  - ".kiro/specs/card-*/**"
  - "scripts/sync-card-specs.mjs"
  - "scripts/check-card-specs.sh"
  - "src/game/card-specs.generated.js"
  - "tests/game/card-specs.test.js"
---

# Card spec validation

Use when adding, editing or registering card data. How to read a card's balance result is in `card-balance-review.md`.

- One JSON spec per card in `.kiro/specs/duel-card-pipeline/cards/` is the source (R1). `scripts/sync-card-specs.mjs` validates every spec and writes `src/game/card-specs.generated.js`. It writes nothing when any spec is invalid.
- Every spec has a `showdown` block. A troop's block holds `rarity`, `tag` and `keys`; any other kind's holds `rarity` and `effect`. Keyword and effect IDs must already exist in `src/game/showdown/cards.js`.
- Add a new card with `"showdownOnly": true` and an order no other card on its side uses. The compiler still requires the cards without that flag to total 12 copies per side, and it rejects a repeated order.
- Saving a card spec runs `sh scripts/check-card-specs.sh` through the `sync-duel-card-specs.json` hook (R4). Read `.artifacts/kiro/card-save-hook.txt` for each command's exit status instead of assuming the hook ran. A card save also triggers the Sheriff's Ledger check (`generated-content.md`).
- A per-card spec under `.kiro/specs/card-<side>-<name>/` records what the shipped engine does and lists the files it was read from. Keep each `CARD-…` clause tied to those sources and to a test whose title cites it.
- Try a stat proposal in the `card-summoning-circle` workflow's temporary catalog. Do not edit a shipped spec to test an idea (R5).

Checks: `sh scripts/check-card-specs.sh` (regenerates, runs `--check`, then `node --test tests/game/card-specs.test.js`, which needs `npm ci`); `node scripts/trace.mjs --require CARD-` after a per-card spec edit.

Sources: [pipeline requirements R1–R5](../specs/duel-card-pipeline/requirements.md) · [compiler](../../scripts/sync-card-specs.mjs) · [review workflow](../workflows/card-summoning-circle.workflow.json) · [save hook](../hooks/sync-duel-card-specs.json)
