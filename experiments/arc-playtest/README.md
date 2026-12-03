# Three-arc playtest

Choose Sundown Mesa, The Veiled Coast or Frostcrown Divide, then choose a faction. A practice opening deals the cards for that region’s signature move. A shuffled opening plays a full match with the two sixteen-card decks from that region. The exercise runs in memory and works offline. [Play in the browser](https://alejandro-publius.github.io/cowboys-vs-wizards/playtests/arcs/) · [Download the HTML](https://raw.githubusercontent.com/alejandro-publius/cowboys-vs-wizards/main/experiments/arc-playtest/Showdown_Arc_Playtest.html)

| Region | What you can try |
| --- | --- |
| Sundown Mesa | Summon Express Quartermaster and choose which Gear to take from the deck. |
| The Veiled Coast | Use Drowned Bellkeeper to mill a deck, then recover an Undead with Message in a Bottle. |
| Frostcrown Divide | Put Scorch on a troop with Witchfire Ticket. The opposing player can spend an action taking cover. |

The matched regional decks won 405, 404 and 427 games for the Cowboys out of 800 per region. The same bot played both seats. Separate cross-region trials ranged from 302 to 510 Cowboy wins out of 800. The playable build pairs each region with itself. Campaign release, mixed-deck balance and first-time player feedback are still under review. [Rules, matchups and discussion](https://github.com/alejandro-publius/cowboys-vs-wizards/pull/288) · [Recruit guide](../../docs/design/arc-recruits.md)

## Rebuild the archived playtest

The standalone HTML is the verified GitHub Actions artifact for source revision `b1066f23031746b03902526710a9473e07dd830b`. Its illustrations and font are embedded. The game, its source and its tests can be rebuilt independently of the campaign version installed alongside it. [Source files and build script](https://github.com/alejandro-publius/cowboys-vs-wizards/tree/b1066f23031746b03902526710a9473e07dd830b) · [Original Actions build](https://github.com/alejandro-publius/cowboys-vs-wizards/actions/runs/47017572866)

From a repository clone with Node.js 22.18 or newer, run the following. The last two lines should print `73973c56a3de25272af5db3b8cfc5440978c4b933c25cdf5c61f3ebca456d93b`.

```sh
git fetch origin pull/288/head
git worktree add --detach ../showdown-arc-source b1066f23031746b03902526710a9473e07dd830b
(cd ../showdown-arc-source && npm ci && node scripts/build-arc-cardplay.mjs)
(cd ../showdown-arc-source && node --test tests/match/showdown-arc-cardplay.test.js tests/match/showdown-arc-cardplay-ui.test.js)
shasum -a 256 ../showdown-arc-source/dist/Showdown_Arc_Playtest.html
shasum -a 256 experiments/arc-playtest/Showdown_Arc_Playtest.html
```
