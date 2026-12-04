---
name: workflow-kiro-session-receipts
description: Run one bounded native Kiro CLI session headlessly in the Cowboys vs. Wizards checkout, keep its stream-json receipt, and summarize recorded sessions. Use when someone asks to launch a scripted kiro-cli chat run, capture a session ID, engine, model or per-turn credits from a stream, build the Kiro adoption dashboard from stream receipts, or render observed Stop-hook rows into docs/KIRO_USAGE.md. Not for account billing or balances, and not for proving that a hook, steering file or skill fired (see workflow-kiro-hooks, workflow-kiro-steering-scope and workflow-kiro-skill-authoring).
license: MIT
compatibility: Kiro CLI 3.x signed in (check with kiro-cli whoami), Node 22.18 or later, run from the repository root. A launched session spends Kiro credits; the summary and render commands read local files only.
metadata:
  game: cowboys-vs-wizards
  area: kiro-cli
  version: "1"
---

# Headless Kiro session with a receipt

The receipt is the stream file and the session ID inside it. A configuration file, a `/hooks` listing
or the model's description of itself is not evidence that a session ran
([receipt rules](../../../docs/evidence/kiro-trigger-receipts.md)).

## Launch one bounded run

1. Record `kiro-cli --version`, `git rev-parse HEAD` and `git status --porcelain`.
2. Choose the engine explicitly with `--v3`. Without one, kiro-cli 3.8.1 runs a `--no-interactive`
   chat on V2 unless a `chat.agentEngine` setting or `--trust-all-tools` selects V3, and V2 does not
   load `.kiro/hooks/*.json`.
3. Trust only what the task needs: `--trust-tools=fs_read`, or `--trust-tools=` for no tools.
   `--trust-workspace` skips the trust prompt for this launch only.
4. Send the stream to an ignored path:

   ```sh
   mkdir -p .artifacts/kiro/sessions
   kiro-cli chat --v3 --no-interactive --trust-workspace --trust-tools=fs_read \
     --output-format stream-json "<prompt>" > .artifacts/kiro/sessions/<run-id>.jsonl
   ```

   Add `--model <id>`, `--effort <level>` or `--agent <profile>` only when the task names them.
5. macOS has no GNU `timeout`; the recorded steering probe exited 127 under it before Kiro started.
   Wrap with `perl -e 'alarm 300; exec @ARGV' kiro-cli chat ...` instead
   ([probe notes](../../../docs/evidence/showdown-scoped-steering.md)).
6. Take the session ID, engine, model and stop status from the stream events, not from the reply text.

## Summarize recorded streams

`node scripts/kiro-session-metrics.mjs <stream.jsonl> [more.jsonl ...]` prints a Markdown dashboard:
distinct sessions, terminal runs, stop reasons, models and observed per-turn credits from the
top-level `meteringUsage`. It refuses paths inside the home directory but outside this project, so it
never opens `~/.kiro`, and it prints no prompt or tool text. Exit 0 report printed; 1 report printed but
a file was refused or unreadable; 2 usage error.

Worked example:
`node scripts/kiro-session-metrics.mjs docs/evidence/kiro-to-ninety-1130/session-metrics-input.jsonl`.

## Render observed Stop-hook rows

`.kiro/hooks/contest-usage.json` (Stop) and `.kiro/hooks/contest-usage-tools.json` (PostToolUse) append
sanitized lines to the ignored `.artifacts/kiro-contest-usage/receipts.jsonl` and never write tracked
files ([usage hook notes](../../../docs/evidence/kiro-contest-usage.md)).

- `node scripts/contest-usage-render.mjs --check` exits 1 when Stop receipts are not yet on the page and
  writes nothing.
- `node scripts/contest-usage-render.mjs` appends only missing receipt IDs to `docs/KIRO_USAGE.md` and
  never rewrites a row. It edits a tracked page, so run it only when you own that page.
- Focused test: `node --test scripts/contest-usage.test.mjs`.

## Report

Client and version from the launcher, engine, model, session ID, exit status, stream path and its
`shasum -a 256`. Call credits "observed per-turn metering in the stream", never a bill or a balance.
Keep raw streams out of Git; they can hold full file bodies. Leave a field blank when the stream does
not state it.
