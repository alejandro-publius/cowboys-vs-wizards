# A-026 Mounted Billy Blender round trip: independent check

Kiro CLI wrote this note in session `sess_31909074-dccf-4808-ace3-dc81cef64c19` (model claude-opus-5.5) on 2026-11-30 at 19:57 PST (America/Los_Angeles). It independently rechecked the coordinator’s Blender run against the tracked asset at commit `26027df`. The shipped asset stayed byte-identical.

[The recorded manifest](showdown-mounted-billy-roundtrip/roundtrip-result.json) contains the two GLB digests and the before-and-after camera hashes. Codex ran Blender 5.2.0 LTS to import the shipped GLB, export a QA copy and import that copy. Fixed orthographic silhouettes at frame 1 matched in both views.

| Camera | Shipped model | Round-trip copy |
| --- | --- | --- |
| Front | ![Front source](showdown-mounted-billy-roundtrip/front-source.png) | ![Front copy](showdown-mounted-billy-roundtrip/front-roundtrip.png) |
| Side | ![Side source](showdown-mounted-billy-roundtrip/side-source.png) | ![Side copy](showdown-mounted-billy-roundtrip/side-roundtrip.png) |

## Starting point

The controlled starting point is the shipped `assets/models/mounted-billy.glb`, last changed in `44e2729` ("Ship the Kiro-authored Dragon and Mounted Billy attacks"). The check does not start from an original Tripo export. The file had no working-tree changes during this check. Its digest and byte count match `docs/evidence/project-assets-manifest.json` and the report. Its clips are the Kiro-authored attack and idle described in [kiro-character-assets.md](kiro-character-assets.md).

The Tripo source and license items remain open and are tracked separately. The manifest records the Tripo exports' provenance as "license terms not recorded in repo". This round trip does not settle either item.

## Hashes rechecked with `shasum -a 256`

Every value matches the report.

| File | SHA-256 | Report field |
| --- | --- | --- |
| `assets/models/mounted-billy.glb` (4,191,200 bytes) | `22ebf3bcd2c9b81e2a1ff2ece93ecaeb3abb28d47d9725f9b9a7df8e11bdc8f7` | `sourceSha256`, `sourceBytes` |
| `mounted-billy-roundtrip.glb` (4,151,220 bytes) | `5510acea2b9a03a6654eb897bc5562c385d0f022dc5349574c0199caf9331ba7` | `derivedSha256`, `derivedBytes` |
| `front-source.png` | `bedffbd759b67bb0b072838ddb2c05846f3cc6212a3b177c24041f30c66af1c8` | `front.sourcePngSha256` |
| `front-roundtrip.png` | `449ef9e86470101524e39d2266ad6d31881c0bf0ad2ed50d8caccbd3def1f885` | `front.roundTripPngSha256` |
| `side-source.png` | `b85b5cb557cc917e9dc839f54b9a3bcdd1d369fd477410effd6debeeba12e9b3` | `side.sourcePngSha256` |
| `side-roundtrip.png` | `b072bf025efa53d0097f337251b0cd6023c44ecb6a1faa05bf271dc988c7b783` | `side.roundTripPngSha256` |

Each source and round-trip PNG pair has the same byte size (front 11,368, side 12,101) but a different digest. The pass criterion is the alpha-mask overlap, not byte equality. I did not decode the PNGs, so the 1,069 and 1,249 pixel counts and the 1.0 overlap come from the report and were not re-measured here.

## Structural check

The command was `node scripts/check-sourced-animation.mjs <glb>` on Node v26.0.0. Both files exited 0 with `PASS`.

| | Shipped GLB | Round-trip copy |
| --- | --- | --- |
| Skins / joint nodes | 1 / 11 | 1 / 11 |
| Embedded images | 3 | 3 |
| Animations | `mounted_attack`, `mounted_idle` | `mounted_attack`, `mounted_idle` |
| Channels (on skin joints) | 66 (66) | 66 (66) |
| Durations reported | 1.4667 s, 2.4 s | 1.4583 s, 2.375 s |

The checker validates structure only. It does not judge motion quality, foot contact or skin weights.

### Measured difference

I read the animation sampler input accessors from each file's GLB JSON chunk with a read-only `node -e` one-liner. The one-liner is not saved.

