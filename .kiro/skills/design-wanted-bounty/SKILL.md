---
name: design-wanted-bounty
description: Draft or check a new Cowboys vs. Wizards Showdown Wanted boss package (bounty.json, reward.md, portrait-brief.md, model-brief.md under tasks/showdown-bounties/<id>/) and verify escort-deck legality, five progressive hunts, reward compatibility and seeded winnability with scripts/verify-showdown-bounty-draft.mjs. Use when a designer wants a new Wanted outlaw or boss, asks whether a hunt ladder is winnable, or whether a boss reward is safe for saves. Not for weekly update proposals in tasks/showdown-updates (use showdown-update-review).
license: MIT
compatibility: Run from the repository root with Node. The verifier reads src/game/showdown/ and the package, and writes nothing. Requirements SBP-4 to SBP-7 in .kiro/specs/showdown-bounty-pipeline/requirements.md.
metadata:
  game: cowboys-vs-wizards
  area: content
  version: "1"
---

# Wanted boss package

Shipped bosses are `BOUNTIES` in `src/game/showdown/progress.js`: the Lantern Wraith stands on the
board from the start, the Graveyard Dragon lands on turn 4. Five wins capture the boss card
(rulebook section 12 calls it Legendary). Worked package: `tasks/showdown-bounties/bone-marshal/`.

## bounty.json (checked by the verifier)

| Field | Rule |
| --- | --- |
| `id`, `name` | kebab-case id; the name must not collide with a shipped bounty |
| `boss` | an existing Wizard troop in `TYPES` |
| `reward` | an existing Cowboy card in `TYPES` |
| `entrance` | `"board"` (no `lands`) or `"lands"` with `lands` 2..8 |
| `lesson` | the boss threat in plain words |
| `hunts` | exactly 5: `level` 0, 1, 1.5 or 2; `base` 3..6; boss `orbs` 1..12; level and orbs never decrease |
| `deck` | 16 Wizard cards, positive counts within each card's rarity cap |

`reward.md`, `portrait-brief.md` and `model-brief.md` must each be a reviewable brief (at least 40
characters). Briefs are text only: new art or models are planned with the user first (AGENTS.md).

## Verify

```sh
node scripts/verify-showdown-bounty-draft.mjs prepare tasks/showdown-bounties/bone-marshal
node scripts/verify-showdown-bounty-draft.mjs verify tasks/showdown-bounties/bone-marshal
node scripts/verify-showdown-bounty-draft.mjs verify tasks/showdown-bounties/bone-marshal --seeds 100
node --test tests/game/showdown-bounty-draft.test.js
```

`verify` plays every hunt against the post-Trail Cowboy deck on seeds `0..n-1` (default 24, at most
500) and prints JSON with `ok`, `problems`, `stages` and `rewardCompatibility`. Exit 0 valid, 1
problems, 2 usage. At `66eac18` Bone Marshal was `ok: true` with 23, 23, 23, 23 and 22 Cowboy wins of
24, and three reward risks: Mounted Billy is Rare, not Legendary; it is already earnable; at its
copy limit `settle()` adds one more and `migrate()` would reset the save. The test file passed 10 tests.

`prepare` without a directory reads `tasks/showdown-bounties/active-brief.json` (`{id, brief}`) or
falls back to Bone Marshal.

## Agents and next checks

The `showdown-bounty-draft` workflow runs `showdown-bounty-drafter` (writes only under
`tasks/showdown-bounties/`) and the read-only `showdown-bounty-reviewer`. After `ok: true`: test the
boss's counterplay at one fixed position (design-decision-branch) and the reward path
(design-reward-economy). A near-certain win on every hunt is a finding too. Nothing here touches
`src/game/`; adding a boss to the game is Fable's and Alex's decision.
