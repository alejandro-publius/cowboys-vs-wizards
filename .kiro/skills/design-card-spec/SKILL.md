---
name: design-card-spec
description: Write or audit a per-card Cowboys vs. Wizards Showdown requirements spec (.kiro/specs/card-<type>/ with CARD-<SIDE>-<NAME>-NN clauses) that states the card's current engine behaviour as testable sentences, then trace each clause to a named test with scripts/trace.mjs. Use when a designer wants a card's real behaviour written down, asks which of a card's rules are untested, or a card has no spec folder yet (wizard-golden-ward at 66eac18). Not for checking a whole spec's tests pass (use spec-acceptance).
license: MIT
compatibility: Run from the repository root with Node. scripts/trace.mjs reads specs and tests and writes nothing.
metadata:
  game: cowboys-vs-wizards
  area: content
  version: "1"
---

# Per-card requirements spec

29 of the 30 catalog cards have a folder `.kiro/specs/card-<type>/` with `requirements.md`,
`design.md` and `tasks.md`. Model: `.kiro/specs/card-cowboy-sheriff/`. At `66eac18`
`wizard-golden-ward` has none; its behaviour is tested in `tests/game/showdown-golden-ward.test.js`.

## Write the clauses

- Sources first: the card JSON, `src/game/card-specs.generated.js`, `src/game/showdown/cards.js`,
  `rules.js`, `progress.js`, `trail.js` and `presenter.js`, plus the rulebook sections it uses.
- Describe what the current engine does. Add or change no rule; a clause that wants different
  behaviour is a proposal for Alex, not a requirement.
- One ID per clause: `CARD-<SIDE>-<NAME>-NN`, for example `CARD-COWBOY-SHERIFF-05`
  (pattern `CARD_ID` in `scripts/trace.mjs`). Use SHALL with a checkable value: stats, legal actions,
  a fight's orbs, deck copies, Trail and reward handling, the log line from `presentEvent`.
- `design.md` gives the data path; `tasks.md` marks each clause covered, partial or unsigned with
  the assertion to add. Mark task checkboxes with the file edit tools only (build-evidence steering).

## Trace

```sh
node scripts/trace.mjs --require CARD-COWBOY-SHERIFF
node scripts/trace.mjs --require CARD-WIZARD-HELLFIRE
node --test tests/game/dec4-trace.test.js
```

A clause is proven only by a real `node:test` test whose own literal title cites its ID
(`tests/game/card-ears-catalog-proofs.test.js` titles cite whole Sheriff ranges). Comments, strings,
generated titles and skipped tests never count. Exit 0 clean; 1 duplicate IDs, unsupported syntax or
an unproven required clause; 2 usage error. At `66eac18` both commands above printed "all proven";
the whole index had 890 clauses, 562 proven by a named test.

Grammar and limits: `docs/evidence/dec4-trace.md`. To run the tests a spec names, use the
spec-acceptance skill (`node scripts/spec-acceptance.mjs card-cowboy-sheriff`).

## Do not

- Do not cite an ID in a test title that the test does not assert, or split one assertion across
  many IDs to raise a count.
- Do not invent a per-card balance band: the card-band numbers stay unset until an approved
  requirement sets them (goal steering).
