# Showdown in 3D

Build the illustrated release with `npm ci` and `npm run build -- --diorama --contest`.
Open `dist/cowboys-vs-wizards-showdown-3d.html` for the retro title. **Play**
opens the Outrider’s Ride or Fight decision on a fresh career. **Modes** opens
Campaign and Even Fight. **Attacks** opens the replay and Update Arcs galleries. Use `?board=1` to open the available Trail duel directly
and add `&seed=0` for a reproducible deal. Recorded positions such as
`?turn=dragon-c5` and `?outrider=case-e` retain their own entry points.

**Modes → Attack Charge trial** opens a Boot Hill duel from either seat. Use
`?attack-charge=cowboy` or `?attack-charge=wizard` to open the default deal directly.
Select one of your troops to see up to three attack badges below the fight.
Each number shows the attack's one- or two-turn charge time. A bright ring
marks a troop with a legal attack on your turn and clears as soon as it acts.
Use **Character Book → Attacks** to equip up to two variations alongside each
card's standard attack. The next trial uses the saved loadout.

Standard attacks follow Showdown's usual readiness rules. Charged variations
count the troop's own subsequent turns from arrival or use. Two-turn moves
add one attack and share the same charge on that troop. A finished charge can
be held until a legal target is available. Traps can spend the charge by
cancelling the attack.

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
From the title or a match, **Card gallery** opens the Character Book. Both
`?gallery=1` and `?book=1` open the book directly. Use **Card details** and
choose **3D models** to rotate miniatures, see the art notes, or watch the
troop reel.

The book and the playable hand share the same illustrated parchment cards.
The [art and cell layout](../../../assets/cards/SCROLL-ART.md) cover all 30
cards, including the two captured bosses and their Wizard counterparts.
Traps stay face down on the board until Showdown reveals them.

The Character Book shares the Attacks journal’s masthead, faction rail and
parchment inspector. Its type filters cover every card on the selected shelf.
Opening a Character Book entry or selecting a card in hand sends one
reflection across its artwork. Captured Dragon catches the strongest light along
the edges of its painting, leaving the face and wings legible. Reduced motion gives the card a static finish. The title painting's
bullet sparks and crystal glint share a six-second loop.

[Parchment card gallery](../../../docs/media/showdown-scroll-collection.webp) ·
[Cards in a duel](../../../docs/media/showdown-journal-battle.webp) ·
[Title loop](../../../docs/media/showdown-title-loop.webp)

In **Card gallery**, select a troop and choose **Attack** to replay its move. Ride and Last Stand have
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

Boot Hill uses the crossing in `crossing-district.js` and the other five Trail sets use the profiles in `battlefields.js` and the miniatures in `trail-districts.js`. All six are built from the game's Three.js geometry. Camp uses the illustrated Frontier Atlas. The builder and Saloon use a capture of the existing Night Shift stage. These captures have no external art source.

To check a stop without advancing the Trail, open the illustrated build with `?even-fight=1&battlefield=dragons-roost&seed=0`. Any of the six Trail IDs works.
