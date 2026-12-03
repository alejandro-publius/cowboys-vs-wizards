# Showdown in 3D

Build the illustrated release with `npm ci` and `npm run build -- --diorama --contest`.
Open `dist/cowboys-vs-wizards-showdown-3d.html` for the retro title. **Play**
opens the Outrider’s Ride or Fight decision on a fresh career. **Modes** opens
Campaign and Even Fight. **Attacks** opens the replay and Update Arcs galleries. Use `?board=1` to open the available Trail duel directly
and add `&seed=0` for a reproducible deal. Recorded positions such as
`?turn=dragon-c5` and `?outrider=case-e` retain their own entry points.

The pixel-rendered terrain fills the battlefield viewport. The Camp and Saloon
use WebP views of their sets, embedded for offline play. The hand and gallery
share one embedded atlas. Each Dragon and Wraith card has its own faction
painting. The Wanted bills use their transparent poster sprites. Attacks use
the same contact events as the rules engine.

The Cowboy and Wizard districts frame three troop spaces, two face-down trap
spaces, a Base, a deck and a graveyard per side, and one shared Location. The
native Showdown buttons handle all moves. The 3D scene reads the current
seat-safe board and points its effects at the slots named by Showdown events.
On narrow screens the same controls flow below the 3D scene. If WebGL is
unavailable, the normal board controls continue to work.

The terrain and geometry carry forward the Boot Hill split-board work in
`9ac122f`. Our Castle's renderer and palette are carried over byte for byte.
The second and third Trail duels switch to Raven Roost's pine ravine and The
Bone Fence's graveyard. Both extend the scenery beyond the original table
footprint and share the same playable coordinates, inputs and combat timeline.
Camp rematches and the Outrider replay use the recorded duel's location.
From the title or a match, open **Card gallery** to rotate each of Showdown's
30 card subjects. The gallery also opens directly at `?gallery=1` and shows
the matching subject, scene, and visual cue from
[Fable's art direction](../../../prototypes/showdown/ART-DIRECTION.md).

The gallery and board use the miniatures. In the hand, troops use their
Character Book sprites. Spells and traps use their Attack Journal artwork.
Gear and locations keep their paintings. The book inspector and other printed cards share a six-column
portrait sheet in `TYPES` catalog order, including the cards that fly onto the
table. The source paintings are in `assets/cards/illustrated/`. The captured
creatures have frontier paintings, and their Wizard forms have moonlit paintings. Golden Ward layers the Attacks gallery’s gold shield over
the Boneyard painting. Repack the sheet with
`python3 scripts/pack-card-portraits.py` (Pillow). Traps stay face down on the
board until Showdown reveals them.

The Character Book shares the Attacks journal’s masthead, faction rail and
parchment inspector. Its type filters cover every card on the selected shelf.
Opening a Character Book entry or selecting a card in hand sends one
reflection across its artwork. Captured Dragon catches the strongest light along
the edges of its painting, leaving the face and wings legible. Reduced motion gives the card a static finish. The title painting's
bullet sparks and crystal glint share a six-second loop.

[Captured Dragon foil comparison](../../../docs/media/showdown-card-foil.webp) ·
[Captured Wraith](../../../docs/media/showdown-captured-wraith.webp) ·
[Cards in a duel](../../../docs/media/showdown-painted-hand.webp) ·
[Title loop](../../../docs/media/showdown-title-loop.webp)

In **Card gallery**, select a troop to watch its attack, or select
**Watch all troops** to play the roster in order. Ride and Last Stand have
separate examples. Bone Wall demonstrates Guard. These use isolated
Showdown fixtures and the same playback as a match. The reduced-motion
setting shows the resolved board and event text.

Troops that cost one tribute have small faction-colored embers. Troops
that cost two tributes have a fuller, taller ring of pixel flames.

The board uses the Saloon and Rune Gateway for the Bases. Their porch
lanterns and runes follow the actual orb count. The rail siding, Boot Hill
plots, corral, telegraph, crypts and flagstones follow Fable's expanded
presentation brief. The board keeps clear paths around the troop pads.

Combat playback uses the public before and after snapshots of each real
action. Contact beats stage the orb change and let the defeated piece
finish its reaction. A newer input clears the old effects. The small-screen
and reduced-motion views use the resolved position. The event planner
handles shots, melee, Ride, breath and Sweep, cover and overflow, Last Stand,
traps, and spells without adding damage.

Kiro CLI with Claude Opus 5.5 built the original Western storefronts and
drafted the public event-to-position adapter, which was revised against the
engine. It also built the initial wizard and wraith miniatures and the
spell, trap, gear and Location models, which were checked and refined
against Fable's briefs.

GitHub Pages serves the illustrated build at the site root and at `/3d/`.
The lightweight build opens Camp at `/graybox/`. The [staging script](../../../scripts/stage-pages.mjs) assembles all three routes.

## Cowboy attack replays

The Dynamiter lights a fuse and throws an arcing charge that bursts at ground
level. The Gatling Crew cranks and sweeps its fire across the other occupied
enemy slots. The Lasso opens in flight, cinches and briefly pulls the target
toward the Cowboys before the target settles back on its pad, stunned.

Future attack ideas from Alex's references: give the Lasso a braided golden
loop and curls of violet dust, and try a slight camera push for a close-up of
a round in slow motion with muzzle smoke curling behind it.

## Spell replays

Hellfire drops mint-green columns from above, with violet impacts on the
affected tiles. The gallery preview casts one legal Hellfire against three
troops.

Singularity pulls regular troops by the hips, with a visible lift before
the inward slide. Dragons brace and move a shorter distance. The combat
timeline still applies orb loss at contact and moves defeated cards to
the graveyard. The ordinary match spell targets one troop. The gallery
also stages an area replay.

### Trail scenery

Boot Hill uses the crossing in `crossing-district.js` and the other five Trail sets use the profiles in `battlefields.js` and the miniatures in `trail-districts.js`. All six are built from the game's Three.js geometry. The six `assets/scenes/trail-*.webp` illustrations in Camp are orthographic captures of those sets using the game's pixel renderer. The builder and Saloon use a capture of the existing Night Shift stage. These captures have no external art source.

To check a stop without advancing the Trail, open the illustrated build with `?even-fight=1&battlefield=dragons-roost&seed=0`. Any of the six Trail IDs works.
