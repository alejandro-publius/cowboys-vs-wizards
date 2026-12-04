---
name: workflow-kiro-evidence-note
description: Write or update a Cowboys vs. Wizards evidence note in docs/evidence/ and its entry in docs/kiro-build-log.md with accurate attribution, exact checks and no invented results. Use when recording a Kiro session, hook receipt, workflow run, test result or playtest outcome, attributing work to Kiro, Codex, Claude, Fable or the user, labelling results as planned, observed or verified, or fixing documentation links after a docs edit. Not for writing the public README pitch or the Devpost packet (see workflow-kiroween-submission).
license: MIT
compatibility: Node 22.18 or later for the link check. Documentation work only; it needs no build.
metadata:
  game: cowboys-vs-wizards
  area: evidence
  version: "1"
---

# Evidence notes and the build log

Rules come from `.kiro/steering/build-evidence.md`, `AGENTS.md` and `CONTRIBUTING.md`. This page applies
them.

## Before writing

- Collect the real artifacts: command, exit status, session or workflow ID, commit, client and version,
  seeds, receipt path and digest. Leave a cell blank when you have no result.
- Never edit an existing evidence record to change what was observed. Add a dated section or a new note
  beside it.
- Do not paste the whole build log, raw streams, binaries or credentials into context or into a note.

## Note layout

Follow `docs/evidence/kiro-doc-link-hook.md` or `docs/evidence/kiro-build-identity.md`:

1. Title naming the task or requirement IDs.
2. Date in America/Los_Angeles, with the zone on any time of day; receipt times ending in `Z` stay UTC.
3. Performed in: the actual app, agent, version and model. The launcher receipt outranks the model's
   description of itself.
4. What changed, with links to files.
5. Checks run: exact commands and outcomes. Unrun checks are listed as pending.
6. Not shown, or limits.
7. Session IDs, receipt paths and SHA-256 values.

Wording: "planned" is not built, "observed" is seen once under stated conditions, and "verified" is
checked by a named independent method. A geometry check supports a measured condition, a rendered
review supports appearance, and a human playtest supports clarity and fun. For simulations, record
seeds, rules and deck versions, case count, bot strategy, draws, faction and starting-seat results and
ending conditions, as estimates under those conditions.

## Build log entry

Add or update one entry for the task in `docs/kiro-build-log.md`. Follow its recent entries, for
example `### 2026-11-20 — K-006, K-034, K-036: … (Kiro, America/Los_Angeles, 11:40 PST)` followed by
State, Performed in, Problem, Change, Verification, Review when there is one, and Remaining. Search for
the heading you need instead of reading the whole log. Keep earlier entries unchanged.

## Links

- `node scripts/check-links.mjs` checks every tracked Markdown file offline, including `#` anchors, and
  exits 1 on a broken one. It lists files with `git ls-files`, so `git add` a new note first.
- In a Kiro CLI V3 or IDE session, saving a file under `docs/` that ends in `.md` fires
  `.kiro/hooks/check-project-doc-links.json`. It runs the same check for tracked files and writes
  `.artifacts/doc-link-hook/receipts.jsonl`.
- Focused tests: `node --test tests/assets/links.test.mjs tests/assets/doc-link-hook.test.mjs`.
