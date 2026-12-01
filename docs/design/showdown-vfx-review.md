# Showdown combat effects

Five Antigravity CLI workers reviewed the `232b524` Showdown source and available captures on Gemini 4 Neon XHigh. They covered Singularity, Rune Cannon, attack contrast, board composition, and the Kiro developer review. This handoff combines those proposals with Codex’s new desktop Singularity capture. The suggested effect changes still need visual review on the live board.

## Start with Singularity

At the board camera, the Sheriff replay already pulls the models out of their slots and changes all three orb counts at contact. In the captured impact frame, two Sheriff silhouettes approach each other near the lens while the foreground labels stay behind. Use that frame to compare two motion treatments.

| Treatment | What the player sees | What to measure |
| --- | --- | --- |
| **Preferred. Pull before lift** | The targeted troop braces over the ground tell, then its hips move inward before it rises. Try about a third of a world unit of lift and a 380–480 ms return after contact. Cap how far adjacent silhouettes can converge in the area preview. | At phone and desktop sizes, someone can point to the affected troop before contact. The one orb changes at the existing contact event. A surviving figure finishes back in its slot. |
| **Alternate. Strengthen the existing effect** | Keep the existing troop pose and first make the same pull easier to see with directional debris and a smaller lens during the approach. | The same target remains identifiable with the background and camera held constant. Reject the variant if the effect competes with the orb or the troop silhouette. |

Use **Watch one target** as the live card reference. The three-Sheriff and Skeleton/Dragon replays are gallery studies for an area variant. Run both motion modes and hold the rule fixed. Reduced motion should still expose the affected troop and outcome. The existing test covers area outcomes and the presence of the targeted choice. [Current Chrome recheck](../evidence/showdown-singularity-gallery-recheck.md) · [Preview setup](../../src/ui/showdown-3d/attack-preview.js)

The first pass implements pull before lift in the illustrated renderer. The Sheriff braces, leads with his hips, rises by at most 0.34 world units, then returns to his slot. The area preview caps travel across the row and uses a lighter vignette. Desktop Chrome verified the single-target orb change, simultaneous area hits, Skeleton’s burial and Dragon’s survival, and both area outcomes with reduced motion. The normal rules still use the single-target spell.

## Give the other attacks distinct motion

| Effect | Proposed change | Acceptance |
| --- | --- | --- |
| Rune Cannon | Let the three brass gates settle before release. Define a bright travelling head with a thinner trail and flash each gate only as the head crosses it. Preserve the existing 1,440 ms contact beat for the first comparison. | Check the gallery close-up and the live Wizard attack animation on a Base and an opposing troop. The head crosses all three gates in order and the target reacts at contact. |
| Hellfire | Use the space above occupied slots, with brief ground tells and vertical strikes. Try narrower columns and a shorter ground flare behind the occupied figures when using the live-board camera. | On Boot Hill and The Bone Fence, the affected slots are easy to count and the orb row stays readable. The effect preserves the recorded hit results on the unaffected slots. |
| Dynamiter | Give the charge a readable curved flight, a short fuse tell and a contained ground burst on its destination. | The viewer can follow the charge to the destination before the burst. The blast reads as a thrown charge instead of a strike falling from above. |
| Gatling Sweep | Move muzzle and tracer emphasis across the enemy line in the existing target order. Shorten lingering flashes so the next slot stays visible. | The visual sequence follows the existing affected targets. The sweep reads across the line, distinct from the one-point Dynamiter burst. |

Use the same live-board camera for before and after, with a separate gallery comparison. The board review identified Hellfire column overlap and floor-orb visibility as the first composition test. Compare an early tell, the contact frame, and recovery in portrait and desktop. Keep the gallery framing intact in that experiment. [Effect renderer](../../src/ui/showdown-3d/combat-effects.js) · [Rune Cannon](../../src/ui/showdown-3d/rune-cannon.js) · [Combat event mapping](../../src/ui/showdown-3d/event-positions.js)

## Send the evidence through Kiro

Have the existing proposal-review Skill name the live card, the gallery mode, the intended readable cue, the affected slots, and the expected change at contact. Start with the existing attack-cue and Singularity browser commands. The current cue command covers five combat fixtures. A future targeted-spell fixture needs to assert contact timing and catch an early orb change before it can stand in for a visual-effects preflight.

Record the proposal fingerprint, inspected commit, build digest, route, viewport, motion setting, and before, contact, and recovery captures beside the developer queue entry. Kiro can flag stale evidence by comparing those identifiers. Alex reviews the pixels and chooses the treatment. A staged rules decision is necessary only if the playable card changes. [Existing proposal workflow](showdown-update-proposals.md) · [Attack cue check](../../scripts/check-showdown-attack-cues.mjs)
