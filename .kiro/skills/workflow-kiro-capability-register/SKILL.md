---
name: workflow-kiro-capability-register
description: Read, check and close entries in the Kiro capability register, K-001 to K-130, with scripts/kiro-capability-register.mjs. Use when someone asks how many Kiro capabilities are verified, what proof would close an open K entry, whether a new receipt is enough to mark an entry verified, or why the register check fails. Not for the Dec 4 scorecard rows (see workflow-dec4-scorecard).
license: MIT
compatibility: Node 22.18 or later. Reads the repository only; no network.
metadata:
  game: cowboys-vs-wizards
  area: evidence
  version: "1"
---

# Kiro capability register

The 130 rows are parsed at run time from the frozen version 53 appendix and the closure table in
`docs/design/kiro-130-antigravity-handoff.md`. The script keeps no second copy of them
([register note](../../../docs/evidence/kiro-capability-register.md)).

## Read

| Command | Output |
| --- | --- |
| `node scripts/kiro-capability-register.mjs` | ten categories, then each outstanding entry with its status, owner and next proof |
| `node scripts/kiro-capability-register.mjs --json` | every ID with its baseline and current status |
| `node --test tests/game/kiro-capability-register.test.js` | focused tests, including invalid-proof controls |

Exit 0 consistent; 1 an integrity failure (a duplicate or missing ID, a missing owner or next step, or
bad proof); 2 an unrecognized option.

## Close an entry

1. Get the proof the entry's next step names: a native receipt, a playtest record, a device check or an
   owner approval.
2. Write the evidence note first (see workflow-kiro-evidence-note).
3. Add one object to `CURRENT_STATUS_OVERRIDES` in `scripts/kiro-capability-register.mjs` with `id`,
   `status: "Verified"`, a one-sentence `note` and `proof`, a list of repository-relative files. Each
   proof file must be nonempty and inside the repository; an empty file, a dangling link or a path
   outside the repository leaves the entry open.
4. Rerun the register and its tests.

Several open entries belong to people (first-time players, the device owner, Alex, the video owner).
Agents report them as pending and never fill them. A verified register row does not replace review of
the underlying playtest, IDE session or approval.
