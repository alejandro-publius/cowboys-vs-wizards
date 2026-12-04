---
name: workflow-kiro-power-install
description: Install, bind and test this repository's Kiro Powers, orb-duel-review and balance-gate, in an isolated Kiro home so the user's own installation stays unchanged. Use when reinstalling a Power after editing its package, binding orb-duel-review to a checkout, checking that an installed Power's tools come from the plugin and not from workspace MCP, or running the Power's test suite. Not for interpreting replay, ride or balance verdicts, which the Powers' own skills cover.
license: MIT
compatibility: kiro-cli 3.5 or later signed in, Node 22.18 or later. KIRO_HOME points the CLI at a separate Powers and settings home while sign-in stays in the default data directory. A native verification session spends credits.
metadata:
  game: cowboys-vs-wizards
  area: kiro-powers
  version: "1"
---

# Project Powers in an isolated profile

Sources: [package repair](../../../docs/evidence/kiro-power-package-fix.md) and
[installed Power on Showdown](../../../docs/evidence/showdown-installed-power.md).

## Test the source package

`node --test .kiro/powers/orb-duel-review/test/*.test.mjs` needs no install. CI runs the same command.

## Install and bind without touching ~/.kiro

```sh
iso=$(mktemp -d)
shasum -a 256 ~/.kiro/powers/installed.json   # before
KIRO_HOME="$iso" kiro-cli powers install "$PWD/.kiro/powers/orb-duel-review"
node .kiro/powers/orb-duel-review/setup.mjs "$PWD" "$iso/powers/data/orb-duel-review"
shasum -a 256 ~/.kiro/powers/installed.json   # after: must match
```

- Install copies the package; it is not a live link. Reinstall after every package edit.
- `setup.mjs <projectRoot> <PLUGIN_DATA dir>` validates the project, writes only `project.json` in that
  data directory and prints the bound checkout's Showdown engine fingerprint.
- The CLI may install a recommended Power as well; it added `firebase` in the recorded run. Note it.
- balance-gate: `KIRO_HOME="$iso" kiro-cli powers install "$PWD/.kiro/powers/balance-gate"`. In the IDE,
  use Powers, Add Custom Power, Import power from a folder.

## Verify the installed tools natively

Run with `KIRO_HOME="$iso"` from an empty directory outside every repository, so no workspace MCP
server can answer, and trust only `kiro_powers` plus the named tools in both forms
(`@orb-duel-review/review/<tool>` and `plugin::orb-duel-review::tool::review::<tool>`). The stream must
show plugin-namespace tool IDs and no workspace `tool::orb-duel-review::` ID. An install log is not an
activation: record a skill or tool activation separately from the installed package (KNA-11).

## Do not

Install into the default home, change `~/.kiro` settings or `.kiro/settings/mcp.json`, or uninstall the
user's copy unless asked. Delete the isolated home when the check is done.
