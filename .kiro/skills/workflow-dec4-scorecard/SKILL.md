---
name: workflow-dec4-scorecard
description: Score the Dec 4 targets for Cowboys vs. Wizards at a base and a head commit and report regressions under the goal.md stop policy. Use when someone asks for the scorecard, whether a task regressed a scorecard line, to compare a branch with its base, to read the offline scorecard rows, or to explain why a row is unavailable or differs from the goal.md line of the same name. Not for the capability register (see workflow-kiro-capability-register) or for changing any target.
license: MIT
compatibility: Node 22.18 or later and Git. Online rows need gh signed in and network access; --offline marks them unavailable. Use a separate worktree for the base commit.
metadata:
  game: cowboys-vs-wizards
  area: evidence
  version: "1"
---

# Dec 4 scorecard

## Two sources, kept apart

- `.kiro/steering/goal.md` holds the user's lines (`submit`, `credits`, `category`, `loop-prs`,
  `reviews`, `duels`, `card-band`, `properties`, `scoping`, `second-game`). Human lines are reported as
  pending.
- `scripts/scorecard.mjs` measures its own Step 0 rows: `shall`, `night-shift-prs`, `reviews`, `duels`,
  `card-band`, `properties`, `hooks`, `agents`, `frontier-kit` and `submission-*`. Some differ from
  goal.md lines with the same name; [SCORECARD.md](../../../docs/SCORECARD.md#known-limits) lists the
  differences. Never report a script PASS as a goal.md pass when the definitions differ.

## Commands

- `node scripts/scorecard.mjs --offline` prints one row per target; GitHub and live-site rows say
  unavailable. Exit 1 when any row fails.
- `node scripts/scorecard.mjs --json [--offline]` prints keys `schema`, `generatedAt`, `head`,
  `offline`, `elapsedMs`, `ok` and `rows`; each row has `id`, `name`, `value`, `target`, `status`,
  `pass`, `reason` and `details`.
- Focused tests: `node --test tests/game/dec4-scorecard.test.js tests/game/dec4-steering.test.js`.
- `--log` is the Stop-hook mode and appends to the tracked `docs/SCORECARD.md`. Do not run it by hand.

## Base versus head (stop policy)

The script scores the checkout it lives in, so run the base copy of the script in a separate worktree:

```sh
mkdir -p .artifacts
git worktree add --detach .worktrees/score-base <base-sha>
node .worktrees/score-base/scripts/scorecard.mjs --json --offline > .artifacts/score-base.json
git worktree remove .worktrees/score-base
node scripts/scorecard.mjs --json --offline > .artifacts/score-head.json
```

Compare rows by `id`: a regression is a row with `pass: true` in the base file and `pass: false` in the
head file.

A line that passed at base and does not pass at head fails the task. A missing or unmeasurable value
does not pass. A line already failing at base never blocks. On a failure, report the line, both values
and the commands. Never edit a line, a threshold or its source to make a task pass. Compare like with
like: offline at both commits, or online at both.

## Reading rows

- Unavailable is not zero: the row could not be measured now.
- `night-shift-prs` counts merged `night-shift` PRs whose body cites an intact sealed review bundle.
  goal.md's `loop-prs` needs a native Kiro session receipt per PR, and the script does not measure that.
- `hooks` and `agents` read configuration. goal.md's `scoping` needs an observed native trigger for each
  hook and agent (see workflow-kiro-hooks).
