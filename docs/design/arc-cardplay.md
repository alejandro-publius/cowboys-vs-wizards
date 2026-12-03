# Showdown · Three playable expansion arcs

Each arc offers four recruits and three support cards. Twelve cards join the original nine. The new land in each arc is a playable Location. Both seats use its rule while it occupies the table’s single location slot. The surrounding region is its battlefield.

The [illustrated character roster](arc-recruits.md) introduces all twelve recruits and their proposed signature movements.

To play offline, sign in to GitHub and open the latest successful PR #288 run under **Actions → Showdown Update Arcs screenshots**. Under **Artifacts**, download `showdown-arc-playtest`, unzip it, and open `Showdown_Arc_Playtest.html` in your browser.

In the illustrated draft, open **Attacks → Update Arcs → Meet the recruits** for each character’s portrait, story and card ability. To read the complete cast offline, run `node scripts/build-arc-recruits.mjs` and open `dist/Showdown_Arc_Recruits.html`.

The in-game guide also has a **Play a duel** control. Pick a faction and a practice opening to try the signature interaction immediately. A shuffled opening deals the sixteen-card decks normally. These trials use provisional stats and a public-information bot.

## I · Sundown Mesa

![Sundown Mesa roster. Mesa Scout, Faultline Mason, Express Quartermaster and Mirage Scribe stand above Canyon Hideout, Survey Satchel, Last Chance Exchange and the sunset mesa.](arc-art/sundown-mesa.webp)

A frontier outpost keeps the mail moving while claim wizards rewrite the cargo manifests. The Cowboy chooses the right tool for this fight. The Wizard decides what their next two draws are worth.

| # | New card | What it does | Decision it creates |
|---|---|---|---|
| 1 | Express Quartermaster · Cowboy troop | On arrival, choose a Gear card from your deck, reveal it, add it to your hand and shuffle. | Find Six-Shooter to increase attack or Survey Satchel to gain an orb and keep drawing. The Quartermaster has one health orb. |
| 2 | Mirage Scribe · Wizard troop | On arrival, you may discard a card from your hand to draw up to two. | Cash in a situational spell, or keep an Undead or removal card you expect to need. |
| 3 | Survey Satchel · Cowboy Gear | The wearer gains one health orb. Draw one card. | Equip it before attacking. The card you draw may give you a different target or a trap you can still set. |
| 4 | Last Chance Exchange · Wizard Location | Once per turn before taking a troop action, either player may discard one card to draw one. | Open a trading post to fix your hand, knowing the other player can use it on their next turn. |

**Original cards.** Mesa Scout draws on arrival. Faultline Mason has Guard and stops riders bypassing defenders. Canyon Hideout boosts Outlaw attack on both sides.

**First play.** As Cowboys, summon Express Quartermaster and compare the two Gear choices. Fetching and equipping costs your troop play and your utility play. You can still set a trap.

## II · The Veiled Coast

![The Veiled Coast roster. Wreck Diver, Tidecaller, Lantern Smuggler and Drowned Bellkeeper stand above Foghorn, Message in a Bottle, Shipbreak Cove and the lighthouse.](arc-art/veiled-coast.webp)

Cowboys haul contraband from wrecks. Wizards ring a drowned bell to call up the names of the dead. To **mill** is to put cards from the top of a deck straight into its owner’s graveyard. Cards there can become a resource, and an exhausted deck costs Base orbs on normal draws.

| # | New card | What it does | Decision it creates |
|---|---|---|---|
| 5 | Lantern Smuggler · Cowboy troop | On arrival, return one chosen Gear or Trap from your graveyard to your hand. | Reuse a spent Foghorn against a rider, or recover a Six-Shooter for an attacker. |
| 6 | Drowned Bellkeeper · Wizard Undead | On arrival, you may mill the top two cards of either deck. | Stock your own graveyard for Raise or Bottle, or shorten an opponent’s nearly empty deck and risk giving the Smuggler something valuable. |
| 7 | Message in a Bottle · Wizard spell | Return one chosen Undead troop from your graveyard to your hand. | Recover the exact Undead you need. Keeping it in the graveyard also keeps the normal Wizard’s Raise option open. |
| 8 | Shipbreak Cove · Cowboy Location | At the start of each turn, the active player mills one before drawing. | Open the wreck beach when you have a salvage plan. The other side gets first access to fresh wreckage if you play it this turn. |

**Original cards.** Wreck Diver deals one orb to the surviving enemy when it falls in direct combat. Tidecaller’s Sweep hits other enemy troops. Foghorn waits for an attack on your Base and cancels it.

**First play.** As Wizards, summon Drowned Bellkeeper and mill your own deck. In the practice opening, Headless Horseman and Imp go to your graveyard. Message in a Bottle can bring Horseman to your hand for a later tribute summon.

## III · Frostcrown Divide

