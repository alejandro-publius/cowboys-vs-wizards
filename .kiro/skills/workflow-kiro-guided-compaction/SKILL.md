---
name: workflow-kiro-guided-compaction
description: Run and record a guided Kiro CLI compaction trial (KNA-09), checking that named facts survive /compact and a resumed session verbatim, with the PreCompact and PostCompact hook receipts. Use when someone asks to test /compact with instructions, prove what a summary kept, record compaction hook receipts, or resume a session after compaction for evidence. Not for Kiro Memory, which is a separate feature with its own blocked result.
license: MIT
compatibility: Kiro CLI 3.6 or later on the V3 engine, interactive session. PreCompact and PostCompact need V3 3.1 or later. The trial spends credits.
metadata:
  game: cowboys-vs-wizards
  area: kiro-cli
  version: "1"
---

# Guided compaction trial

KNA-09 in `.kiro/specs/native-kiro-adoption/requirements.md` names the three facts that must survive:
the current build, the open empty-board Hellfire question and the exact next referee command. The
Hellfire question has since been ruled ([decision packet](../../../docs/evidence/showdown-hellfire-decision-packet.md)),
so choose a question that is still open and write it into the trial record.

## Run

1. Start an interactive V3 session in a disposable checkout: `kiro-cli chat --v3 --trust-workspace`.
   Agent `showdown-presenter` adds its own PreCompact and PostCompact hooks; plain sessions still get
   the `night-shift-activity.json` phases.
2. Do enough real turns to have history, then state the three facts once, verbatim.
3. Run `/compact` with instructions, for example
   `/compact Keep verbatim: build <sha>; open question <text>; next command <command>`. In CLI 3.6 the
   instructions apply only to that compaction ([CLI 3.6 notes](https://kiro.dev/changelog/cli/3-6/)).
4. Record the summary. The PostCompact event carries up to 3,000 characters in `summary` and the full
   text at `summary_path` ([trigger docs](https://kiro.dev/docs/hooks/types/)).
5. Exit, resume with `kiro-cli chat --resume-id <session>`, and ask for the three facts without
   restating them.

## Receipts

- `.artifacts/night-shift-saloon/activity/*.json`: PreCompact and PostCompact records with phase and time.
- With `--agent showdown-presenter`: `.artifacts/kiro/duel-compaction.jsonl` lines with phase, revision,
  receipt ID and `hasSummary`.
- Earlier receipts to compare: the [Nov 30 native trace](../../../docs/evidence/kiro-trigger-receipts/v3-compaction-spec-task.json)
  and the [continuity note](../../../docs/evidence/kiro-continuity-usage.md).

## Pass rule

Pass only if each fact appears verbatim in the compaction summary and in the resumed answer. Quote each
fact before and after. Keep the open question open: the trial records recall, not a ruling. A resume
carries the conversation, which is not Memory.
