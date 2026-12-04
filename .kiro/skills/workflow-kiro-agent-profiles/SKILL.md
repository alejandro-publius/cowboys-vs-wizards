---
name: workflow-kiro-agent-profiles
description: Validate the custom Kiro agent profiles in .kiro/agents with the native kiro-cli validator and this repository's ID rules, and handle profiles that Kiro upgraded in place. Use when adding or editing an agent profile, when a working tree shows a kiroUpgrade block or .json.bak copies beside a profile, when a workflow names an agent that may not exist, or when checking which agents count as write-scoped for the Dec 4 agents row. Not for changing what an agent's prompt decides about cards, rules or art.
license: MIT
compatibility: kiro-cli on PATH and signed in (KIRO_CLI overrides the executable), Node 22.18 or later, a Git checkout. The check reads profiles only and fails if validation changed one.
metadata:
  game: cowboys-vs-wizards
  area: kiro-cli
  version: "1"
---

# Kiro agent profiles

## Check

`node scripts/check-kiro-agent-profiles.mjs [--root <git checkout>] [--json]` lists the tracked
`.kiro/agents/*.json`, runs `kiro-cli agent validate --path <profile>` on each, requires `name` to equal
the file basename and be unique, and hashes every file before and after, so a validator that rewrites a
profile fails the run. Exit 0 all pass; 1 a profile or ID failed; 2 Kiro CLI missing, sign-in refused
or the checkout cannot be listed. A profile whose working-tree copy differs from HEAD gets a WARN line,
and the working-tree copy is the one validated.

To validate exactly what is committed, check a detached worktree:

```sh
git worktree add --detach .worktrees/agents-head HEAD
node scripts/check-kiro-agent-profiles.mjs --root .worktrees/agents-head
git worktree remove .worktrees/agents-head
```

## Profiles Kiro upgraded in place

A native upgrade can rewrite a legacy profile: `"hooks": {}` becomes `[]`, a `permissions.rules` entry
allowing `fs_read` on `./**` appears, a `kiroUpgrade` block records the revision and fingerprints, and a
`.json.bak` copy is left beside the file. The November 30 maintenance check validated upgraded copies
and kept the original profiles, because the migration adds a workspace-read permission
([maintenance checks](../../../docs/evidence/kiro-cli-maintenance-checks.md)).

- Read `git diff .kiro/agents/` before deciding anything. Prompts and tool lists may be unchanged.
- Leave an automatic upgrade out of unrelated commits; adopting it is the profile owner's decision.
- Never commit the `.json.bak` copies.

## Writing or changing a profile

- The file name is the agent `name`; workflows and `--agent` refer to it.
- Grant the narrowest `tools` and `permissions`. Patterns already here: file-only authors
  (`showdown-card-author`), shell agents limited to named commands (`showdown-seat-auditor`) and a write
  fence on scratch paths (`showdown-balancer`). When an agent runs as a sub-agent, the parent session's
  policy also applies and the stricter result wins
  ([configuration reference](https://kiro.dev/docs/custom-agents/configuration-reference/)).
- `resources` take `file://` paths, loaded at start, and `skill://` globs, loaded on demand.
- The Dec 4 `agents` row counts an agent only when it has a write tool, an `fs_write` allow list of
  fixed paths, a shell that is denied or limited to named commands, paths no other counted agent
  shares, and a tracked workflow or script that names it. Read the row with
  `node scripts/scorecard.mjs --offline`.
- goal.md's `scoping` line also needs a real native trigger observed for each agent. A passing
  configuration check is not that receipt.

Rerun the check after every edit and report its PASS line with the kiro-cli version it prints.
