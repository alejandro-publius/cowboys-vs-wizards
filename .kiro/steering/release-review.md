---
inclusion: manual
---

# Release review

Load with `/release-review` when asked whether a Showdown revision or pull request is ready. A review observes and reports. It never edits, merges, deploys or approves.

- Review one exact revision: a 40-character SHA checked out detached, with no tracked or untracked change. `node scripts/showdown-release-review.mjs --expected <sha>` refuses with exit 3 otherwise. Use a separate worktree; never clean or reset someone else's tree to get past the refusal.
- Its receipt covers the Showdown Node suites, every branch of each released experiment turn, one graybox build and the Chrome checks of entry, Trail, modes, turn, keyboard and ledger. Re-check it with `--check-receipt <receipt.json> --expected <sha>`. Exit 4 means the receipt names another SHA, did not pass or no longer matches its hashes.
- State the verdict with its scope. The receipt is scripted evidence about flow, storage and hidden information. It is not a human playtest, art review or device test, so list those as pending.
- PR readiness comes from `node scripts/kiro-pr-readiness.mjs` on a coordinator-provided snapshot: READY (exit 0), HOLD (exit 3) or UNUSABLE (exit 2). It uses no network and gives a person a recommendation.
- A review names the head SHA it reviewed, and its reviewer is not the PR's author (`goal.md`). The `reviewer-handoff.json` SubagentStop hook binds a named reviewer's verdict to its own receipt and asks once more when the receipt is missing or mismatched (KNA-02).
- A receipt describes only its own build. New gameplay needs a fresh review.

Runs: `.kiro/workflows/independent-release-review.workflow.json` (input `expected_sha`) writes under `.artifacts/kiro/showdown-release-review/<sha>/`. `.kiro/workflows/kiro-pr-readiness.workflow.json` reads `.artifacts/kiro/pr-readiness/order.json`.

Sources: [release review evidence](../../docs/evidence/showdown-native-release-workflow.md) · [review runner](../../scripts/showdown-release-review.mjs) · [readiness gate](../../scripts/kiro-pr-readiness.mjs) · [reviewer hook](../hooks/reviewer-handoff.json)
