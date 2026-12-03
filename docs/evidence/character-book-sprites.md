# Character Book illustrations

The index, selected entry and playable hand share the parchment illustrations. The captured bosses use distinct Cowboy portraits. Billy and Mounted Billy have separate artwork.

[All 30 cards](../media/showdown-scroll-collection.webp) · [Captured Wraith detail](../media/showdown-scroll-detail.webp) · [Artwork layout](../../assets/cards/SCROLL-ART.md) · [Browser checks](../../scripts/check-character-book.mjs)

## Landscape Character Book and Sundown Mesa

Antigravity CLI (Gemini 4 Neon, extra-high effort) reviewed the layout and motion code at `6a723006`. Codex reproduced the reported landscape bug in staged Chrome. At 667 × 375 the portrait styles squeezed open notes into 156 pixels and the roster fell into the narrow column. The landscape layout now keeps the faction tabs on the left, the character roster in the wide middle column and the selected card’s details on the right. The summary opens and closes in place and the card’s actions stay accessible.

| Staged Chrome viewport | Roster width | Details panel width | Open notes width |
| --- | ---: | ---: | ---: |
| 667 × 375 | 339 px | 221 px | 201 px |
| 844 × 390 | 428 px | 280 px | 260 px |

The tests open and close the notes in both sizes, check the column order, and verify the notes and stat columns fit. The five Character Book unit tests passed.

Sundown Mesa’s poster switched between the animated image and the still illustration when reduced motion or forced colors changed. Restoring the original settings returned the animation at 1440 × 900, 375 × 667 and 740 × 375. These checks used Chrome viewport and media emulation. [Landscape screenshot](../media/character-book-landscape-notes.jpg) · [Browser checks](../../scripts/check-pages-tree.mjs)