![Frostcrown Divide roster. Switchman, Whiteout Conductor, Cinder Stoker and Rime Apothecary stand above Boiler Plate, Witchfire Ticket, Switch Nine Roundhouse and the frozen rail pass.](arc-art/frostcrown-divide.webp)

A steam train is stranded on the pass. The Cowboys work the furnace and the Wizards bring witchfire and frost medicine. **Scorch** costs a troop one orb at the end of each of its next two owner turns. A fresh mark refreshes the two-turn timer. Taking cover puts it out and spends that troop’s action.

| # | New card | What it does | Decision it creates |
|---|---|---|---|
| 9 | Cinder Stoker · Cowboy troop | After it fights as the attacker, Scorch the defending troop if it survives. | Picking a tougher target can be worthwhile. It must choose between attacking back next turn and putting out the fire. |
| 10 | Rime Apothecary · Wizard troop | On arrival, clear Scorch from one friendly troop and restore one missing health orb. | Spend your summon to keep a valuable attacker fighting, or use cover and save the summon. |
| 11 | Witchfire Ticket · Wizard spell | Scorch one exposed, targetable enemy troop. | Mark the troop your opponent most wants to attack with. They get a turn to answer before the first tick. |
| 12 | Switch Nine Roundhouse · Cowboy Location | The first troop each player puts in cover on their turn restores one missing orb. | Shelter an injured troop, or keep up pressure. The rival can use the heated shed too. |

**Original cards.** Switchman can attack on arrival after turn one. Whiteout Conductor raises the latest Undead in its graveyard at one orb if a slot is open. Boiler Plate gives a troop two health orbs.

**First play.** As Wizards, mark the Sheriff with Witchfire Ticket. Watch what the Cowboys give up if they take cover. Cover and the Apothecary both answer Scorch. Golden Ward can absorb one tick.

## Matched practice-bot study

Codex ran `node scripts/study-arc-cardplay.mjs 730000 400` after tuning the Mesa support cards on separate deals. The same policy played stock and all three drafts. Each of the 400 previously unused deals was played with both factions opening. The practice hands were off. A turn is one side’s turn.

| Shuffled decks | Cowboy wins | Wizard wins | Median turns |
|---|---:|---:|---:|
| Stock Even Fight | 432 / 800 (54.0%) | 368 | 16 |
| Sundown Mesa | 405 / 800 (50.6%) | 395 | 14 |
| The Veiled Coast | 404 / 800 (50.5%) | 396 | 15 |
| Frostcrown Divide | 427 / 800 (53.4%) | 373 | 16 |

The original Mesa package gave Cowboys 550 wins in 800 exploratory games. Removing the extra Sheriff’s Office, adding Wizard Bone Armor, giving Quartermaster one health orb and making Scribe and Mason tougher kept the tutor choice while improving the matched result. The redesigned trials and their bot differ from the earlier three-card Frostcrown study. Human response and release balance remain open.

The human playtest question for each arc is concrete. In Mesa, did you ever choose a different piece of Gear because of the board? On the Coast, did you change which deck you milled? In Frostcrown, did the burn ever make giving up an attack for cover worthwhile?

### Why the Coast lost to stock Wizards

On 512 fresh seeds with both factions opening each deal, Coast Cowboys won 391 of 1,024 games with Foghorn (38.2%). Replacing that single card in its original position with Bear Trap raised the count to 559 (54.6%). The first Wizard attack against an armed trap targeted a troop in 639 pairs. Foghorn let all 639 attacks through. Bear Trap stopped 244. The result applies to this matchup and practice bot.

To playtest the trade-off, replay training seed 58721010 with Cowboys opening. On turn two, the Wizard’s Imp attacks Covered Wagon. Compare which piece survives with each trap. Run `node experiments/coast-trap.mjs` to reproduce both the training set and holdout. [Experiment](../../experiments/coast-trap.mjs)

### Keeping Foghorn and packing a second trap

The next comparison left the Coast’s signature Foghorn in the deck and replaced its single Lasso with Bear Trap. This keeps the card that protects an undefended Base and adds one that can stop a troop attack. Every other card stayed in its original dealt position. The same public-information bot played both versions on seeds 947200–947455, once with each side opening.

| Wizard deck | Original Coast Cowboy wins / 512 | Coast with both traps / 512 | Losses turned into wins | Wins turned into losses |
| --- | ---: | ---: | ---: | ---: |
| Stock | 209 | 290 | 99 | 18 |
| Sundown Mesa | 212 | 279 | 96 | 29 |
| The Veiled Coast | 236 | 308 | 93 | 21 |
| Frostcrown Divide | 242 | 311 | 88 | 19 |

The extra trap helped against stock Wizards, but Cowboy wins in the Coast’s own matchup rose from 46.1% to 60.2%. Frostcrown reached 60.7%. The published regional playtest keeps its original paired decks. Reproduce the four comparisons with `node experiments/coast-double-trap.mjs`. [Regional playtest](https://alejandro-publius.github.io/cowboys-vs-wizards/playtests/arcs/)
