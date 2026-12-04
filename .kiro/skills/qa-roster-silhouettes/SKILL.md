---
name: qa-roster-silhouettes
description: Render the solid-black desktop and phone silhouettes of every Cowboys vs. Wizards Showdown board troop from its real game model and board camera, and compare pixel overlap with a saved baseline roster to find troops that may read alike. Use when a board troop model, rig, prop or the board camera changes, or someone asks whether two troops can be told apart at phone size. Not for update proposal reviews, approving art or designing a new character.
license: MIT
compatibility: Run from the repository root after npm ci (three). Node only, no browser. Writes roster.json and an HTML contact sheet to the --out directory under .artifacts/.
metadata:
  game: cowboys-vs-wizards
  version: "1"
  area: authored-art
---

# Roster silhouettes

The board troops are procedural Three.js rigs (`src/ui/showdown-3d/card-models.js`), not the GLB files. Silhouettes are rendered from those rigs with the board camera, with light, paint, UI and effects removed.

1. Baseline: run on the base commit (a separate worktree) and keep its roster.

   ```sh
   node scripts/showdown-silhouettes.mjs --out .artifacts/showdown-silhouettes-base
   ```

2. Candidate: run on the changed tree with the baseline.

   ```sh
   node scripts/showdown-silhouettes.mjs --out .artifacts/showdown-silhouettes --before .artifacts/showdown-silhouettes-base/roster.json
   ```

3. Open `.artifacts/showdown-silhouettes/Showdown_Roster_Silhouettes.html`. Each row shows the before and after masks at desktop and phone size, beside the two closest existing troops and their overlap.

## Read the numbers

Overlap is the number of shared black pixels divided by the black pixels in either mask. Report the troops whose phone overlap rose and the new highest pair. The recorded pass lowered the highest phone pair from 86% to 66% (Billy and Ranger). An exact duplicate mask is a defect. Any other overlap only tells a reviewer which pairs to compare.

## Report

The command lines, the roster count, each changed troop with its nearest two troops and overlaps before and after, and the contact sheet path.

## Limits

Masks are static frames, so they do not show recognition in motion or in a crowd. A person judges that. For a draft proposal's candidate troop, the `showdown-update-review` skill runs `scripts/check-showdown-proposal-silhouettes.mjs`; do not duplicate it here.

Sources: [docs/evidence/showdown-roster-silhouettes.md](../../../docs/evidence/showdown-roster-silhouettes.md) · [scripts/showdown-silhouettes.mjs](../../../scripts/showdown-silhouettes.mjs)
