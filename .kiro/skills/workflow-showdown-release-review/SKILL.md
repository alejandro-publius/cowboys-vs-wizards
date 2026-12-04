---
name: workflow-showdown-release-review
description: Run the independent Showdown release review on one exact 40-character commit, check its receipt, or launch the read-only independent-release-review Kiro Workflow. Use when someone asks for a release review of a candidate SHA, whether a release review receipt still covers a build, why the review refused to run, or how to launch the reviewer workflow with expected_sha. Not for staging Pages (see workflow-pages-release-prep) or for balance or replay verdicts.
license: MIT
compatibility: Node 22.18 or later, npm ci done, Google Chrome for the browser checks, and a clean detached checkout of the expected SHA. Writes only under .artifacts/kiro/showdown-release-review/.
metadata:
  game: cowboys-vs-wizards
  area: release
  version: "1"
---

# Showdown release review

Runner: `scripts/showdown-release-review.mjs`. Workflow:
`.kiro/workflows/independent-release-review.workflow.json`, one `wf-code-reviewer` step with the
required input `expected_sha` ([recorded runs](../../../docs/evidence/showdown-native-release-workflow.md)).

## Prepare a clean detached checkout

```sh
git worktree add --detach .worktrees/review-<short> <sha>
cd .worktrees/review-<short> && npm ci
```

`npm ci` creates `node_modules/`, which `.gitignore` covers, so the tree stays clean. Remove the
worktree afterwards with `git worktree remove`.

## Run and check

- Run: `node scripts/showdown-release-review.mjs --expected <sha>`. It refuses with exit 3 unless HEAD
  is detached at exactly that SHA with no tracked or untracked change. Then it runs the Showdown Node
  suites, sweeps every branch of each allowlisted turn in `src/match/showdown-turn.js`, builds the
  graybox once, runs the existing Showdown Chrome checks, re-checks HEAD and the tree, and writes
  `receipt.json`.
- Check: `node scripts/showdown-release-review.mjs --check-receipt <receipt.json> --expected <sha>`. It
  refuses with exit 4 a receipt for another SHA, a failed run, or HTML and browser reports whose hashes
  changed.
- Exit 0 pass, 1 a check failed, 2 usage, 3 provenance refused, 4 receipt refused.
- Focused test: `node --test tests/match/showdown-release-review.test.js`.

## Native workflow

Launch the recipe with `expected_sha` set to the full SHA, from a workspace whose HEAD is that commit,
detached and clean. Record the workflow ID, the step session and its model. Keep one expected refusal
too: a wrong SHA must stop before any test runs ([refused run](../../../docs/evidence/showdown-native-release-workflow/bad-sha-report.md)).

## Limits

These are scripted flow, storage and hidden-information checks. They are not a human playtest, an art
review or a device test.
