# Cowboys vs. Wizards: Showdown

[![The Showdown title screen. Sparks shimmer around the Cowboy’s bullet and the Wizard’s green orb glimmers.](docs/media/showdown-readme-title-loop.gif)](https://alejandro-publius.github.io/cowboys-vs-wizards/)

[![Play Showdown](https://img.shields.io/badge/Play-Showdown-9D5719?style=flat-square&labelColor=352823)](https://alejandro-publius.github.io/cowboys-vs-wizards/)
[![Play Boot Hill Poker](https://img.shields.io/badge/Play-Boot%20Hill%20Poker-8F4932?style=flat-square&labelColor=352823)](https://alejandro-publius.github.io/cowboys-vs-wizards/poker/)
[![Frontier Kit toolkit](https://img.shields.io/badge/Frontier%20Kit-Toolkit-326259?style=flat-square&labelColor=352823)](packages/frontier-kit/)
[![Built with Kiro](https://img.shields.io/badge/Built%20with-Kiro-6146AB?style=flat-square&labelColor=352823)](docs/submission/kiro-brag-sheet.md#showdown-on-december-4)
[![Tests on main](https://github.com/alejandro-publius/cowboys-vs-wizards/actions/workflows/ci.yml/badge.svg?branch=main&event=push)](https://github.com/alejandro-publius/cowboys-vs-wizards/actions/workflows/ci.yml?query=branch%3Amain)
[![MIT license](https://img.shields.io/badge/License-MIT-44536E?style=flat-square&labelColor=352823)](LICENSE)

A one-point card change can swing a matchup. **Frontier Kit** helps solo designers and small teams see who gains from a change before players feel it. Run the old and new rules on the same deals, then replay the move where they diverge.

Cowboys vs. Wizards uses the kit in two haunted Western card games that run in the browser. **Showdown** is the main game, a short tactical card fight against the Wizard. Its Billy card is the test case below. **Boot Hill Poker** is a separate five-card draw game with its own rules, and it shows the same kit testing a second game.

In a paired audit of 100,000 bot duels, Kiro’s proposed cut to Billy’s attack moved Cowboy wins from 59.8% to 51.9%. The opening player still won 58.1%, down from 59.4% at the current attack of 2, and the proposal passes the gate that limits any growth in that advantage. [Paired results and decision record](docs/evidence/billy-seat-audit/README.md)

To try a rule change yourself, open the [Balance Lab](https://alejandro-publius.github.io/cowboys-vs-wizards/replay/?lab=showdown) and choose **Run 16 deals**. Bots play each deal with Billy at 2 and at 1 attack, from both starting seats.

**Judge path, about five minutes**

1. [Play Showdown](https://alejandro-publius.github.io/cowboys-vs-wizards/) and make the first choice: fight or ride past.
2. [Replay Billy’s shot](https://alejandro-publius.github.io/cowboys-vs-wizards/replay/#move=23) to see one point of attack change who wins.
3. [Run the Balance Lab](https://alejandro-publius.github.io/cowboys-vs-wizards/replay/?lab=showdown) and choose **Run 16 deals**.
4. Switch the Lab’s **Game** to Boot Hill Poker, or [play a hand](https://alejandro-publius.github.io/cowboys-vs-wizards/poker/?seed=17).
5. Read [Kiro’s three live runs](docs/evidence/dec4-live-kiro/README.md) from December 4.

<a id="play-showdown"></a>

**[Play Showdown](https://alejandro-publius.github.io/cowboys-vs-wizards/)** · **[Play Boot Hill Poker](https://alejandro-publius.github.io/cowboys-vs-wizards/poker/)** · [Demo screenshots](https://alejandro-publius.github.io/cowboys-vs-wizards/demo-atlas/) · [Replay Billy’s shot](https://alejandro-publius.github.io/cowboys-vs-wizards/replay/#move=23) · [Demo narration and captions](docs/submission/judge-demo-narration.md) · [Judge walkthrough](docs/JUDGE-GUIDE.md) · [Build locally](#local-build)

| Folder | What it holds |
| --- | --- |
| [`prototypes/showdown/`](prototypes/showdown/) | Showdown’s rulebook, card sheet, simulators and reference page. The engine is in [`src/game/showdown/`](src/game/showdown/) and the illustrated game in [`src/ui/showdown-3d/`](src/ui/showdown-3d/). |
| [`apps/boot-hill-poker/`](apps/boot-hill-poker/) | Boot Hill Poker’s rules engine, browser page, terminal version and balance producer. The site serves it at `/poker/`. |
| [`packages/frontier-kit/`](packages/frontier-kit/) | The shared seeded generator, paired balance gate, CLI and GitHub Action. Each game keeps its own rules and win conditions. |

## One kit, two games

Showdown and Boot Hill Poker are the two applications for **Skeleton Crew**. Both use Frontier Kit to reproduce a deal from its seed and compare two versions of a rule with each side going first. For a new card or battlefield, the kit turns recorded games into a developer update: who gained, what happened to the opening advantage, where the first result changed, and which matchups still need evidence. [Showdown balance bulletin](docs/evidence/showdown-balance-brief.md) · [Two-game verification](docs/evidence/frontier-kit-two-games.md) · [Use it with your game](packages/frontier-kit/API.md#review-a-card-or-battlefield-update)

| Application | A decision you can reproduce | Evidence |
| --- | --- | --- |
| Showdown | At move 23, Billy’s two-attack shot drops Bone Wall. At one attack it survives with one orb. Two attack is still the campaign rule. | [Both outcomes and replay seeds](docs/evidence/billy-replay.md) |
| Boot Hill Poker | Keep all five cards or choose discards. On the 1,000 held-out games, the Cowboy won 308 with the keep-all policy and 500 with the standard discard policy. | [Paired results](docs/evidence/frontier-kit-two-games.md) |

Pick a starting seed in the **Balance Lab** and run either decision on 16 deals from both seats. Open any Showdown result at its first changed move, or take the same Poker hand yourself. [Run a balance test](https://alejandro-publius.github.io/cowboys-vs-wizards/replay/?lab=showdown)

To try the kit offline, download Switchyard Draft. The starter includes the npm package and a six-turn game, and its tests show a fair rule pass, a biased rule fail and an incomplete record rejected. Eight independent Kiro sessions used the packaged API guide to write small game and reporting tools, and all eight passed their 50 hidden fixtures. [Download the starter](https://alejandro-publius.github.io/cowboys-vs-wizards/kit/switchyard-draft.tgz) · [Download Frontier Kit](https://alejandro-publius.github.io/cowboys-vs-wizards/kit/frontier-kit.tgz) · [SHA-256 checksums](https://alejandro-publius.github.io/cowboys-vs-wizards/kit/SHA256SUMS) · [Installation and commands](examples/frontier-kit-consumer/README.md) · [Consumer tasks and results](docs/evidence/frontier-kit-cold-adoption/README.md)

## Showdown

Break the Wizard Base before yours falls. Fight a defender head-on or ride past it to strike the Base. Win on the six-stop Trail, build a 16-card deck, and bring defeated bosses back as playable cards.

<p align="center">
  <a href="https://alejandro-publius.github.io/cowboys-vs-wizards/?gallery=arcs">
    <img src="docs/media/showdown-readme-sundown-standoff.webp" width="362" alt="A cowboy’s cape flutters as a wizard’s staff glints against the Sundown Mesa sunset.">
  </a>
</p>

### Pick a fight

On a fresh save, **Play** takes you straight to the Outrider’s decision. Select the rider, then choose the Skeleton to fight or the Wizard Base to ride past. Replay the turn to see what the other choice costs.

[![The opening duel on Bone Fence. The selected Outrider can fight the Skeleton, marked Fight, or ride past to the Wizard Base, marked Ride past.](docs/media/showdown-journal-battle.webp)](https://alejandro-publius.github.io/cowboys-vs-wizards/)

**Modes** opens Campaign and Even Fight. During a duel, select another ready troop to move the brass spur to it. Turn on **Music** for the battlefield score or **Sound** for attack cues. Boot Hill and Imp Hollow have alternate arrangements for rematches. [Soundtrack credits](https://github.com/alejandro-publius/cowboys-vs-wizards/blob/8a606f222aa09d5dfebbd402bfc017423c5e9ce8/assets/audio/battlefields/CREDITS.txt)

**Modes → Attack Charge trial** opens an optional Boot Hill duel. Select a troop to see the attacks it can use and when its other moves will charge. The board ring disappears after the troop acts. [Try it as the Wizard](https://alejandro-publius.github.io/cowboys-vs-wizards/?attack-charge=wizard)

| Start here | What you can play |
| --- | --- |
| [Boot Hill campaign](https://alejandro-publius.github.io/cowboys-vs-wizards/?board=1) | Clear the Trail, earn cards, and build your deck in Camp. Your progress saves in the browser. |
| [Even Fight](https://alejandro-publius.github.io/cowboys-vs-wizards/?even-fight=1) | Pick a battlefield and duel the Wizard, or [pass the screen](https://alejandro-publius.github.io/cowboys-vs-wizards/?even-fight=two) for local two-player. |
| [Update Arcs](https://alejandro-publius.github.io/cowboys-vs-wizards/?gallery=arcs) | Browse Sundown Mesa, The Veiled Coast and Frostcrown Divide. In the gallery, choose **Playtest the arcs** to try the proposed decks. [Meet the twelve proposed recruits](docs/design/arc-recruits.md) · [Playtest all three regional decks](https://alejandro-publius.github.io/cowboys-vs-wizards/playtests/arcs/) |

Open **Leaderboard** in Camp to see your solo Cowboy wins ranked by fewest turns for each encounter and build. Send a challenge link to a friend. Once that Trail stop is unlocked, **Play this challenge** opens the same seed with their own campaign deck. [Open the leaderboard](https://alejandro-publius.github.io/cowboys-vs-wizards/?room=leaderboard) · [Example standings](docs/evidence/showdown-camp-leaderboard.md) · [Rules and cards](prototypes/showdown/RULEBOOK.md) · [Lightweight version](https://alejandro-publius.github.io/cowboys-vs-wizards/graybox/)

### Attacks

These four GIFs come from the playable Showdown Attacks gallery. Open **Attacks** to replay them or queue a sequence with **Play Reel**.

[![Showdown’s pixel-art Attacks gallery with Rune Cannon and its three rune gates selected.](docs/media/showdown-readme-attacks.webp)](https://alejandro-publius.github.io/cowboys-vs-wizards/?gallery=attacks)

| 1. Rune Cannon | 2. Snake in My Boot · Boot Trick |
| --- | --- |
| ![The Wizard fires a bolt through three rune gates.](docs/media/showdown-rune-cannon.gif) | ![Billy shakes a snake out of his boot and sends it across the board.](docs/media/showdown-boot-trick.gif) |
| **3. Buffalo Stampede** | **4. The Posse · Canteen Shootout** |
| ![Mounted Billy leads buffalo across the Wizard line.](docs/media/showdown-buffalo-stampede.gif) | ![Billy and his posse charge out of the saloon and fire.](docs/media/showdown-canteen-shootout.gif) |

[Open the Attacks gallery](https://alejandro-publius.github.io/cowboys-vs-wizards/?gallery=attacks) · [GIF sources](docs/submission/devpost-gallery.md#readme-attack-replays)

### Update Arcs

[![Update Arcs I–III. The Cowboy’s red cape flutters and the Wizard’s staff glints in the Sundown Mesa preview.](docs/media/showdown-readme-update-arcs.webp)](https://alejandro-publius.github.io/cowboys-vs-wizards/?gallery=arcs)

Browse the regional rosters for Sundown Mesa, The Veiled Coast and Frostcrown Divide and try the three proposed decks. [Open Update Arcs](https://alejandro-publius.github.io/cowboys-vs-wizards/?gallery=arcs) · [Playtest the arcs](https://alejandro-publius.github.io/cowboys-vs-wizards/playtests/arcs/)

### Character Book

All 30 cards have illustrated parchment faces drawn in the style of Update Arcs I–III and the Attacks gallery. Select a card in the Character Book and choose **Play card** to see the same illustration in your hand. [Open the Character Book](https://alejandro-publius.github.io/cowboys-vs-wizards/?book=1) · [See all 30 cards](docs/media/showdown-scroll-collection.webp)

### From a Wanted poster to your deck

Scout the Graveyard Dragon from **Wanted** and take the Ranger’s turn. Your Bear Trap is set, and the forecast shows what each target costs before you shoot. After you clear the Trail, win five hunts against the same boss to earn its card and reveal its Cowboy portrait. Open that portrait, choose **Build with**, and swap a card into your deck.

[Scout the Dragon](https://alejandro-publius.github.io/cowboys-vs-wizards/?room=wanted) · [Play turn five](https://alejandro-publius.github.io/cowboys-vs-wizards/?turn=dragon-c5)

### Frostbell Station

Santa takes the center troop slot with a workshop elf on either side in this winter prototype.

![Santa and two elves on the three troop spaces beside the Workshop at Frostbell Station.](docs/media/showdown-frostbell-santa-elves.webp)

## Boot Hill Poker

At the Saloon’s back table you play five-card draw against the Wizard. Each seat tosses up to five cards and draws once, then the result names the winner and the reason. The same seed always deals the same hand, so you can replay it. The Showdown Saloon’s **Poker** door opens the same page.

[![Boot Hill Poker, deal 1 on seed 17. The Cowboy holds the ten of hearts and marks the other four cards to toss while the Wizard’s five cards stay face down.](docs/media/boot-hill-poker-seed-17.webp)](https://alejandro-publius.github.io/cowboys-vs-wizards/poker/?seed=17)

[Play seed 17](https://alejandro-publius.github.io/cowboys-vs-wizards/poker/?seed=17) · [Rules, keys and API](apps/boot-hill-poker/README.md) · In a terminal: `node apps/boot-hill-poker/cli.mjs --seed 17`

<a id="how-kiro-reviews-a-card-change"></a>
<a id="inside-the-night-shift"></a>

## How we built it with Kiro

Kiro proposed three one-card edits to Showdown. Two missed the tuning target. Billy’s one-point attack reduction passed, and the separate 100,000-duel audit above measured it. [Paired results and decision record](docs/evidence/billy-seat-audit/README.md)

1. **Write the rules.** The spec sets a 45–55% faction win band and limits how much the opening seat’s edge can increase. [Balance contract](.kiro/specs/night-shift-balance-contract/requirements.md)
2. **Propose one change.** A Kiro CLI agent can edit one number in a scratch copy. A separate reviewer compares both versions on matching deals. In a separate open-choice run, the reviewer rejected all six proposals. [Native workflow](.kiro/workflows/night-shift-review.workflow.json) · [Six rejections](docs/evidence/billy-seat-audit/README.md#native-free-choice-workflow-six-proposals-six-rejections)
3. **Test and replay it.** The audit played 25,000 held-out seeds from both starting seats with each Billy version. I kept Billy at 2 attack in the campaign and made both outcomes playable. [Audit protocol and reproduction commands](docs/evidence/billy-seat-audit/README.md) · [Billy’s replay](docs/evidence/billy-replay.md)

| Kiro feature | What it did in Showdown |
| --- | --- |
| **Hooks and steering** | A file-save hook rechecked ten Outrider positions after a rule edit. Scoped steering loaded for an engine read and stayed out of a UI read. [Hook receipts](docs/evidence/outrider-gate/hook-receipts.jsonl) · [Native steering check](docs/evidence/showdown-scoped-steering.md) |
| **Power and MCP** | Kiro played Boot Hill with legal moves and one seat’s view. Changing the rules file marked a saved replay stale. [Installed Power runs](docs/evidence/showdown-installed-power.md) |
| **Crew and release review** | A scheduled Crew job compared two revisions on the same 1,000 deals from both seats. A separate CLI release reviewer refused a mismatched commit before running tests. [Crew record](docs/evidence/night-shift/crew-scheduled-2026-11-20.json) · [Release review](docs/evidence/showdown-native-release-workflow/positive-report.md) |

Kiro audited 149 flagged checklist rows with 117 focused tests, 27 existing assertions and five trace checks. The spec checklist records 470 of 559 tasks complete, with evidence linked from each checked row. [Spec audit and proof](https://github.com/alejandro-publius/cowboys-vs-wizards/pull/340) · [Kiro brag sheet](docs/submission/kiro-brag-sheet.md#showdown-on-december-4)

When a deck wins more often, Frontier Kit can show how much of the difference comes from facing a different mix of opponents or maps. In one controlled example the deck gained six percentage points with identical rules. The report also names any matchup whose results are missing. [Worked field comparison](docs/evidence/kiro-field-mix.md)

Kiro also reviews changes to the tools a designer uses to make that call. In a blinded review it caught a replay from the wrong ruleset. On six further unseen changes, the guided reviewer reached five correct decisions and missed a faulty checksum change. The unguided reviewer reached all six. The shipped writer passed the independent check. [Replay review](docs/evidence/kiro-native-review-study/README.md) · [Six paired reviews](docs/evidence/kiro-review-guide-holdout/README.md) · [Kiro capability scorecard](docs/evidence/kiro-capability-register.md) · [Kiro brag sheet](docs/submission/kiro-brag-sheet.md#how-kiro-reviews-showdown-updates)

<details>
<summary>Night Shift workflows, recorded replays and independent checks</summary>

Kiro’s Cautious Sheriff and Reckless Wizard each wrote a playbook. The referee played eight deals from both starting seats, and the Sheriff won 13 of 16. Every recorded decision was replayed, including all 54 in the featured game. The same workflows produced the card forge’s Dusty Pete and the balance and release reviews. [Workflow evidence](docs/evidence/frontier-workflows.md)

At the Saloon, fire Billy’s **current two-damage shot** and watch Bone Wall fall. Fire **Kiro’s proposed one-damage shot** on the same deal and Bone Wall survives with one orb. Take over on turn nine and choose whether to attack the Headless Horseman or take cover. [Play the recorded review](https://alejandro-publius.github.io/cowboys-vs-wizards/?saloon=review) · [See both outcomes and replay seeds](docs/evidence/billy-replay.md)

The beginner Wizard chooses from the same information a player can see. Swap two hidden Cowboy cards and its decision stays the same. The Cowboy still wins 36 of the original 40 Boot Hill test deals, and all ten Outrider recordings replay. [Reproduce the hidden-card check and three-map comparison](docs/evidence/beginner-wizard-privacy/README.md)

An independent Python referee found a disagreement about empty-board Hellfire. Alex ruled that the spell needs an eligible enemy troop. The engine and the updated referee then agreed after every one of **154,202 recorded actions in 2,500 seeded duels**. [Original audit](docs/evidence/claude-referee-legal-branches.md) · [Ruling and repeat run](docs/evidence/showdown-hellfire-decision-packet.md#december-1-ruling-and-verification)

[Native Kiro CLI record](docs/evidence/kiro-night-shift-native.png) · [Observed Kiro usage](docs/KIRO_USAGE.md)

</details>

## Local build

From a full clone, use Node.js 22.18 or later and npm. The preview command installs missing dependencies, stages both games and prints the local URL. The Replay Inspector uses the historical game revisions in the clone.

```sh
npm ci
npm run dev
```

Open the printed URL for Showdown, `/poker/` for Poker or `/replay/#move=23` for Billy’s shot. For the standalone illustrated game, run `npm run build -- --diorama --contest` and open `dist/cowboys-vs-wizards-showdown-3d.html`. Add `?practice=0` for a fixed Boot Hill deal.

| Task | Command |
| --- | --- |
| Build the lightweight board | `npm run build` |
| Play Poker in a terminal | `node apps/boot-hill-poker/cli.mjs --seed 17` |
| Export the two replays through their first difference | `node scripts/showdown-replay.mjs --billy --minimize > billy-regression.json` |
| Stage the full Pages site | `node scripts/stage-pages.mjs --commit "$(git rev-parse HEAD)"` |
| Serve the staged site at `http://localhost:8000/` | `python3 -m http.server 8000 --directory dist/web` |
| Run the repository suite | `npm test` |
| Check the staged site in Chrome | `node scripts/check-pages-tree.mjs --commit "$(git rev-parse HEAD)" --browser` |

[CI on main](https://github.com/alejandro-publius/cowboys-vs-wizards/actions/workflows/ci.yml) · [Live build manifest](https://alejandro-publius.github.io/cowboys-vs-wizards/build.json) · [Project status](docs/PROJECT-STATUS.md#current-build)

<a id="code-map"></a>

## Source and credits

The seeded engine decides legal moves, damage, and rewards. The session manages the match, and the illustrated UI renders the engine’s events.

| Area | Source |
| --- | --- |
| Rules, cards, and progression | [Showdown engine](src/game/showdown/) · [Match and campaign](src/match/) |
| Board, menu, Saloon, and Attacks | [Illustrated UI](src/ui/showdown-3d/) · [App entry](src/app.js) |
| Shared tools and Poker | [Frontier Kit](packages/frontier-kit/README.md) · [Boot Hill Poker](apps/boot-hill-poker/README.md) |
| Specs, workflows, and evidence | [Kiro workspace](.kiro/) · [Documentation](docs/README.md) · [Repository guidance](AGENTS.md) |

### Card art library

[Card art briefs](prototypes/showdown/ART-DIRECTION.md) · [Card spreadsheet](prototypes/showdown/cards.csv) · [Animation and source assets](docs/character-animation-plan.md)

### Assets and attribution

Michael Alexander’s MEK Sans sets the pixel lettering in the title and Attacks gallery. The capture record names the source for each gameplay and prototype image. [Capture record](docs/evidence/readme-gameplay-captures.md) · [Font and CC0 license](assets/fonts/mek-sans/README.md) · [Title and Modes](https://github.com/alejandro-publius/cowboys-vs-wizards/pull/277) · [Card art and Outrider captures](docs/evidence/showdown-journal-cards.md) · [Build credits](docs/kiro-build-log.md) · [Title art provenance](assets/menu/README.md) · [License](LICENSE)
