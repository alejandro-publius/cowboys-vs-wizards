---
name: design-rules-text
description: Answer or clarify a Cowboys vs. Wizards Showdown rules question from prototypes/showdown/RULEBOOK.md and the engine, and keep every copy of the rules text in step (the rulebook, the rules desk index built by scripts/build-rules-desk.mjs, cards.csv and the referee freeze) when wording changes. Use when a designer asks what a rule says, finds the rulebook and engine disagreeing, wants a ruling clarified, or rewrites card or keyword text. Not for changing what a rule does (that is a gameplay change for Alex; test it with design-rules-properties).
license: MIT
compatibility: Run from the repository root with Node. --check modes write nothing; build-rules-desk.mjs without --check rewrites src/ui/rules-desk.data.json.
metadata:
  game: cowboys-vs-wizards
  area: rules
  version: "1"
---

# Rules text and rulings

The rulebook says: where it and `rules.js` disagree, the code is what runs and the page is wrong.
So a disagreement is either a rulebook fix (text) or a rules change (Alex's decision and an approved
spec). Say which before editing anything.

## Answer a rules question

1. Quote the rulebook line (sections: 2 cards, 3 setup, 4 turn, 5 attacking, 6 cover, 7 traps,
   8 gear and locations, 9 keywords, 10 rulings, 12 earning cards, 13 card text).
2. Confirm it in the engine: `src/game/showdown/rules.js` (`legalActions`, `applyAction`,
   `attackOf`), keyword and effect text in `src/game/showdown/cards.js`.
3. If neither settles it, say so. The `showdown-rules-lawyer` agent answers with exact source lines
   from the rulebook and the Night Shift requirements, and abstains when they do not settle a question.
   Example of an open question that became a ruling: empty-board Hellfire
   (`docs/evidence/showdown-hellfire-decision-packet.md`; Alex kept the current rule).

## Where the text lives

| Copy | Kept in step by | Check |
| --- | --- | --- |
| Rulebook | hand | read against the engine |
| Rules desk index `src/ui/rules-desk.data.json` | `scripts/build-rules-desk.mjs` quotes exact rulebook and NSB lines | `node scripts/build-rules-desk.mjs --check` |
| Keyword and effect text | `KEYWORDS`, `EFFECTS` in `src/game/showdown/cards.js` | printed on screen and in cards.csv |
| `prototypes/showdown/cards.csv` | `node prototypes/showdown/export-cards.mjs` | `git diff` after export |
| Referee freeze | `proof/referee/freeze.json` pins RULEBOOK.md and cards.csv | `node scripts/referee/legal-branches.mjs --limit 2` exits 2 on a mismatch |

At `66eac18`: "rules desk index ok: 21 clauses match their source lines";
`node --test tests/match/rules-desk.test.js` passed 15 tests.

## After a wording change

- Run `node scripts/build-rules-desk.mjs --check`. A quote must appear on exactly one line of its
  source; a reworded line makes the index stale until it is rebuilt.
- Regenerate cards.csv when keyword or effect text changes.
- Any rulebook or cards.csv edit breaks the referee freeze on purpose. Tell the referee owner; do
  not edit `proof/referee/`.
- Keyword and effect strings are engine source in `src/game/`; editing them needs an approved spec
  and changes the regression-case revision (design-report-regression).
- Section 13: a keyword always means the same thing; "arrives", "defeated" and "a fight" have fixed
  meanings; orbs, attack and card counts are written as digits.

Report the quoted lines, the engine evidence, every copy touched and each check's result.
