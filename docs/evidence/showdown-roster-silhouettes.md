# Showdown roster silhouettes

The roster pass covers all 19 playable board troops, including the two captured variants, Covered Wagon and Bone Wall. The comparison uses the existing Showdown art and board camera. Every troop changed its outline in the desktop and phone masks. The before rows use the models at `87848a5`, before the Wizard pilot.

| # | Character | Before | After |
| --- | --- | --- | --- |
| 1 | Sheriff | A low curled brim and long coat. | Wider, higher-curled brim gives the Sheriff a broader outline. |
| 2 | Billy | Compact hat and shoulders close to Ranger’s outline. | A trailing teal scarf breaks one shoulder line. |
| 3 | Mounted Billy | Rider and saddle details merged into the horse profile. | A longer diagonal saber and flared saddle cloth distinguish him from Outrider. |
| 4 | Captured Dragon | Wing tips and cutouts looked like Dragon’s. | Lower, rounder wings fold farther over the body. |
| 5 | Captured Wraith | Bound hands and lantern sat over the shroud. | A loop of lead rope projects out from the bound hands. |
| 6 | Covered Wagon | The low roof was close to Bone Wall’s profile. | A higher, rounder canvas canopy reads as a wagon. |
| 7 | Outrider | Scouting gear blended into the rider. | A bedroll rises and leans behind the rider. |
| 8 | Dynamiter | The charge and raised hand were close to his hat. | The throwing arm holds a thicker charge farther out, with its fuse attached. |
| 9 | Ranger | A short rifle tucked behind the torso. | A long diagonal rifle projects outside the brim. |
| 10 | Gatling Crew | The central housing sat low between the crew. | A taller capped housing breaks the outline above the barrels. |
| 11 | Skeleton | Both shoulders were nearly the same width. | An oversized rusted pauldron makes one shoulder heavier. |
| 12 | Wizard | A thin vertical staff and tiny gem hugged the robe. | An outward-leaning fork frames the existing crystal. |
| 13 | Dragon | The wing peaks and cutouts were shallow. | Taller, sharper wing peaks and deeper gaps create a jagged upper edge. |
| 14 | Lantern Wraith | The lantern hugged the shroud. | An extended sleeve holds the lantern farther out with a gap beside the body. |
| 15 | Imp | Short ears and a thin tail got lost at distance. | Broader ears and a thicker arrow-tail sharpen the outline. |
| 16 | Bone Wall | A mostly flat top read like Covered Wagon’s roof. | Pointed end posts give the wall a battlement-shaped top. |
| 17 | Raven Familiar | The outer feathers had a low wing profile. | Wider, upswept tips frame the bird. |
| 18 | Headless Horseman | The short cape blended into the torso. | The cape streams behind the rider, leaving the empty collar readable. |
| 19 | Jack-o’-Lantern | Thin straight arms could vanish at phone scale. | Thicker upturned branches give the scarecrow a distinct stance. |

## Reproduce the contact sheet

```sh
node scripts/showdown-silhouettes.mjs --out .artifacts/showdown-silhouettes
```

Open the resulting HTML for the solid-black contact sheet. The JSON includes each pixel mask and the two closest existing silhouettes for each viewport. The renderer uses each troop’s real game model and board scaling with light, paint, UI and effects removed. Overlap divides shared black pixels by all black pixels in either mask. It helps pick comparisons to review. A person still checks recognition when the pieces are in motion or surrounded by other troops.

The phone overlap for Billy and Ranger fell from 86% to 66%. Covered Wagon and Bone Wall fell from 77% to 64%. Mounted Billy and Outrider fell from 56% to 52%. The highest pairwise phone overlap in the roster went from 86% to 66%.

The [update proposal workflow](../design/showdown-update-proposals.md#review-character-silhouettes) carries those comparisons into future drafts and asks developers to verify the implemented character at both sizes.

## Native Kiro proposal trial

Kiro CLI on Claude Opus 5.5 completed session `sess_e33abf9b-f241-499f-8c52-deb0b208db59` with a `showdown-update/2` draft. The Gravedigger concept uses a diagonal shovel that leaves a triangle of empty space above the shoulder. Kiro chose Bone Wall and Dynamiter for comparison. This was a visual proposal only.

The local validator accepted that plan, rejected a draft with the plan removed, and rejected a troop-card plan that omitted its referenced troop. A synthetic approval matched the original plan and became stale after editing the silhouette cue. The older Rail Yard report still regenerates byte for byte.
