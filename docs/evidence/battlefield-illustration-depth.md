# Battlefield ground illustrations

Codex painted the playable terrain in the illustrated Showdown build using the game's existing palettes, landmarks and terrain mesh. Each field draws its surface once when the board loads. The ground follows the camera and stops at the creek banks. Boot Hill’s dirt and ruined court retain separate materials.

| Battlefield | Detail visible during a match |
| --- | --- |
| Boot Hill | Paired wagon ruts in the dirt and slate chips at the wizard court |
| Raven Roost | Moss, reed clumps and a worn approach to the timber crossing |
| The Bone Fence | A procession of broken slabs through patches of purple soil |
| Imp Hollow | Raised timber ore hopper and a loaded wagon on a trestle above the cinder beds |
| The Hexed Mile | Heather sprigs and worn stepping stones around the paved road |
| Dragon’s Roost | A broken ridge viaduct above the three-toed tracks and egg clutch |

The [six-field gallery](../media/six-trail-battlefields.webp) shows the running contest build at 1080 × 704. Boot Hill uses `?practice=0`, Dragon’s Roost uses `?turn=dragon-c5`, and the four middle fields use `?even-fight=1&battlefield=FIELD-ID&seed=0`. Each capture waited for the named field, its WebGL canvas and a playable hand. The same routes were also captured from base commit `33ea9ff` for comparison. At 390 × 844, selecting the first available hand card by keyboard summoned the Sheriff.

The focused field-registration and board-zone suites passed four tests. No external terrain images or art assets were added.
