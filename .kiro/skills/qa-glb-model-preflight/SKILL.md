---
name: qa-glb-model-preflight
description: Run the read-only structural preflight on the Cowboys vs. Wizards GLB models and clips, giving byte, mesh, vertex, triangle, skin, joint and clip counts, the skinned-clip check for the Dragon and Mounted Billy, and their digests against the recorded Blender exports. Use when assets/models/ changes, a clip or rig is replaced, or someone asks whether a model still carries its attack and idle clips or has grown. Not for judging motion quality, grip, skin weights or appearance.
license: MIT
compatibility: Node built-ins only, no npm install. Reads assets/models/*.glb and never decodes images or writes files. The Power tool inspect_character_asset gives the same inventory for one board character.
metadata:
  game: cowboys-vs-wizards
  version: "1"
  area: authored-art
---

# GLB model preflight

Read-only. Preserve the original Tripo GLBs. The game's Dragon and Mounted Billy GLBs contain exported attack clips, which earlier Kiro work authored, not Tripo.

```sh
node scripts/audit-assets.mjs
node scripts/check-sourced-animation.mjs assets/models/dragon.glb assets/models/mounted-billy.glb
node --test tests/assets/audit.test.mjs tests/assets/sourced-animation.test.mjs
```

## Read the output

- `audit-assets` prints one table row per GLB and ends with `14 .glb files, 0 invalid`. A count is "unknown", never 0, when the JSON does not pin it down (Draco, no POSITION accessor, a non-triangle mode).
- `check-sourced-animation` prints PASS, the SHA-256, skins, joints, clips and their durations for each file. It ends with `2/2 file(s) passed structural checks (structure only; not motion quality)`. Exit 1 means a file failed or uses an unsupported feature.
- Expected clips: `dragon.glb` has `dragon_attack` and `dragon_idle` on 1 skin with 12 joints. `mounted-billy.glb` has `mounted_attack` and `mounted_idle` on 1 skin with 11 joints. The other models have no skin and no clips.
- Digests: `dragon.glb` should be `8d17261b…` and `mounted-billy.glb` should be `22ebf3bc…`, the rigged Blender exports in `docs/evidence/kiro-project-assets-closeout.md`. Full hashes are in `docs/evidence/project-assets-manifest.json`.

## Report

The table, PASS or FAIL per clip file, both digests compared with the recorded ones, and any count that changed against the last recorded audit. `npm test` runs the same clip preflight after the Node suites.

## Limits

The check proves the arrays are well formed and in range. It does not prove good movement, foot contact, skin weights or visual quality. Animation review follows `docs/character-animation-plan.md` with the user.

Sources: [scripts/audit-assets.mjs](../../../scripts/audit-assets.mjs) · [scripts/check-sourced-animation.mjs](../../../scripts/check-sourced-animation.mjs) · [docs/evidence/kiro-release-animation-preflight.md](../../../docs/evidence/kiro-release-animation-preflight.md) · [docs/evidence/kiro-character-assets.md](../../../docs/evidence/kiro-character-assets.md)
