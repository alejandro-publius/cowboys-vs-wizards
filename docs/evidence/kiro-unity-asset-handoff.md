# Kiro, Tripo and the Unity asset handoff

On December 4, 2026, Kiro CLI 3.8.2 called the project's `inspect_character_asset` MCP tool on the optimized Skeleton GLB. It also called Tripo's `tripo_make` MCP tool once to generate a new brass bell with a violet crystal. A fixed prompt-selection seed picked that prop from three briefs. The receipt records both tool calls and their file digests. [Native Kiro tool and Unity verification receipt](../../examples/unity-asset-handoff/site/receipt.json) · [Skeleton import history](kiro-character-assets.md)

## Verify the recorded hit

| Capture | Frame 59 at 30 fps | Frame 60 at 30 fps |
| --- | --- | --- |
| Original Showdown cinematic | Sheriff 3 life | Sheriff 1 life |
| Boot Hill Unity rebuild | Sheriff 3 life | Sheriff 1 life |
| Fresh sample in Unity | Skeleton 3 life, bell 3 life | Skeleton 1 life, bell 1 life |

The original and rebuild were checked by extracting frames 59 and 60 from the side-by-side clip and reading each HUD. Seed 7 records contact at 1.99 seconds. The first rendered frame at or after contact is frame 60. The fresh sample imported both actual GLBs through glTFast in Unity 6000.6.12f1 and checked their life indicators at both frames. This is a playback check for the recorded move. [Side-by-side MP4](../media/showdown-rune-cannon-unity-comparison.mp4) · [Seed-7 source](../../examples/unity-asset-handoff/Assets/ReplayEvidence.json) · [Reproduce the import](../../examples/unity-asset-handoff/README.md)

The bounty workflow requests a model brief along with its hunt and reward specs. Its verified Bone Marshal package contains that brief and an approval gate for future character production. The brass bell sample used its own prop brief. [Bounty workflow](../../.kiro/workflows/showdown-bounty-draft.workflow.json) · [Bone Marshal model brief](../../tasks/showdown-bounties/bone-marshal/model-brief.md) · [Bounty validation](antigravity-protected-agents-bounty-pipeline.md)
