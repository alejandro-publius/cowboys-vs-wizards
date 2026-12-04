---
inclusion: fileMatch
fileMatchPattern:
  - ".kiro/specs/*/requirements.md"
  - ".kiro/specs/*/bugfix.md"
  - ".kiro/specs/*/design.md"
  - ".kiro/specs/*/tasks.md"
  - ".kiro/specs/*/.config.kiro"
  - "scripts/trace.mjs"
  - "scripts/spec-acceptance.mjs"
---

# Spec traceability

Use when writing or editing a Kiro spec or the tools that index specs.

- Give each normative clause a unique ID in a form `scripts/trace.mjs` reads: a `- PREFIX-N: …` list item, a row of a table whose first header is `ID`, or numbered criteria under a requirement heading. IDs in Glossary, Decisions, Measurement or proof tables do not count. A duplicate ID fails the trace.
- Write each clause as one testable statement (`WHEN …, THE … SHALL …`). The scorecard counts a SHALL item only with three or more other words, and identical text once.
- A clause is proven only by a real `node:test` test whose own literal title cites its ID. Comments, strings, generated titles, skipped or empty tests, design and task files never count.
- A native bugfix spec has `bugfix.md` and a `.config.kiro` declaring `"specType": "bugfix"`. Its Expected and Unchanged Behavior clauses are traced.
- A task box becomes `[x]` only with a fresh passing release-gate stamp from `node scripts/contest-release-gate.mjs release`. The `contest-tasks-guard.json` hook refuses a write-tool edit that adds one without it.
- Accept a spec with the `spec-acceptance` skill, then compare each passing assertion with its clause. A passing test can still check the wrong behavior.
- A spec that would change `src/game/` records its written approval (Fable on issue 143, or the user) before implementation (`goal.md`).

Checks: `node scripts/trace.mjs`, adding `--require <PREFIX>-` for the prefix you touched; `node scripts/spec-acceptance.mjs <spec-directory>`; `node --test tests/game/dec4-trace.test.js` after changing the tracer.

Sources: [trace grammar](../../docs/evidence/dec4-trace.md) · [scorecard shall row](../../docs/SCORECARD.md#targets-and-accepted-evidence) · [spec acceptance skill](../skills/spec-acceptance/SKILL.md) · [tasks guard hook](../hooks/contest-tasks-guard.json)
