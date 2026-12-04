---
name: workflow-kiro-hooks
description: Add, change or verify a standalone Kiro hook in .kiro/hooks for Cowboys vs. Wizards, then prove with a runtime receipt that Kiro actually fired it. Use when writing a v1 hook file, choosing a trigger or matcher, wrapping a check script that reads the hook event on stdin, asking whether a hook ran natively, filling the hook trigger receipt table, or explaining what the hooks did at Stop. Not for the release-gate stamp and its refusals (see workflow-kiro-release-gate).
license: MIT
compatibility: Kiro CLI V3 (PermissionRequest needs 3.4.0 or later, SubagentStop 3.6.0 or later) or Kiro IDE 1.0 or later. The V2 engine does not load .kiro/hooks. Node 22.18 or later for the wrapper scripts.
metadata:
  game: cowboys-vs-wizards
  area: kiro-hooks
  version: "1"
---

# Kiro hooks: write one, then prove it fired

## File shape

`{"version": "v1", "hooks": [{"name", "trigger", "matcher", "action": {"type": "command", "command"}}]}`
with optional `description`, `timeout` (seconds, default 60, 0 disables) and `enabled`. Triggers are
PascalCase. For PreToolUse, PostToolUse and PermissionRequest the matcher is a tool selector (`write`,
`shell`, `@mcp`, a tool ID) or a regex on the tool ID; for file events it is a regex on the path;
SubagentStop matches the agent name ([hook docs](https://kiro.dev/docs/hooks/),
[trigger list](https://kiro.dev/docs/hooks/types/)).

- Spell the task triggers `PreTaskExec` and `PostTaskExec`. Kiro CLI 3.5.0 V3 `/hooks` listed those and
  not the longer spellings ([contest gates](../../../docs/evidence/kiro-contest-gates.md)).
- Models in this repository: `check-project-doc-links.json` (PostFileSave with a path regex),
  `check-showdown-guard-access.json` (PostToolUse `write`, timeout 180), `reviewer-handoff.json`
  (SubagentStop, `^showdown-evidence-reviewer$`) and `night-shift-activity.json` (all 14 automatic
  triggers).

## Wrapper script rules

Follow the existing wrappers: `scripts/check-doc-links-hook.mjs`, `scripts/check-outrider-gate-hook.mjs`,
`scripts/showdown-guard-access-hook.mjs` and `scripts/saloon-activity.mjs`.

- Read the event JSON on stdin. Never change directory from event input.
- Return quickly when the event names only out-of-scope paths.
- Append one line with `session_id` and `hook_event_name` to an ignored `.artifacts/<hook>/` file, so a
  native dispatch can be told apart from a hand run.
- An observer prints nothing and always exits 0. A guard writes its reason to stderr. Exit behaviour
  differs per trigger: read that trigger's section of the docs and record what you observed. Whether
  Kiro holds a Stop on exit 2 is unverified here.
- A Stop hook must not loop: exit at once when the event has `stop_hook_active: true`.
- Do not make a hook write a tracked file that a save hook watches. The usage hook writes an ignored
  receipt and a separate renderer updates the page.

## Prove it fired

A receipt is a record the runtime wrote while firing the hook in a real session. A configuration, a
`/hooks` listing, a hand-run command, piped JSON or a unit test is not one
([receipt rules](../../../docs/evidence/kiro-trigger-receipts.md)).

1. Use a disposable checkout, an empty receipt folder and a V3 session:
   `kiro-cli chat --agent-engine v3 --no-interactive --trust-workspace "<prompt>"`.
2. Exercise the smallest action. Stop and SessionEnd: "Reply OK and use no tools." PostFileDelete:
   delete a scratch file with Kiro's own file tool; a shell `rm` does not count. PreTaskExec and
   PostTaskExec: a one-task scratch spec run through `/spec`. PreCompact and PostCompact: `/compact` once.
3. Read the record: `.artifacts/night-shift-saloon/activity/*.json` (phase and time only),
   `.artifacts/doc-link-hook/receipts.jsonl`, `.artifacts/outrider-gate-hook/receipts.jsonl`,
   `.artifacts/kiro/showdown-guard-access-hook.log` or `.artifacts/kiro-contest-usage/receipts.jsonl`.
   Prefer a record that carries the session ID.
4. Report the trigger, hook file and line, record ID or line, UTC time, session ID, client and version.
   "Unobserved" means no receipt was found, not that the hook is broken.

Side effects of a real session in this checkout: the `contest-gates.json` Stop hook runs the release
checks when the stamp is stale, and `dec4-scorecard.json` appends a line to the tracked
`docs/SCORECARD.md`.

## Checks that are not receipts

- `node scripts/scorecard.mjs --offline` prints the `hooks` row with every listed trigger and its files.
- `node scripts/contest-submission-check.mjs` confirms every tracked `.kiro` JSON file parses.
- A dry run such as `echo '{"hook_event_name":"Stop"}' | node scripts/check-subagent-stop.mjs Stop`
  exercises the decision only. Label it a manual run.
