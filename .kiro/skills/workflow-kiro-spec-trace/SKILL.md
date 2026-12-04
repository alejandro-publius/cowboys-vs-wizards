---
name: workflow-kiro-spec-trace
description: Write Kiro spec requirement and bugfix clauses that scripts/trace.mjs can index, and audit which clauses a named node test cites. Use when creating or editing a .kiro/specs requirements.md or bugfix.md, choosing requirement IDs, listing orphan or unresolved IDs, gating a prefix such as CARD- with --require, or confirming that a commit message cites a requirement that exists at its parent commit. Not for running a spec's tests to accept it (use spec-acceptance) or for ticking tasks (use workflow-kiro-release-gate).
license: MIT
compatibility: Node 22.18 or later. trace.mjs reads files only and needs no install; its own test file needs fast-check from npm ci.
metadata:
  game: cowboys-vs-wizards
  area: kiro-specs
  version: "1"
---

# Spec clauses and traceability

The full grammar is in [the trace note](../../../docs/evidence/dec4-trace.md). This is the working summary.

## Audit

| Command | Output |
| --- | --- |
| `node scripts/trace.mjs` | specs, clauses, clauses proven by a named test, and orphan IDs per spec |
| `node scripts/trace.mjs --json` | keys `summary`, `specs`, `duplicates`, `problems`, `unresolved`, `orphans`, `clauses`, `required` |
| `node scripts/trace.mjs --require NSB-` | also fails while a clause whose key starts with that prefix lacks proof |

Exit 0 when there is no duplicate ID and no unsupported line; orphans alone do not fail. Exit 1 for a
duplicate, an unsupported line, or an unproven or unmatched `--require` prefix. Exit 2 for a bad
argument, no `.kiro/specs`, a `.config.kiro` that is not JSON, or a bugfix config without `bugfix.md`.

## Writing clauses the trace reads

- Put IDs under a heading that mentions "requirement", or before the file's first `##`, as a list
  (`- KNA-11 When … SHALL …`), an ID table, or `### R1` with numbered criteria.
- Two or more leading capitals make an ID global (`KNA-11`, `FH-R3.2`). `R1.1`, `G1` and `1.1` are
  local, keyed `<spec>/<id>`.
- Write EARS clauses with SHALL. `CARD-` IDs must match `CARD-(COWBOY|WIZARD)-NAME-NN` and contain SHALL.
- A native bugfix spec has `.config.kiro` with `"specType": "bugfix"`. Its clauses are `2.N` lines under
  "Expected Behavior" and `3.N` lines under "Unchanged Behavior"; "Current Behavior" is context. A
  hand-written `bugfix.md` without that config is not read.
- A new spec is a proposal. A `src/game/` change still needs a spec approved in writing by Fable
  (issue 143) or the user (`.kiro/steering/goal.md`).

## What proves a clause

Only a real `test(...)` or `it(...)` call whose literal string title cites the ID: a global ID bare, a
local ID as `<spec>/<id>`. Comments, computed titles, skipped, todo or empty tests, `t.test` subtests,
design and tasks files, and fixtures never count. A bare local ID in a title is listed under
`unresolved`. A trace link shows that a test cites a clause, not that its assertion checks the
behaviour, so read the assertion before relying on it.

## Commit messages

Each commit message cites a real ID present at the parent commit, or one the commit adds. Check with
`git grep -n "KNA-11" HEAD -- .kiro/specs`; exit 1 with no output means the ID is not there. Scorecard
line names such as `loop-prs` are not requirement IDs.
