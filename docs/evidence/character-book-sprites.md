# Character Book sprite review

The index shows the original illustrated actors on the journal’s dark tiles. The selected entry shows the card players draw in a duel. The two Wraiths keep their distinct lantern colors, and Billy’s mounted and on-foot poses have separate entries.

| In-game view | Capture |
| --- | --- |
| Ranger with the spyglass beside the playable card | [First spread](../media/showdown-character-book-sprites.jpg) |
| Lantern Wraith beside its playable card | [Wizard shelf](../media/showdown-character-book-wizards.jpg) |

## Artwork

The 16 individual cutouts come from the game’s [illustrated actors](../../assets/scenes/actors). Sheriff and Skeleton use their idle poses from [Showdown poses](../../assets/scenes/showdown-poses.webp). Billy uses the idle pose from [Billy poses](../../assets/scenes/billy-poses.webp). The card IDs in the [sheet layout](../../assets/cards/book-sprites.json) identify each cutout. Run `python3 scripts/pack-book-sprites.py` to rebuild the transparent WebP.

## Checks

Codex opened the staged game at `?book=1`, selected every entry across all three spreads, and compared the rendered artwork positions with the card catalog and sprite layout. All 19 troop selections showed their own sprites. All 30 entries showed the corresponding printed cards. Opening Captured Wraith in practice showed the same card face as the book, and returning selected Captured Wraith again.

Both captures are from the running game at 1280 × 720. A separate 390 × 844 check covered the two-column index, the card inspector and the footer controls.

## Landscape Character Book and Sundown Mesa

Antigravity CLI (Gemini 4 Neon, extra-high effort) reviewed the layout and motion code at `6a723006`. Codex reproduced the reported landscape bug in staged Chrome. At 667 × 375 the portrait styles squeezed open notes into 156 pixels and the roster fell into the narrow column. The landscape layout now keeps the faction tabs on the left, the character roster in the wide middle column and the selected card’s details on the right. The summary opens and closes in place and the card’s actions stay accessible.

| Staged Chrome viewport | Roster width | Details panel width | Open notes width |
| --- | ---: | ---: | ---: |
| 667 × 375 | 339 px | 221 px | 201 px |
| 844 × 390 | 428 px | 280 px | 260 px |

The tests open and close the notes in both sizes, check the column order, and verify the notes and stat columns fit. The 667 × 375 screenshot includes both captured troop sprites and the selected Sheriff’s stats. The five Character Book unit tests passed.

Sundown Mesa’s poster switched between the animated image and the still illustration when reduced motion or forced colors changed. Restoring the original settings returned the animation at 1440 × 900, 375 × 667 and 740 × 375. These checks used Chrome viewport and media emulation. [Landscape screenshot](../media/character-book-landscape-notes.jpg) · [Browser checks](../../scripts/check-pages-tree.mjs)
