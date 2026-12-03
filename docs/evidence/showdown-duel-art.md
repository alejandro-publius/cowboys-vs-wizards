# Outrider, hand art and Captured Dragon

For the current parchment cards, see the [playable hand and full collection](showdown-journal-cards.md).

Codex checked the illustrated game in Chrome against the opening deal at `?outrider=case-e`. The same four cards were in hand on both builds.

| In-game view | What to look for |
| --- | --- |
| [Phone board](../media/showdown-readme-outrider-mobile.webp) · [Desktop board](../media/showdown-readme-outrider.webp) | Selecting Outrider dims the scenery. Brass corners mark the Skeleton and a mint oval marks the Wizard Base. The gold spur and arrow stay with the rider. |
| [Opening hand](../media/showdown-painted-hand.webp) | Billy is on foot, Outrider is on horseback and Deadeye shows its crosshair. Narrow troop cards use the circular type stamp so the full hat stays in view. Troop stats, spell effects and tribute costs stay on the cards. |
| [Captured Dragon foil comparison](../media/showdown-card-foil.webp) | Both images are paused 440 milliseconds into the same 930-millisecond Character Book reflection. The wing, eye and fire remain visible under the new finish. |

## Art sources

All 19 troops use the Character Book's existing actor sheet. All five spells and both traps use the existing Attack Journal. Golden Ward uses the same shield as its printed painting. Both gear and both location cards keep their original paintings. [Troop sheet layout](../../assets/cards/book-sprites.json) · [Journal artwork](../../assets/menu/attack-gallery/atlas.webp) · [Printed card sources](../../scripts/pack-card-portraits.py)

## Verification

- In Chrome at 390 × 844 and 844 × 390 with touch emulation, both marked targets measured at least 44 × 44 CSS pixels. Opening and closing the comparison, canceling, selecting again, fighting the Skeleton and replaying to hit the Wizard Base all worked. The desktop check at 1440 × 900 also activated the Skeleton by keyboard. The target buttons retained their individual forecast and shared aiming description.
- The Character Book check opened all 30 entries, played each card in practice and compared its rendered artwork and rules with the book or journal. [Browser checks](../../scripts/check-character-book.mjs)
- Captured Dragon retained the legendary frame in the inspector and the softer finish in a practice hand. Chrome's reduced-motion preference produced a static finish. Forced colors removed the decorative reflection.
