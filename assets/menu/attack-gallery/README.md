# Attack gallery art

The approved Showdown attack-gallery mockup supplies the brand, mesa, lantern,
Rune Cannon detail, 18 move icons and two filter hats. It was generated for
Cowboys vs. Wizards on November 28. The additional 16 effects were generated
for this gallery from the same Showdown art direction. The packed atlas is
6 × 6 cells at 192 × 120 pixels, ordered by the gallery's attack catalog
followed by the two filter hats.

The December 1 Update Arcs mockup established the six original recruits, the
three landscapes and the Roman-numeral layout. At Alex's request, OpenAI
ImageGen used that mockup and the game's attack icons as visual references for
the three [illustrated roster sheets](../../../docs/design/arc-cardplay.md).
Each sheet depicts four recruits, three support cards and the battlefield.
The `arcs/` directory contains the 24 caption-free WebP crops. Filenames
match the card and battlefield IDs so the interface can supply the live names
and rules as selectable text.

The Update Arcs portraits and landscapes come from Alex's approved December 1
Showdown mockup. The game embeds the WebP and draws each piece of art from its
original crop, with live labels from the Showdown arc plan.

The Frostcrown playtest reuses the Switchman and Whiteout Conductor crops for
provisional card faces and board standees. Boiler Plate uses a text card while
its gear illustration is pending.

The Sundown Mesa inspector plays a 4.8-second loop made from that same
painting. A traveling fold moves the cowboy's cape from shoulder to hem, and
the violet light on the wizard's orb rises and falls once per loop. A pearl-white
reflection follows the orb's upper rim and briefly opens into a four-point glint.
Reduced motion displays the original painted crop. Rebuild the lossless
WebP with `node scripts/render-sundown-loop.mjs` and the libwebp tools.

The Update Arcs gallery and character guide show the twelve troop portraits from
these crops. The profiles in the arc plan describe the crew members and their
work on the frontier. The guide reads their abilities from the card catalog.
