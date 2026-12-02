# Three opening decisions in Showdown

The arc playtest at `1e35acd` registers four recruits in each region. Open the card guide, choose **Practice opening**, and use the seat named below. Each opening uses seed 7. The prepared hands answer what a player can do on that turn. The matchup counts come from previously recorded shuffled deals. Human observations are still open for all three regions. [Playable revision](https://github.com/alejandro-publius/cowboys-vs-wizards/tree/1e35acdc095d402a9370fabbd629cf66fb55197d) · [Practice setup](https://github.com/alejandro-publius/cowboys-vs-wizards/blob/1e35acdc095d402a9370fabbd629cf66fb55197d/src/match/showdown-arc-cardplay.js)

## I · Sundown Mesa

**Keep both Gear choices in the playtest.** On Cowboy turn one, summoning Express Quartermaster offers Six-Shooter, Survey Satchel and Pass. Choosing Satchel leaves the utility play available. Equipping the Quartermaster immediately raises it from one orb to two and draws a card. The summon and utility play are then spent.

Against Frostcrown Wizards, the normal Mesa bot won 510 of 800 games. Requiring it to pass every search gave 466 wins on the same deals. That comparison measures the option to search. It leaves human Gear preference unmeasured. Before changing either card, watch whether a player who wants the extra orb can equip the Satchel on the same turn. If they find the Gear but miss the equip action, try highlighting the fetched card. [Archived Mesa comparison](https://github.com/alejandro-publius/cowboys-vs-wizards/pull/288)

## II · The Veiled Coast

**Keep the choice of whose deck to mill.** On Wizard turn one, Drowned Bellkeeper offers either deck or Pass. Milling the Wizard deck puts Headless Horseman and Imp into the Wizard graveyard. Message in a Bottle can return Horseman to the Wizard hand on that turn. Imp stays in the graveyard. The Wizards benefited in this opening.

Before changing the number of cards milled, ask the player which side gained a future play and which card made it possible. If they identify the right target but lose track of the cards, try keeping the mill result visible through the recovery choice. A separate held-out comparison changed only the Cowboy starter trap. Coast Cowboys won 391 of 1,024 against stock Wizards with Foghorn and 559 with Bear Trap. Use that result for the starter slot. The Bellkeeper decision still needs its own comparison. [Archived trap evidence](showdown-balance-brief.md#an-expansion-can-look-even-and-still-have-a-bad-matchup)

## III · Frostcrown Divide

**Keep the two-tick Scorch rule for the next player observation.** On Wizard turn one, Witchfire Ticket marks the three-orb Sheriff. On Cowboy turn two, that Sheriff can attack the Skeleton or take cover. From the same position, taking cover then ending the turn leaves the Sheriff at three orbs and clears Scorch. Ending the turn without acting leaves two orbs and one tick. Cover costs the Sheriff's action.

Whether a defender notices cover before the first tick is unmeasured. In the archived shuffled study, a Scorched troop attacked in 352 of 800 games and one took cover in 185. Those groups can overlap. Before shortening Scorch, see what a player chooses without coaching. If they miss cover, try previewing the avoided orb loss next to that action. [Archived Frostcrown study](https://github.com/alejandro-publius/cowboys-vs-wizards/pull/288) · [Opening and response checks](https://github.com/alejandro-publius/cowboys-vs-wizards/blob/1e35acdc095d402a9370fabbd629cf66fb55197d/tests/match/showdown-arc-cardplay.test.js)

## Recruits in the verified build

The identifiers and ability keys below come from the playtest registry. [Card definitions](https://github.com/alejandro-publius/cowboys-vs-wizards/blob/1e35acdc095d402a9370fabbd629cf66fb55197d/src/game/showdown/arc-cardplay-cards.js)

| Arc | Cowboys | Wizards |
| --- | --- | --- |
| I | `cowboy-mesa-scout` · `scout` | `wizard-faultline-mason` · `guard` |
| I | `cowboy-express-quartermaster` · `outfit` | `wizard-mirage-scribe` · `rewrite` |
| II | `cowboy-wreck-diver` · `laststand` | `wizard-tidecaller` · `sweep` |
| II | `cowboy-lantern-smuggler` · `salvage` | `wizard-drowned-bellkeeper` · `sound` |
| III | `cowboy-switchman` · `quickdraw` | `wizard-whiteout-conductor` · `raise` |
| III | `cowboy-cinder-stoker` · `stoke` | `wizard-rime-apothecary` · `mend` |
