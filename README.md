# Cowboys vs. Wizards: Showdown

I built **Frontier Kit** so one card-game designer can do balance R&D with Kiro. For a new card or battlefield, the kit turns recorded games into a developer update. It shows who gained, what happened to the opening advantage, where the first result changed, and which matchups still need evidence. I decide what ships. [Read the Showdown balance bulletin](docs/evidence/showdown-balance-brief.md) · [Use it with your game](packages/frontier-kit/API.md#review-a-card-or-battlefield-update)

Kiro proposed three one-card edits. Two missed the tuning target. Billy’s one-point attack reduction passed, and a separate **100,000-duel** comparison moved Cowboy wins from **59.8% to 51.9%**. The opening player still won **58.1%**. [Paired results and decision record](docs/evidence/billy-seat-audit/README.md)

[![The illustrated Showdown title screen. A cowboy and a wizard face off under a pixel-art marquee.](docs/media/showdown-readme-title.webp)](https://alejandro-publius.github.io/cowboys-vs-wizards/)

A haunted Western card duel you can play in your browser. Break the Wizard Base before yours falls. Fight a defender head-on or ride past it to strike the Base. Win on the six-stop Trail, build a 16-card deck, and bring defeated bosses back as playable cards.

<a id="play-showdown"></a>

**[Play Showdown](https://alejandro-publius.github.io/cowboys-vs-wizards/)** · **[Play Boot Hill Poker](https://alejandro-publius.github.io/cowboys-vs-wizards/poker/)** · [Watch the 1:38 retro demo](https://alejandro-publius.github.io/cowboys-vs-wizards/trailer/) · [Watch One Point (0:21)](https://alejandro-publius.github.io/cowboys-vs-wizards/docs/submission/one-point/) · [Replay Billy’s shot](https://alejandro-publius.github.io/cowboys-vs-wizards/replay/#move=23) · [Judge walkthrough](docs/JUDGE-GUIDE.md) · [Build locally](#local-build)

## One kit, two games

Showdown and Boot Hill Poker are the two applications for **Skeleton Crew**. Both use Frontier Kit to reproduce a deal from its seed and compare two versions of a rule with each side going first. Each game supplies its own rules and decides what counts as a win. [Frontier Kit](packages/frontier-kit/README.md) · [Two-game verification](docs/evidence/frontier-kit-two-games.md)

Pick a starting seed in the **Balance Lab**. Test Billy’s one-point change or the Cowboy’s Poker discard strategy on 16 deals from both seats. Open any Showdown result at its first changed move, or take the same Poker hand yourself. [Run a balance test](https://alejandro-publius.github.io/cowboys-vs-wizards/replay/?lab=showdown)

| Application | A decision you can reproduce | Source |
| --- | --- | --- |
| Showdown | At move 23, Billy’s two-attack shot drops Bone Wall. At one attack it survives with one orb. Two attack is still the campaign rule. | [Showdown application](prototypes/showdown/) · [Duel engine](src/game/showdown/) |
| Boot Hill Poker | Keep all five cards or choose discards. On the 1,000 held-out games, the Cowboy won 308 with the keep-all policy and 500 with the standard discard policy. | [Poker application](experiments/boot-hill-poker/) · [Paired results](docs/evidence/frontier-kit-two-games.md) |

Download Switchyard Draft to try the kit offline. The starter includes the npm package and a six-turn game. Run its tests to see a fair rule pass, a biased rule fail and an incomplete record rejected. [Download the starter](https://alejandro-publius.github.io/cowboys-vs-wizards/kit/switchyard-draft.tgz) · [Download Frontier Kit](https://alejandro-publius.github.io/cowboys-vs-wizards/kit/frontier-kit.tgz) · [SHA-256 checksums](https://alejandro-publius.github.io/cowboys-vs-wizards/kit/SHA256SUMS) · [Installation and commands](examples/frontier-kit-consumer/README.md)

Eight independent Kiro sessions used the packaged API guide to write small game and reporting tools. Their submissions passed all 50 hidden fixtures. [Consumer tasks and results](docs/evidence/frontier-kit-cold-adoption/README.md)

## Pick a fight

On a fresh save, **Play** takes you straight to the Outrider’s decision. Select the rider, then choose the Skeleton to fight or the Wizard Base to ride past. Replay the turn to see what the other choice costs. **Modes** opens Campaign and Even Fight. During a duel, select another ready troop to move the brass spur to it. Turn on **Music** for the battlefield score or **Sound** for attack cues. Boot Hill and Imp Hollow have alternate arrangements for rematches. [Soundtrack credits](https://github.com/alejandro-publius/cowboys-vs-wizards/blob/8a606f222aa09d5dfebbd402bfc017423c5e9ce8/assets/audio/battlefields/CREDITS.txt)

<a href="https://alejandro-publius.github.io/cowboys-vs-wizards/?outrider=case-e">
  <picture>
    <source media="(max-width: 640px)" srcset="docs/media/showdown-scroll-phone.webp">
    <img src="docs/media/showdown-journal-battle.webp" alt="The selected Outrider on Bone Fence. The Skeleton is marked Fight and the Wizard Base is marked Ride past.">
  </picture>
</a>

| Start here | What you can play |
| --- | --- |
| [Boot Hill campaign](https://alejandro-publius.github.io/cowboys-vs-wizards/?board=1) | Clear the Trail, earn cards, and build your deck in Camp. Your progress saves in the browser. |
| [Even Fight](https://alejandro-publius.github.io/cowboys-vs-wizards/?even-fight=1) | Pick a battlefield and duel the Wizard, or [pass the screen](https://alejandro-publius.github.io/cowboys-vs-wizards/?even-fight=two) for local two-player. |
| [Update Arcs](https://alejandro-publius.github.io/cowboys-vs-wizards/?gallery=arcs) | Browse Sundown Mesa, The Veiled Coast and Frostcrown Divide. In the gallery, choose **Playtest the arcs** to try the proposed decks. [Meet the twelve proposed recruits](docs/design/arc-recruits.md) · [Playtest all three regional decks](https://alejandro-publius.github.io/cowboys-vs-wizards/playtests/arcs/). |

[Rules and cards](prototypes/showdown/RULEBOOK.md) · [Lightweight version](https://alejandro-publius.github.io/cowboys-vs-wizards/graybox/)

Open **Leaderboard** in Camp to see your solo Cowboy wins ranked by fewest turns for each encounter and build. Send a challenge link to a friend. Once that Trail stop is unlocked, **Play this challenge** opens the same seed with their own campaign deck. [Open the leaderboard](https://alejandro-publius.github.io/cowboys-vs-wizards/?room=leaderboard) · [Example standings](docs/evidence/showdown-camp-leaderboard.md)

## Attacks

The gallery shows each move’s target and effect. Try the Sheriff’s **Last Call**, the Wizard’s **Rune Cannon**, or **Singularity**, then use **Play Reel** to watch a sequence.

<a href="https://alejandro-publius.github.io/cowboys-vs-wizards/?gallery=attacks">
  <picture>
    <source media="(max-width: 640px)" srcset="docs/media/showdown-readme-attacks-mobile.webp">
    <img src="docs/media/showdown-readme-attacks.webp" alt="The in-game Attacks gallery with Rune Cannon selected and its three rune gates shown in the inspector.">
  </picture>
</a>

[Open the Attacks gallery](https://alejandro-publius.github.io/cowboys-vs-wizards/?gallery=attacks)

## Character Book

All 30 cards have illustrated parchment faces drawn in the style of Update Arcs I–III and the Attacks gallery. Select a card in the Character Book and choose **Play card** to see the same illustration in your hand.

[![The Cowboy shelf of the Character Book with the Captured Wraith’s starred hat and brass lantern on its parchment card.](docs/media/showdown-scroll-field-guide.webp)](https://alejandro-publius.github.io/cowboys-vs-wizards/?book=1)

[Open the Character Book](https://alejandro-publius.github.io/cowboys-vs-wizards/?book=1) · [See all 30 cards](docs/media/showdown-scroll-collection.webp) · [Compare the Character Book before and after](docs/media/showdown-character-book-before-after.webp)

## From a Wanted poster to your deck

Scout the Graveyard Dragon from **Wanted** and take the Ranger’s turn. After you clear the Trail, win five hunts against the same boss to earn its card and reveal its Cowboy portrait. Open that portrait, choose **Build with**, and swap a card into your deck.

[![The Wanted board after five wins per boss. The Dragon wears a gold harness and the Wraith carries a brass lantern.](docs/media/showdown-wanted-captured.webp)](https://alejandro-publius.github.io/cowboys-vs-wizards/?room=wanted)

[Scout the Dragon](https://alejandro-publius.github.io/cowboys-vs-wizards/?room=wanted) · [Play turn five](https://alejandro-publius.github.io/cowboys-vs-wizards/?turn=dragon-c5)

<details>
<summary>See the six Trail battlefields</summary>

![Boot Hill, Raven Roost, Bone Fence, Imp Hollow, Hexed Mile, and Dragon’s Roost, captured during play.](docs/media/six-trail-battlefields.webp)

</details>

<a id="how-kiro-reviews-a-card-change"></a>
<a id="inside-the-night-shift"></a>

## How we built it with Kiro

When a deck wins more often, Frontier Kit can show how much of the difference comes from facing a different mix of opponents or maps. In one controlled example the deck gained six percentage points with identical rules. The report also names any matchup whose results are missing. [Worked field comparison](docs/evidence/kiro-field-mix.md) · [Review a card or battlefield](packages/frontier-kit/API.md#review-a-card-or-battlefield-update)

Kiro also reviews changes to the tools a designer uses to make that call. In a blinded review it caught a replay from the wrong ruleset. On six further unseen changes, the guided reviewer reached five correct decisions and missed a faulty checksum change. The unguided reviewer reached all six. The shipped writer passed the independent check. [Replay review](docs/evidence/kiro-native-review-study/README.md) · [Six paired reviews](docs/evidence/kiro-review-guide-holdout/README.md) · [Kiro capability scorecard](docs/evidence/kiro-capability-register.md) · [Kiro brag sheet](docs/submission/kiro-brag-sheet.md#how-kiro-reviews-showdown-updates)

<details>
<summary>Night Shift development workflows and recorded test replays</summary>

Kiro’s Cautious Sheriff and Reckless Wizard each wrote a playbook. The referee played eight deals from both starting seats. The map follows that recorded arena match, the card forge that produced Dusty Pete, and the balance and release reviews.

<picture>
  <source media="(max-width: 640px)" srcset="docs/media/frontier-night-shift-mobile.svg">
  <source media="(max-width: 940px)" srcset="docs/media/frontier-night-shift.svg">
  <img src="docs/media/frontier-workflow-map.svg" alt="Kiro’s Night Shift workflow map. The Sheriff won 13 of 16 duels, and 54 of 54 choices in the featured replay were verified. The map also shows the card forge, balance review, save hook, Power, Night Watch, and Python audit.">
</picture>

[Full-size animated map](docs/media/frontier-workflow-map.svg) · [Expanded diagram](docs/media/frontier-night-shift.svg) · [Workflow evidence](docs/evidence/frontier-workflows.md)

At the Saloon, fire Billy’s **current two-damage shot** and watch Bone Wall fall. Fire **Kiro’s proposed one-damage shot** on the same deal and Bone Wall survives with one orb. Take over on turn nine and choose whether to attack the Headless Horseman or take cover.

[![The in-game Billy table after taking cover. The replay reports a Cowboy win on turn 21.](docs/media/showdown-readme-billy.webp)](https://alejandro-publius.github.io/cowboys-vs-wizards/?saloon=review)

[Play the recorded review](https://alejandro-publius.github.io/cowboys-vs-wizards/?saloon=review) · [See both outcomes and replay seeds](docs/evidence/billy-replay.md)

### Built with Kiro

1. **Write the rules.** The spec sets a 45–55% faction win band and limits how much the opening seat’s edge can increase. [Balance contract](.kiro/specs/night-shift-balance-contract/requirements.md)
2. **Propose one change.** A Kiro CLI agent can edit one number in a scratch copy. A separate reviewer compares both versions on matching deals. In a separate open-choice run, the reviewer rejected all six proposals. [Native workflow](.kiro/workflows/night-shift-review.workflow.json) · [Six rejections](docs/evidence/billy-seat-audit/README.md#native-free-choice-workflow-six-proposals-six-rejections)
3. **Test and replay it.** Across **100,000 bot duels** on 25,000 held-out seeds, Cowboy wins moved from **59.792% to 51.920%** with the proposed Billy cut. The opening seat still won 58.136%. Trail Billy still has 2 attack. [Audit protocol, recorded results, and reproduction commands](docs/evidence/billy-seat-audit/README.md)

| Kiro feature | What it did in Showdown |
| --- | --- |
| **Hooks and steering** | A file-save hook rechecked ten Outrider positions after a rule edit. Scoped steering loaded for an engine read and stayed out of a UI read. [Hook receipts](docs/evidence/outrider-gate/hook-receipts.jsonl) · [Native steering check](docs/evidence/showdown-scoped-steering.md) |
| **Power and MCP** | Kiro played Boot Hill with legal moves and one seat’s view. Changing the rules file marked a saved replay stale. [Installed Power runs](docs/evidence/showdown-installed-power.md) |
| **Crew and release review** | A scheduled Crew job compared two revisions on the same 1,000 deals from both seats. A separate CLI release reviewer refused a mismatched commit before running tests. [Crew record](docs/evidence/night-shift/crew-scheduled-2026-11-20.json) · [Release review](docs/evidence/showdown-native-release-workflow/positive-report.md) |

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
| Export the two replays through their first difference | `node scripts/showdown-replay.mjs --billy --minimize > billy-regression.json` |
| Stage the full Pages site | `node scripts/stage-pages.mjs --commit "$(git rev-parse HEAD)"` |
| Serve the staged site at `http://localhost:8000/` | `python3 -m http.server 8000 --directory dist/web` |
| Run the repository suite | `npm test` |
| Check the staged site in Chrome | `node scripts/check-pages-tree.mjs --commit "$(git rev-parse HEAD)" --browser` |

[CI on main](https://github.com/alejandro-publius/cowboys-vs-wizards/actions/workflows/ci.yml) · [Live build manifest](https://alejandro-publius.github.io/cowboys-vs-wizards/build.json) · [Project status](docs/PROJECT-STATUS.md#current-build)

<a id="code-map"></a>

## Source and credits

The seeded engine decides legal moves, damage, and rewards. The session manages the match, and the illustrated UI renders the engine’s events. Showdown and Boot Hill Poker share the seeded generator and paired balance audit through Frontier Kit.

| Area | Source |
| --- | --- |
| Rules, cards, and progression | [Showdown engine](src/game/showdown/) · [Match and campaign](src/match/) |
| Board, menu, Saloon, and Attacks | [Illustrated UI](src/ui/showdown-3d/) · [App entry](src/app.js) |
| Shared tools and Poker | [Frontier Kit](packages/frontier-kit/README.md) · [Boot Hill Poker](experiments/boot-hill-poker/README.md) |
| Specs, workflows, and evidence | [Kiro workspace](.kiro/) · [Documentation](docs/README.md) · [Repository guidance](AGENTS.md) |

### Card art library

[Card art briefs](prototypes/showdown/ART-DIRECTION.md) · [Card spreadsheet](prototypes/showdown/cards.csv) · [Animation and source assets](docs/character-animation-plan.md)

### Assets and attribution

Michael Alexander’s MEK Sans sets the pixel lettering in the title and Attacks gallery. The December 1 title capture shows the first-play menu. The December 2 Outrider captures show the brass corners around the Skeleton and the mint oval around the Wizard Base. The Attacks capture comes from staged build `b717ad7`. The Billy still comes from the [December 1 film](docs/submission/showdown-trailer.md). The Dragon walkthrough combines approved project artwork. [Font and CC0 license](assets/fonts/mek-sans/README.md) · [Title and Modes](https://github.com/alejandro-publius/cowboys-vs-wizards/pull/277) · [Card art and Outrider captures](docs/evidence/showdown-journal-cards.md) · [Build credits](docs/kiro-build-log.md) · [Title art provenance](assets/menu/README.md) · [License](LICENSE)
