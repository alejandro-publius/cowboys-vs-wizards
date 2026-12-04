# Replay an attack with your own models

Use Frontier Kit's Unity sample to try a new look on one recorded attack. Both models take the same hit, from three life to one, on the same sampled frame. The project includes the two sample models, the seed-7 Rune Cannon recording data, and the editor script that checks the result.

## Try the included example

1. Run `node prepare.mjs` in this directory. Node 22 or later is enough. The sample assets are included in the download. In a repository checkout the script uses `assets/models/skeleton.glb` for Variant A.
2. Open this directory in Unity Hub with Unity 6000.6.12f1. Unity Package Manager installs the pinned glTFast package on first open.
3. Choose **Frontier Kit → Build and verify replay scene**. Press Play, then select **Replay attack** or press **R**. Press **Space** to pause. The editor writes `proof-output/proof.json` and two frames, and saves the generated scene in `Assets/Scenes/ReplayAssetSwap.unity`.

The two views use the same recorded event at 1.99 seconds. At 30 fps, frame 59 shows three life and frame 60 shows one life. Unity verifies the life indicators on the two actual scene instances and hashes the imported GLBs. [Open the browser proof](https://alejandro-publius.github.io/cowboys-vs-wizards/unity-handoff/)

## Bring an asset you made

Export two self-contained GLB files from your asset tool. Use your own files as the arguments to `node prepare.mjs first.glb second.glb`, then rebuild the scene. The editor centers and scales each model to its troop tile, so the same replay can preview a different silhouette or prop without changing its contact event.

For an optional Kiro-assisted generation, connect your Tripo account with `npx --yes tripo-cli@0.11.5 login`. In the repository root, start `kiro-cli chat --v3 --agent frontier-asset-handoff`. Ask it to generate one original prop and provide its local GLB path. Run `node prepare.mjs` with that path and another GLB you own. The example works with the bundled models before you connect any generation account. [Tripo MCP setup](https://developers.tripo3d.ai/en/mcp) · [Unity GLB importer](https://docs.unity3d.com/Packages/com.unity.cloud.gltfast@6.12/manual/index.html)

For automation, pass `-batchmode -quit -projectPath <this-directory> -executeMethod FrontierKit.AssetHandoff.BuildHandoff.Run -logFile <output-log>` to the Unity editor executable. Keep graphics enabled to write the two proof renders.

## What was reproduced

- Kiro's `inspect_character_asset` tool audited the original Skeleton export at **59,999 triangles**. Kiro then generated the brass camp bell through Tripo's `tripo_make` MCP tool.
- Unity imported both GLBs through glTFast, grounded each on the same size tile, and displayed **3 → 1 life at frame 60** in both. [Run receipt](site/receipt.json)
- The existing original cinematic and Boot Hill rebuild are available side by side in the [Rune Cannon comparison](https://github.com/alejandro-publius/cowboys-vs-wizards/blob/main/docs/media/showdown-rune-cannon-unity-comparison.mp4).
- The [Bone Marshal model brief](https://github.com/alejandro-publius/cowboys-vs-wizards/blob/main/tasks/showdown-bounties/bone-marshal/model-brief.md) shows where model specs enter the separate bounty workflow. [Original GLB provenance](https://github.com/alejandro-publius/cowboys-vs-wizards/blob/main/docs/evidence/kiro-character-assets.md)
