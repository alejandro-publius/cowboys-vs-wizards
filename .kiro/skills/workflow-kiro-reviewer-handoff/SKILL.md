---
name: workflow-kiro-reviewer-handoff
description: Run or re-verify the native Kiro reviewer handoff, in which a SubagentStop hook binds the showdown-evidence-reviewer's final line to its own measurement on a pinned Git commit (KNA-02). Use when asked whether a child reviewer's verdict can be forwarded, to re-check the recorded clean and correction handoff receipts, to launch a fresh reviewer on a frozen Showdown revision, or to explain why a reviewer was blocked for a missing receipt. Not for the project-wide Stop receipt guard, the release-gate stamp, or Orb Duel and Showdown replay receipts (use the orb-duel-review Power).
license: MIT
compatibility: Replaying recorded receipts needs Node only. A fresh review needs a signed-in Kiro CLI 3.6 or later on V3 (SubagentStop) in a trusted checkout and spends credits.
metadata:
  game: cowboys-vs-wizards
  area: kiro-hooks
  version: "1"
---

# Reviewer handoff on a pinned revision

Source: [native reviewer handoff](../../../docs/evidence/native-reviewer-handoff/README.md). The hook is
`.kiro/hooks/reviewer-handoff.json` (SubagentStop, matcher `^showdown-evidence-reviewer$`), which runs
`node scripts/native-review-handoff.mjs hook`.

## Re-check the recorded receipts (no Kiro calls)

```sh
node scripts/native-review-handoff.mjs verify-return docs/evidence/native-reviewer-handoff/correction
node scripts/native-review-handoff.mjs verify-return docs/evidence/native-reviewer-handoff/clean
```

Each prints the order, parent session, child, reviewer, dispatch and measurement IDs and exits 0 when
the child's returned line matches its own shell result. `correction` is the first turn blocked for a
missing receipt and then corrected; `clean` is evidence on the first turn.

## Run a fresh review

`node scripts/run-native-review.mjs <40-hex commit> baseline|candidate [--missing-first]`

- It dispatches one `showdown-evidence-reviewer` through the `showdown-review-producer` profile on V3,
  writes the stream under `.artifacts/native-reviewer/`, and checks that the expected native `accept` or
  `block` event exists for that session and child.
- `--missing-first` makes the child return "PASS WITHOUT RECEIPT" on its first turn, to exercise the
  block and follow-up path.
- `KIRO_REVIEW_MODEL` selects the model; the recorded parents used `claude-opus-5.5`.
- An `active-run` lock directory refuses a second concurrent run. Clear it only after confirming no
  review is running.

## Reading the result

- Forwardable means the child's line matches its own measurement on that commit, including a RED
  verdict. It does not mean the change passed.
- The recorded gate re-checks frozen outcomes, so no new duels ran.
- The ordinary Stop guard (`scripts/check-subagent-stop.mjs`) is separate. Passing repository bundles
  do not prove a child's verdict.
