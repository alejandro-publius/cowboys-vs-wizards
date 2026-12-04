---
inclusion: fileMatch
fileMatchPattern:
  - "src/ui/rules-desk.data.json"
  - "scripts/build-rules-desk.mjs"
  - "tests/match/rules-desk.test.js"
  - "src/ui/sheriffs-ledger.data.js"
  - "scripts/build-sheriffs-ledger.mjs"
  - "prototypes/showdown/RULEBOOK.md"
  - "prototypes/showdown/art.js"
  - "prototypes/showdown/ART-DIRECTION.md"
---

# Generated player content

Use when a player-facing file is built from other sources. Edit the source, regenerate, then run the check. Never patch the output by hand.

| Output | Built from | Regenerate | Check |
| --- | --- | --- | --- |
| `src/ui/rules-desk.data.json` | quoted lines of `prototypes/showdown/RULEBOOK.md` and the Night Shift balance requirements | `node scripts/build-rules-desk.mjs` | `node scripts/build-rules-desk.mjs --check`; `node --test tests/match/rules-desk.test.js` |
| `src/ui/sheriffs-ledger.data.js` | card catalog, starter decks, `docs/evidence/night-shift/receipt.json`, sealed Night Shift bundles | `node scripts/build-sheriffs-ledger.mjs` | `node scripts/build-sheriffs-ledger.mjs --check` |
| `prototypes/showdown/ART-DIRECTION.md` | `prototypes/showdown/art.js` | `node prototypes/showdown/export-art.mjs` | `git diff prototypes/showdown/ART-DIRECTION.md` |

- The rules desk finds each clause by its literal quote, which must appear on exactly one line of its source. Rewording the rulebook can make a citation stale while the rule stays the same. The quote is the authority. The answer text is only a player summary.
- The Sheriff's Ledger keeps per-card counts only from a run with the same mode, commit and seed range. The default receipt has no per-card counts. It shows sealed review bundles with their verdicts and applies nothing.
- The `check-sheriffs-ledger.json` hook runs the ledger check when a card spec, the Night Shift receipt, a Night Watch Showdown report or the ledger source is saved. When it reports a stale payload, regenerate it from the changed input.

Sources: [rules desk builder](../../scripts/build-rules-desk.mjs) · [ledger builder](../../scripts/build-sheriffs-ledger.mjs) · [ledger hook](../hooks/check-sheriffs-ledger.json) · [router art row](../../docs/AGENT-ROUTER.md)
