# One Point
## A code-rendered spot for Cowboys vs. Wizards: Showdown

**21.20 seconds · 60 fps · 1920 × 1080 landscape and 1080 × 1920 portrait**

### Paste into your coding agent

Work inside the existing `alejandro-publius/cowboys-vs-wizards` repository. Build a separate 21.2-second promotional spot for **Showdown** and **Frontier Kit**. Start with the project’s illustrated art, its selection spur and its recorded Billy duel. Give the viewer one question to answer in the opening second: would they take one point off Billy’s attack? End with a designer deciding what ships. The longer judge walkthrough has its own master.

### The visual thread

Use one brass line across one uninterrupted camera flight. The eight-point spur slams down under Billy’s boot. A glint leaves one tooth, traces the Trail, draws the path of Billy’s shot, splits over the two possible Bone Wall outcomes, underlines the measured result and meets the spur again at the Showdown wordmark. Draw the line from one continuous world-space curve. Let foreground characters pass across it. Keep its position and direction continuous while the camera turns.

Use the warm ink, brass and plum of the Attacks Journal. The selection sprite supplies its own palette: ink `#3C1F1F`, copper `#B7612D`, brass `#FFC159` and highlight `#FFEBB3`. Preserve the pixel edges, the original wordmark and the poses painted by the project. Use depth of field on the background, light shutter blur on fast trails and crisp type at rest. Keep all action in a single stage. Give each station a distinct silhouette and room to breathe. Use Python, Pillow, NumPy and FFmpeg, or the repo’s Three.js renderer with a fixed clock. Render every frame in code from the source art.

### Frame-locked edit

Frames are zero-indexed, with an exclusive end. The last visible frame is 1271. The 19.20-second story ends on frame 1151 and the signature holds for the final 120 frames.

| Beat | Time | Frames | What the audience sees |
| --- | --- | --- | --- |
| 1 · Hook | 0.00–1.67 | 0–100 | Billy fills half the frame. The real selection spur lands hard at frame 10. A brass glint runs under **One point?** The impact has four frames of squash and a short recoil. |
| 2 · The Trail | 1.67–2.93 | 100–176 | The camera slips through the spur’s center to the illustrated Trail. Six brass studs follow the road. Boot Hill catches the light as the camera turns toward Billy. |
| 3 · Kiro’s proposal | 2.93–4.80 | 176–288 | Billy’s painted pose rises off the street. His attack reads **2 → 1**. The word **Proposed** stays attached to the one. Billy’s live card still hits for two. |
| 4 · Current rule | 4.80–7.20 | 288–432 | Billy and Bone Wall share the stage. A two-orb wall takes the shot. Two lights go out and its silhouette drops below the track. Hold **2 attack · Wall falls**. |
| 5 · Proposed rule | 7.20–9.33 | 432–560 | The camera follows a returning glint into the same deal. One light goes out. The wall and a single bright orb stay standing. Hold **1 attack · Wall holds**. |
| 6 · The replay | 9.33–11.40 | 560–684 | Pull back along the split. Put the outcomes on two branches of the very same turn: empty slot on one, Bone Wall with one orb on the other. The two branches meet at the seed. |
| 7 · The audit | 11.40–14.67 | 684–880 | The two rails become **59.8% → 51.9% Cowboy wins**. Hold both values and **100,000 bot duels** on screen. The audit covers 25,000 deals, both starting seats and both Billy versions. |
| 8 · The decision | 14.67–16.50 | 880–990 | The rails come together under **I decide what ships.** Let the last number settle before the type moves in. The designer has the final say. |
| 9 · Showdown | 16.50–19.20 | 990–1152 | Leave a breath. Billy and the Wizard face off. The spur lands on frame 1008. Reveal the original **Showdown** wordmark in the space between them. |
| 10 · Signature | 19.20–21.20 | 1152–1272 | Keep the camera and wordmark at rest. Hold **Play Showdown** and **alejandro-publius / cowboys-vs-wizards** for two seconds. End cleanly on frame 1271. |

### Voice and sound

Record one connected read in a warm, curious Western voice. Audition two reads of the same words. Keep the one that makes the opening sound like a real design question. Use the owner’s voice or an available stock voice for the review. A later ElevenLabs take can use the identical script and pause anchors.

> Would you take one point off Billy? Kiro would. At two, Bone Wall falls. At one, it holds. Same deal. A hundred thousand bot duels later, the Cowboys are closer to even. I decide what ships. Showdown.

Voice anchors: the opening question by 0.50 s, **two** near 4.80 s, **one** near 7.20 s, **same deal** near 9.33 s, **a hundred thousand** near 11.40 s, **I decide** near 14.67 s, **Showdown** near 17.33 s. Align picture hits to the selected take at its natural pauses.

Write a short original cue at 100 BPM. Use a muted steel-string figure and a low open D for the Western side. Answer it with a glassy fifth for Bone Wall. Add a dry heel tap at 7.20 s, pull the score back at 16.50 s, and let the final chord ring through the signature. Give the spur a metal tick, each orb a distinct pitch and the shot a short editorial impact. Reserve the game’s Rune Cannon audio for an appearance of the Wizard. Target dialogue around −16 LUFS, score at least 12 dB below speech, and a master around −14 LUFS with a −1.25 dBTP ceiling.

### Formats and review

Compose landscape for a left-to-right read. In portrait, move the portraits to opposite heights, stack the comparison and keep the numbers in the central 80% of the frame. Reproject the same world and render both sizes through their own camera. Keep the final lockup clear of the phone’s top and bottom interface. Read the numbers at a 360 px display width.

Review the brief and asset sheet, then the voice and timing, then the first camera pass. Scrub frame 10, both orb hits and frame 1008. Check both aspect ratios and the last two seconds with the sound muted. Deliver the two 60 fps MP4s, the editable render source and a timed transcript. Offer layered audio stems or a Resolve timeline when the editor needs them.

### Sources in this repo

| Use | Source |
| --- | --- |
| Billy’s idle and shooting poses | [Original sprite sheet](../../../assets/scenes/billy-poses.webp) |
| Bone Wall, Wizard, Trail and town | [Actor art](../../../assets/scenes/actors) · [Frontier Atlas](../../../assets/scenes/frontier-atlas.webp) · [Illustrated street](../../../assets/scenes/showdown-storybook.webp) |
| Spur, mark and lettering | [Selection spur](../../../src/ui/showdown-3d/selection-spur.js) · [Showdown wordmark](../../../assets/menu/attack-gallery/brand.webp) · [MEK Sans](../../../assets/fonts/mek-sans) · [Barlow Condensed](../../../assets/fonts/barlow-condensed) |
| Turn-seven shot on seed 726421019 | [Billy and Bone Wall](../../evidence/billy-replay.md) · [Replay Inspector](../../../apps/replay-inspector) |
| Rates, sample size and proposal status | [Paired audit](../../evidence/billy-seat-audit/README.md) · [Tracked counts](../../evidence/billy-seat-audit/result.json) · [Kiro’s proposal](../../evidence/kiro-contest-run.md#balance-run) |
| Wizard’s recorded cue | [Combat audio credits](../../../assets/audio/README.md) |

The percentage labels are rounded. The exact rates are 59.792% and 51.920%. Kiro proposed the change. The published audit measures bot games, and the designer chooses whether to release the proposal.
