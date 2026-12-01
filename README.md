# Cowboys vs. Wizards: Showdown

I built **Frontier Kit** for solo card-game designers like me. **Kiro is my R&D team.** It proposed cutting Billy’s attack from two to one. Across **100,000 bot duels**, Cowboys won **59.8%** with the original Billy and **51.9%** with the proposal. I can replay the same shot both ways and decide what ships. [Replay Billy’s shot](https://alejandro-publius.github.io/cowboys-vs-wizards/?saloon=review) · [Inspect the paired results](docs/evidence/billy-seat-audit/README.md)

Even a dedicated design team revisits balance after release. Wizards of the Coast banned three cards from Magic’s Standard format on August 10, 2026 to slow play and make room for more strategies. If you design a two-sided game, try the same check on Switchyard Draft, then plug in your own rules. [Wizards’ announcement](https://magic.wizards.com/en/news/announcements/banned-and-restricted-august-10-2026) · [Run the standalone example](examples/frontier-kit-consumer/README.md) · [Connect your game](packages/frontier-kit/API.md)

[![The illustrated Showdown title screen. A cowboy and a wizard face off under a pixel-art marquee.](docs/media/showdown-readme-title.webp)](https://alejandro-publius.github.io/cowboys-vs-wizards/)

A haunted Western card duel you can play in your browser. Break the Wizard Base before yours falls. Fight a defender head-on or ride past it to strike the Base. Win on the six-stop Trail, build a 16-card deck, and bring defeated bosses back as playable cards.

<a id="play-showdown"></a>

**[Play Showdown](https://alejandro-publius.github.io/cowboys-vs-wizards/)** · [Watch the gameplay trailer](https://alejandro-publius.github.io/cowboys-vs-wizards/showdown-trailer.mp4) · [Judge walkthrough](docs/JUDGE-GUIDE.md) · [Build locally](#local-build)

## Pick a fight

| Start here | What you can play |
| --- | --- |
| [Boot Hill campaign](https://alejandro-publius.github.io/cowboys-vs-wizards/?board=1) | Clear the Trail, earn cards, and build your deck in Camp. Your progress saves in the browser. |
| [Even Fight](https://alejandro-publius.github.io/cowboys-vs-wizards/?even-fight=1) | Pick a battlefield and duel the Wizard, or [pass the screen](https://alejandro-publius.github.io/cowboys-vs-wizards/?even-fight=two) for local two-player. |
| [Ride or Fight?](https://alejandro-publius.github.io/cowboys-vs-wizards/?outrider=case-e) | Decide whether to fight the Skeleton or ride past it to hit the Wizard Base. Replay the turn to try the other choice. |

[Rules and cards](prototypes/showdown/RULEBOOK.md) · [Lightweight version](https://alejandro-publius.github.io/cowboys-vs-wizards/graybox/)

## Attacks

The gallery shows each move’s target and effect. Try the Sheriff’s **Last Call**, the Wizard’s **Rune Cannon**, or **Singularity**, then use **Play Reel** to watch a sequence.

<a href="https://alejandro-publius.github.io/cowboys-vs-wizards/?gallery=attacks">
  <picture>
    <source media="(max-width: 640px)" srcset="docs/media/showdown-readme-attacks-mobile.webp">
    <img src="docs/media/showdown-readme-attacks.webp" alt="The in-game Attacks gallery with Rune Cannon selected and its three rune gates shown in the inspector.">
  </picture>
</a>

[Open the Attacks gallery](https://alejandro-publius.github.io/cowboys-vs-wizards/?gallery=attacks)

## From a Wanted poster to your deck

Scout the Graveyard Dragon from **Wanted** and take the Ranger’s turn. After you clear the Trail, win five hunts against the same boss to earn its card. Open the captured portrait, choose **Build with**, and swap a card into your deck.

<picture>
  <source media="(max-width: 640px)" srcset="docs/media/frontier-dragon-capture-mobile.webp">
  <img src="docs/media/frontier-dragon-capture.webp" alt="Scout the Graveyard Dragon from Wanted, win five hunts to earn the Captured Dragon, then add the card to your deck.">
</picture>

[Scout the Dragon](https://alejandro-publius.github.io/cowboys-vs-wizards/?room=wanted) · [Play turn five](https://alejandro-publius.github.io/cowboys-vs-wizards/?turn=dragon-c5) · [Character book](https://alejandro-publius.github.io/cowboys-vs-wizards/?saloon=play) · [Boot Hill Poker](https://alejandro-publius.github.io/cowboys-vs-wizards/poker/) · [Hunt and deck screenshots](docs/submission/devpost-gallery.md)

<details>
<summary>See the six Trail battlefields</summary>

![Boot Hill, Raven Roost, Bone Fence, Imp Hollow, Hexed Mile, and Dragon’s Roost, captured during play.](docs/media/six-trail-battlefields.webp)

</details>

<a id="how-kiro-reviews-a-card-change"></a>
<a id="inside-the-night-shift"></a>

## How we built it with Kiro

Kiro helps the developers write specs, reproduce bugs, propose updates, and verify builds. Its Rail Yard draft maps how a new battlefield, outlaw, card, and attack could affect 11 existing cards. In a separate 100,000-duel audit on matching deals, a proposed Billy change moved the Cowboys’ bot win rate from 59.792% to 51.920%. Billy’s Trail card still has 2 attack while the proposal awaits a design decision. [Rail Yard review](docs/evidence/showdown-rail-yard-proposal.md) · [Balance audit](docs/evidence/billy-seat-audit/README.md) · [Kiro brag sheet](docs/submission/kiro-brag-sheet.md#how-kiro-reviews-showdown-updates)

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

A separate Python referee agreed with the JavaScript engine at all **5,086 played positions** in 100 recorded duels. Its alternate-move audit classifies the disagreements, including the open empty-board Hellfire ruling. [Independent referee report](docs/evidence/claude-referee-legal-branches.md)

[Native Kiro CLI record](docs/evidence/kiro-night-shift-native.png) · [Observed Kiro usage](docs/KIRO_USAGE.md)

</details>

## Local build

Use Node.js 22.18 or later.

```sh
npm ci
npm run build -- --diorama --contest
```

Open `dist/cowboys-vs-wizards-showdown-3d.html` for the illustrated game offline. Add `?practice=0` for a fixed Boot Hill deal.

| Task | Command |
| --- | --- |
| Build the lightweight board | `npm run build` |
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

[MEK Sans](assets/fonts/mek-sans/README.md) by Michael Alexander is released under CC0 and sets the pixel lettering in the title and Attacks gallery. The README captures of the title, Attacks, and Billy’s table come from staged build `b717ad7`. The Dragon walkthrough combines approved project artwork. The [build log](docs/kiro-build-log.md) records work by Alex, Fable, Kiro, Codex, and Tripo. [Title art provenance](assets/menu/README.md) · [License](LICENSE)
