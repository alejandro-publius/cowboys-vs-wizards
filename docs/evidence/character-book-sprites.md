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
