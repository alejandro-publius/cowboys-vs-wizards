---
name: workflow-kiro-skill-authoring
description: Write, check and activation-test a native Agent Skill under .kiro/skills in Cowboys vs. Wizards. Use when adding or renaming a SKILL.md, tightening a skill description so it activates on the right requests and not on its neighbours, checking name, description, compatibility, metadata and link rules with the bundled checker, or recording whether a fresh Kiro session loaded the skill. Not for steering files, Powers or agent profiles.
license: MIT
compatibility: Node 22.18 or later for the bundled checker. Activation probes need Kiro CLI and spend credits; a skill added during a session is not in that session's catalogue.
metadata:
  game: cowboys-vs-wizards
  area: kiro-skills
  version: "1"
---

# Agent Skills in this repository

## Format

From the [Kiro skills docs](https://kiro.dev/docs/skills/) and the
[Agent Skills specification](https://agentskills.io/specification):

- `.kiro/skills/<name>/SKILL.md`: YAML front matter, then Markdown. `name` equals the folder and uses
  lowercase letters, digits and single hyphens, at most 64 characters.
- `description`, at most 1024 characters, says what the skill does and when to use it. Kiro loads only
  name and description at startup; the body loads on activation or as the `/name` slash command.
- Optional `license`, `compatibility` (at most 500 characters) and `metadata`, a map of strings to
  strings (quote numbers, as in `version: "1"`).
- Keep the body short and actionable. Long reference material goes in `references/`, deterministic
  checks in `scripts/`.

## Check

`node .kiro/skills/workflow-kiro-skill-authoring/scripts/check-skills.mjs [path/to/SKILL.md ...]`

Without arguments it checks every `.kiro/skills/*/SKILL.md`, and `.agents/skills/*/SKILL.md` if present,
from the repository root: front matter present and closed, known fields only, the name rules and folder
match, duplicate names, length limits, metadata values YAML would not load as strings, plain values YAML
would misread (`: ` or ` #` inside, or a leading indicator character), angle brackets in a description,
and relative links that do not resolve. Exit 0 clean; 1 problems, one per line; 2 usage error. It reads
only the YAML subset this repository uses and reports anything else instead of guessing. Once the files
are in the Git index, `node scripts/check-links.mjs` also checks link anchors.

## Description review

- Lead with the job and the repository tool, then "Use when" with the words people type, then
  "Not for" naming the neighbouring skill.
- Before adding a skill, compare with the existing descriptions: `spec-acceptance`, `showdown-practice`,
  `showdown-update-review`, the `orb-duel-review` plugin skills and the `workflow-*` skills.
- Put exact commands, paths and exit codes in the body, each traceable to a script, doc or receipt.

## Activation probe

The recorded method is in [the practice skill evidence](../../../docs/evidence/showdown-practice-skill.md):

1. One fresh session per prompt. Prompts never name the skill: one positive, one wrong-input and one
   unrelated negative prompt.
2. V3 load signal: a `disclose_context` call titled "Load skill: <name>" for resource `skill::<name>`.
   V2 signal: a read of the SKILL.md. With `--no-interactive`, trust `disclose_context` or the load is
   denied.
3. Record the SKILL.md SHA-256, client, engine, session IDs and answers. One client is not cross-client
   proof, and a load does not prove the answer followed the skill.
