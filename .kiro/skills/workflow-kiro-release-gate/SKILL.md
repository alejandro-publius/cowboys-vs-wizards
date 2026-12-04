---
name: workflow-kiro-release-gate
description: Operate the Showdown release-gate stamp that this repository's Kiro hooks check before a spec task is ticked or a workflow step reports success. Use when a send_message success or a tasks.md checkbox edit was refused, when asking whether the validation stamp is fresh for the current tree, when ticking a spec task, when replaying a G1 to G4 fast-check counterexample, or when a Stop hook keeps reporting release-check failures. Not for writing new hooks (see workflow-kiro-hooks) or running balance attempts.
license: MIT
compatibility: Node 22.18 or later with npm ci done (fast-check is a devDependency). Run from the repository root. Release mode runs the Node suites and a smoke sample and can take several minutes.
metadata:
  game: cowboys-vs-wizards
  area: kiro-hooks
  version: "1"
---

# Release-gate stamp

`scripts/contest-release-gate.mjs` backs `.kiro/hooks/contest-gates.json` and
`.kiro/hooks/contest-tasks-guard.json`. The stamp is `.artifacts/kiro/contest-gates/stamp.json`
(ignored) and is fresh only for the tree fingerprint it recorded
([gate notes](../../../docs/evidence/kiro-contest-gates.md)).

## Commands

| Need | Command | Result |
| --- | --- | --- |
| Is the stamp fresh? | `node scripts/contest-release-gate.mjs status` | JSON with `current`, `stamp` and `fresh` |
| Make a fresh stamp | `node scripts/contest-release-gate.mjs release` | G1–G4 at the recorded seed with 60 runs each, then `node scripts/verify-duel.mjs`, then the 16-game Showdown smoke sample, then the stamp |
| Quick properties after a rules edit | `node scripts/contest-release-gate.mjs fast src/game/showdown/rules.js` | G1–G4 with 15 runs each; skips out-of-scope paths; never stamps |
| Replay one counterexample | `CONTEST_FC_PROPERTY=G2 CONTEST_FC_SEED=<seed> CONTEST_FC_PATH=<path> node scripts/contest-release-gate.mjs fast` | Only `fast` reads these overrides |

Exit 0 pass or nothing to do; 2 failed checks or a refused tool call, with the reason on stderr; 1 usage
error, missing dependency, or a failure already reported for this unchanged tree.

## Why a call was refused

- PreToolUse `send_message` (`completion` mode): `severity: "success"` needs a stamp that passes for the
  current tree. Other severities pass.
- PreToolUse `fs_write`, `str_replace` and `fs_append` (`tasks-edit` mode): an edit that adds `[x]` to
  `.kiro/specs/**/tasks.md` needs a fresh stamp. `[-]`, `[~]` and note edits pass. An unparseable
  payload or an unreadable file is refused (fail closed).
- PostToolUse `shell` (`tasks-shell-post` mode): a shell command that ticked a box without a fresh stamp
  gets exit 2 and a report in `.artifacts/kiro/contest-gates/tasks-shell-report.json`. It cannot undo
  the edit.
- The stamp goes stale when the fingerprint changes: any edit under `src/`, `tests/`,
  `prototypes/showdown/` or the card specs, any file in the script's `WATCHED_FILES` list (package
  files, the gate, smoke, balance and Billy scripts and evidence, two GLBs), or a different Node version.

## Ticking a spec task

1. Run the task's own checks; to accept a whole spec use the `spec-acceptance` skill
   (`node scripts/spec-acceptance.mjs <spec-directory>`).
2. `node scripts/contest-release-gate.mjs release`, then `status` must show `fresh: true`.
3. Change the box with the `str_replace` or `fs_write` tool, never a shell command
   (`.kiro/steering/build-evidence.md`), and link the evidence on the task line.
4. If the edit is refused, quote the stderr line. Do not work around the gate.

## Stop

`stop` exits 0 at once when the stamp passes. Otherwise it runs the release checks, or re-reports the
failure recorded for this exact tree, and exits 2. After two failing reports on an unchanged tree, or
when the event has `stop_hook_active`, it exits 1 without running anything. Treat exit 2 at Stop as a
report: whether Kiro holds the agent there is unverified.

Never delete or hand-edit the stamp, and never use `CONTEST_FC_*` to weaken a release run; release mode
ignores those variables.
