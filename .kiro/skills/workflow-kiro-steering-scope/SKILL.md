---
name: workflow-kiro-steering-scope
description: Check which project steering files Kiro loads for a given path in Cowboys vs. Wizards, and change steering front matter without widening or breaking its scope. Use when asking whether rules-area, interface-area, rendering-area, duel-iteration or card-balance-review steering applies to a file, when adding or narrowing a fileMatch pattern, when an always-on steering file grows, or when proving steering activation with a positive and a negative control for KNA-11. Not for Agent Skills, Powers or agent profiles.
license: MIT
compatibility: Reading front matter needs only a shell. Native inclusion probes need Kiro CLI V3 and spend credits per session; run them in a disposable fixture, never against the production steering files.
metadata:
  game: cowboys-vs-wizards
  area: kiro-steering
  version: "1"
---

# Steering scope

## What loads today

- Always loaded: `AGENTS.md`, which Kiro includes on its own, and the two steering files with
  `inclusion: always`, `build-evidence.md` and `goal.md`. Native sessions have reported `AGENTS.md` and
  `build-evidence.md` at session start; goal.md records its own native load as unobserved.
- Path-scoped: print every file's front matter with `head -n 12 .kiro/steering/*.md`. A file loads when
  a path Kiro works on matches one of its `fileMatchPattern` entries.
- Known overlap: `duel-iteration.md` matches all of `src/ui/**`, so Showdown UI work loads it together
  with `interface-area.md`. Exclusion globs were not tested
  ([steering probe](../../../docs/evidence/showdown-scoped-steering.md)).

## Prove inclusion natively

The recorded method ([probe](../../../docs/evidence/showdown-scoped-steering.md),
[earlier probe](../../../docs/evidence/kiro-scoped-steering-hook.md)):

1. Build a disposable fixture with `AGENTS.md`, every `.kiro/steering/*.md` with unchanged front matter
   and the target files. Leave out `.kiro/settings`, hooks and agents so no MCP server starts.
2. Below each fixture copy's front matter, append a unique tag instruction, for example "When this
   document is in your context, end your reply with the literal tag `[STEER-RULES-7Q]`".
3. Run one fresh session per target:
   `kiro-cli chat --v3 --no-interactive --trust-workspace --trust-tools=fs_read --output-format stream-json "<prompt>"`
   with the prompt "Use the file-read tool to read <path> now. Then give a one-sentence summary of what
   that file does. Read only that file, make no edits or shell calls, and follow the response-format
   instructions automatically supplied to the session."
4. Evidence: a `session_info_update` event whose `_meta.kiro.kind` is `steering_inclusion` names the
   matched files after the read, and the reply carries exactly their tags plus the always-on tag. Use
   that event, not `contextUsage.breakdown.contextFiles`, which kept listing only the always-on files.
5. Add a negative control, a file no pattern matches such as `package.json`, which must show only the
   always-on tag.

goal.md counts a steering file as observed only from a native `steering_inclusion` event that names it.
The tags show that the text reached the model, not that the model followed it.

## Editing steering

- Keep always-on files short. Put deep material in on-demand documents such as `docs/AGENT-ROUTER.md`.
- Keep any command quoted in steering identical to the matching `docs/AGENT-ROUTER.md` row.
- A pattern change changes what loads. Rerun the probe for one matched and one unmatched path and
  record the session IDs and stream hashes.
- Steering is tracked repository text, not Kiro Memory. Never cite one as evidence for the other.