| Clip | Shipped GLB keys | Round-trip copy keys | End-time change |
| --- | --- | --- | --- |
| `mounted_attack` | 33 LINEAR samplers, 45 keys each, 0 to 1.466667 s (1/30 s spacing) | 18 with 36 keys or fewer and 15 STEP with 2 keys; full tracks 0 to 1.458333 s (1/24 s spacing) | −0.008333 s |
| `mounted_idle` | 33 LINEAR samplers, 73 keys each, 0 to 2.4 s (1/30 s spacing) | 25 with 58 keys or fewer and 8 STEP with 2 keys; full tracks 0 to 2.375 s (1/24 s spacing) | −0.025 s |

Breakdown of the round-trip samplers:

- `mounted_attack`: 5 LINEAR with 36 keys, 13 LINEAR with 2 keys and 15 STEP with 2 keys.
- `mounted_idle`: 8 LINEAR with 58 keys, 17 LINEAR with 2 keys and 8 STEP with 2 keys.

The export resampled both clips from 30 fps keys to 24 fps keys. It also collapsed constant channels to 2-key tracks. The accessor count fell from 75 to 72.

Each clip lost its fractional final frame:

- Attack: 1.4667 s is 35.2 frames at 24 fps, and the copy ends at frame 35.
- Idle: 2.4 s is 57.6 frames at 24 fps, and the copy ends at frame 57.

Both files name the same generator, Khronos glTF Blender I/O v5.2.39.

The resampling probably comes from the script's `read_factory_settings(use_empty=True)`, which leaves the scene at Blender's default 24 fps. This is an inference from the 1/24 s key spacing and was not tested.

Some effects of the truncation were not measured:

- whether the idle loop's first and last poses still match in the copy;
- the copy's pose error against the shipped clips;
- whether the attack contact at frame 20 at 30 fps (0.6667 s, which is frame 16 at 24 fps) keeps the same pose.

The silhouette comparison covers frame 1 only, so it cannot detect timing changes. The QA copy is a review derivative and must not replace the shipped GLB.

## Reproduce the fixed-camera round trip

Requirements:

- Blender 5.2.0 LTS. This machine reports `Blender 5.2.0 LTS` from `/Applications/Blender.app/Contents/MacOS/Blender --version`.
- The [recorded round-trip script](showdown-mounted-billy-roundtrip/roundtrip-check.py).

Write to a new scratch directory so the recorded batch is not overwritten:

```sh
/Applications/Blender.app/Contents/MacOS/Blender --background \
  --factory-startup --python-exit-code 2 --python docs/evidence/showdown-mounted-billy-roundtrip/roundtrip-check.py -- \
  assets/models/mounted-billy.glb .artifacts/mounted-billy-roundtrip-rerun
shasum -a 256 assets/models/mounted-billy.glb   # must still be 22ebf3bc…dc8f7
node scripts/check-sourced-animation.mjs assets/models/mounted-billy.glb \
  .artifacts/mounted-billy-roundtrip-rerun/mounted-billy-roundtrip.glb
```

The script performs these steps:

1. It resets to an empty factory scene, imports the shipped GLB and sets frame 1.
2. It computes the evaluated mesh bounds. The ortho scale is the largest bound extent × 1.35.
3. It exports `mounted-billy-roundtrip.glb`.
4. It renders the imported source with an emission-override silhouette. Render settings are Cycles on CPU, 8 samples, 3 fixed threads, 160×160 RGBA with a transparent film.
5. It places two cameras at 4 × extent from the bounds center: front on `(0, -1, 0.22)` and side on `(1, 0, 0.22)`, both normalized.
6. It re-imports the copy and renders the same cameras.
7. It thresholds alpha at 0.5 and asserts a union above 100 pixels and an intersection over union of at least 0.99 for each view.
8. It asserts the source digest is unchanged and writes `roundtrip-result.json`.

A failed assertion stops Blender with a traceback.

PNG digests may differ on another machine or Blender build. Compare the overlap, the pixel counts and the GLB digests instead.

## Scope

Codex ran the Blender export and camera measurements. Kiro independently
verified the six digests, both structural passes, and the shorter animation
timings. The QA derivative stays in scratch. Motion quality, in-game
appearance, and original Tripo licensing still have separate checks.
