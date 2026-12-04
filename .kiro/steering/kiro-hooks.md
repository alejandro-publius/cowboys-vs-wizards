---
inclusion: fileMatch
fileMatchPattern:
  - ".kiro/hooks/**"
  - "scripts/*-hook.mjs"
  - "scripts/saloon-activity.mjs"
  - "scripts/saloon-hooks.mjs"
  - "scripts/check-subagent-stop.mjs"
  - "scripts/contest-usage.mjs"
  - "scripts/contest-release-gate.mjs"
---

# Kiro hooks

Use when adding or changing a hook in `.kiro/hooks/` or the script it runs. Kiro's [hook docs](https://kiro.dev/docs/hooks/) define the schema and triggers. This file covers the project's conventions.

- Write `v1` files with PascalCase triggers. A file-event matcher is a regex on the path, such as `(^|/)docs/.+\.md$`. A tool matcher names a tool or category, such as `write` or `shell`. Kiro CLI's V2 engine does not load these files.
- The command runs from the project root with the event JSON on stdin. Exit 0 adds stdout to the agent's context. Any other exit sends stderr, and on PreToolUse or UserPromptSubmit it also blocks the call or the prompt. Decide whether a hook may block before choosing its exit codes.
- A Stop hook must never loop. Exit 0 when re-entered (`stop_hook_active`, or a guard variable such as `SCORECARD_ACTIVE`), or give it a retry budget like `contest-release-gate.mjs stop`.
- Skip an unrelated path at once and say so. Set `timeout` in seconds (default 60) for slow work such as a build and a browser check.
- Each real dispatch appends one receipt line under `.artifacts/` with the event name and, where the runtime sends it, the session ID, as the doc-link and Guard access hooks do. Keep prompts and file contents out of receipts.
- A hook file, a `/hooks` listing, a hand-run command, piped JSON or a unit test is not a receipt. Count a trigger as observed only from a native session's record, and pair it with a non-matching control.
- The scorecard counts an enabled hook only when its trigger is an automatic one known to `scripts/saloon-activity.mjs` and its command script exists.

Checks: test the script's logic by piping a sample event, for example `printf '%s' '{"hook_event_name":"PostFileSave","file_path":"docs/README.md"}' | node scripts/check-doc-links-hook.mjs`; then record one native trigger.

Sources: [trigger receipts method](../../docs/evidence/kiro-trigger-receipts.md) · [scorecard hooks row](../../docs/SCORECARD.md#targets-and-accepted-evidence) · [Stop hook with re-entry guard](../hooks/dec4-scorecard.json) · [release gate hooks](../hooks/contest-gates.json)
