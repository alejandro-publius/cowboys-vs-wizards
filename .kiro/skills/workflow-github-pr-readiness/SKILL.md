---
name: workflow-github-pr-readiness
description: Check whether a GitHub pull request in Cowboys vs. Wizards is ready for human review at an exact head SHA, and whether its reviews count as independent reviews of that head, using read-only gh snapshots and scripts/kiro-pr-readiness.mjs. Use when someone asks if a PR is ready, whether its required checks passed on the current head, whether a review names the head SHA and comes from someone other than the author, or how to run the kiro-pr-readiness workflow. Not for opening, approving, commenting on or merging pull requests.
license: MIT
compatibility: gh signed in with read access to alejandro-publius/cowboys-vs-wizards, jq and Node 22.18 or later. Every command here only reads GitHub.
metadata:
  game: cowboys-vs-wizards
  area: github
  version: "1"
---

# PR readiness at a pinned head

The expected head SHA comes from the person asking, never from the snapshot (`REVIEW.md`). A matching
format is not a matching identity.

## Snapshot

```sh
repo=alejandro-publius/cowboys-vs-wizards
d=.artifacts/kiro/pr-readiness
mkdir -p "$d"
gh pr view <number> --repo "$repo" --json number,headRefOid,state,isDraft,mergeStateStatus,statusCheckRollup > "$d/snapshot.json"
jq --argjson pr <number> --arg head <expected 40-hex head> \
  '{expectedPr: $pr, expectedHead: $head, requiredChecks: ["test"], snapshot: .}' "$d/snapshot.json" > "$d/order.json"
```

`test` is the job in `.github/workflows/ci.yml`. Each rollup entry needs `name`, `status` and
`conclusion`. A legacy status context has no `name`, so the gate calls the order UNUSABLE; drop or map
such an entry explicitly and say so.

## Gate

`node scripts/kiro-pr-readiness.mjs [order.json]`, default `.artifacts/kiro/pr-readiness/order.json`.
READY (exit 0) needs the PR number and head to match, OPEN, not draft, `mergeStateStatus` CLEAN, each
required check present once and COMPLETED/SUCCESS, and every other check completed as SUCCESS, NEUTRAL
or SKIPPED. HOLD (exit 3) lists every failed condition. UNUSABLE (exit 2) means bad input. READY means
ready for human review only.

Workflow form: `.kiro/workflows/kiro-pr-readiness.workflow.json` reads the same order file in a
schema step, then runs the gate once ([recorded cases](../../../docs/evidence/kiro-swarm-accelerated-1130/pr-readiness.json)).

## Reviews of a named head

```sh
gh pr view <number> --repo "$repo" --json author,headRefOid,reviews \
  --jq '{author: .author.login, head: .headRefOid, reviews: [.reviews[] | {by: .author.login, state, commit: .commit.oid}]}'
```

goal.md counts a review only when it names a head SHA and its reviewer is not the PR author. Report
each review's commit and reviewer. A review of an older commit does not cover the current head, and a
self-review never counts. No script in the repository measures this line yet.

## Failed checks

`gh run view <run-id> --repo "$repo" --log-failed` shows the failing step. Reproduce it locally with the
same command from the workflow file. Never rerun, approve, comment on or merge from this skill.
