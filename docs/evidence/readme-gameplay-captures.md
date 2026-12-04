# README gameplay captures

The four gameplay images in the [README](../../README.md) are browser captures of the game.

| Image | Game state | Reproduce |
| --- | --- | --- |
| [Outrider’s decision](../media/showdown-journal-battle.webp) | Opening duel on Bone Fence. Outrider can fight the Skeleton or ride past to the Wizard Base. | [Site root](https://alejandro-publius.github.io/cowboys-vs-wizards/), then **Play** on a fresh save |
| [Deadeye on Boot Hill](../media/showdown-boot-hill-deadeye.webp) | Fixed Boot Hill practice deal, turn 3. Deadeye’s crosshair is on the Skeleton. | [`?practice=0`](https://alejandro-publius.github.io/cowboys-vs-wizards/?practice=0) |
| [Dragon forecast](../media/showdown-dragon-forecast.webp) | Dragon’s Roost, turn 5. The Ranger targets the Dragon. | [`?turn=dragon-c5`](https://alejandro-publius.github.io/cowboys-vs-wizards/?turn=dragon-c5) |
| [Boot Hill Poker, seed 17](../media/boot-hill-poker-seed-17.webp) | First deal. The Cowboy marks cards for the draw with the keyboard. | [`poker/?seed=17`](https://alejandro-publius.github.io/cowboys-vs-wizards/poker/?seed=17) |

**Reused.** The Outrider image was captured for the playable card update on December 2, 2026. [Original commit](https://github.com/alejandro-publius/cowboys-vs-wizards/commit/1814f7e05657e020d70a9098d3f597f01650a7c5) · [Capture record](showdown-journal-cards.md)

**New.** On December 3, 2026, a Kiro CLI worker captured the Deadeye, Dragon and Poker images from the locally staged game, reviewed the frames and encoded them as WebP. [Base revision](https://github.com/alejandro-publius/cowboys-vs-wizards/commit/66eac188a296e47b9e5eedf003a9daf9805dfd59)
