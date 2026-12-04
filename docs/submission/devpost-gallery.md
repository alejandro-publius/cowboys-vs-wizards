# Devpost image gallery

| Image | On-image copy | Capture and evidence |
| --- | --- | --- |
| **Cowboys vs. Wizards · Showdown** | Change one card. Replay the same deals. Play the move where it first matters. | Capture the [title screen](https://alejandro-publius.github.io/cowboys-vs-wizards/?seed=0&menu=1). The copy summarizes the [Devpost pitch](devpost-packet.md#pitch). |
| **Application 1 · Ride or Fight** | Fight the Skeleton, or ride past it to strike the Wizard Base. | Select the Outrider in the [opening duel](https://alejandro-publius.github.io/cowboys-vs-wizards/?outrider=case-e). [Judge walkthrough](../JUDGE-GUIDE.md#play-the-frontier) |
| **Same shot. Two outcomes.** | Move 23. Two attack breaks Bone Wall. One attack leaves it on one orb. Cowboys win on turn 13 with the original rule. Wizards win on turn 20 with the proposal. | Capture the [Replay Inspector](https://alejandro-publius.github.io/cowboys-vs-wizards/replay/#move=23). [Recorded duel](../evidence/billy-replay.md) |
| **Test the card on the same deals** | Run both versions on 16 deals, with each side going first. Open a match that changed winners. | In the [Balance Lab](https://alejandro-publius.github.io/cowboys-vs-wizards/replay/?lab=showdown&seed=726421042), click **Run 16 deals**. The recorded browser run showed 4 of 32 matchups changed winner. [Lab procedure](devpost-packet.md#pitch) |
| **Kiro’s save hook checks the evidence** | One Ride past rule edit marked all 10 saved positions stale. Restoring the rule made all 10 fresh. | Use the [save-hook excerpt](../demo-atlas/screens/672-save-marks-replays-stale.webp). [Native save receipts](../evidence/dec4-live-kiro/save-hook.json) |
| **Application 2 · Boot Hill Poker** | Choose what to keep in five-card draw. Seed 17 deals the same opening hand in the browser and terminal. | Open [seed 17](https://alejandro-publius.github.io/cowboys-vs-wizards/poker/?seed=17). Keep the ten of hearts and draw four cards. [Poker rules and CLI](../../apps/boot-hill-poker/README.md#play) |

## README attack replays

The GIFs capture the original Showdown browser replays from [build 10dd8e5](https://github.com/alejandro-publius/cowboys-vs-wizards/commit/10dd8e5ecec24b2289fb78f05f9f583e27204e6e). Open [Attacks](https://alejandro-publius.github.io/cowboys-vs-wizards/?gallery=attacks), select the move, and choose **Replay attack**. The names and effects are defined in the [Attacks gallery data](../../src/ui/showdown-3d/attack-gallery-data.js).

| README GIF | Move to select |
| --- | --- |
| [Rune Cannon](../media/showdown-rune-cannon.gif) | Rune Cannon |
| [Snake in My Boot](../media/showdown-boot-trick.gif) | Boot Trick |
| [Buffalo Stampede](../media/showdown-buffalo-stampede.gif) | Buffalo Stampede |
| [The Posse](../media/showdown-canteen-shootout.gif) | Canteen Shootout |

## Earlier Dragon capture set

| Upload | Caption | Alt text |
| --- | --- | --- |
| [Scout the Graveyard Dragon](https://alejandro-publius.github.io/cowboys-vs-wizards/?turn=dragon-c5) | Your Bear Trap is set. Should the Ranger attack the resting Dragon or the Jack-o’-Lantern? Try the turn from the Wanted board before starting the six-stop Trail. | The Ranger aims at the Dragon. The forecast says the Dragon would survive on two life and hit back, leaving the Ranger on one. |
| [Hunt for the Captured Dragon](https://alejandro-publius.github.io/cowboys-vs-wizards/?room=wanted) | Win five Dragon hunts and the boss joins your collection. Lasso and Ranger are a separate bonus choice. | Captured Dragon appears under “Earned on hunt five” with a deck-building button. Lasso and Ranger appear under “Choose one bonus card.” |
| [View the Captured Dragon card](https://alejandro-publius.github.io/cowboys-vs-wizards/?book=1) | A boss you fought now fights for you. One Captured Dragon takes a slot in the player's saved 16-card deck. | The deck builder shows one Captured Dragon between Deadeye and Covered Wagon. The footer reads “Deck 16 of 16.” |
| [04-boot-hill-poker.png](../media/devpost/04-boot-hill-poker.png) (optional) | At the Saloon's back table, play five-card draw against the Wizard. Choose which cards to toss or replay the same deal. | An amber terminal shows a ten-high Cowboy hand, five hidden Wizard cards and controls to hold, draw or replay seed 17. |

## How the images were captured

The first three are browser captures of the illustrated Showdown build at [`79c1d0d`](https://github.com/alejandro-publius/cowboys-vs-wizards/commit/79c1d0d40d7575967059fecf9b7ef3551a563e4d). For the first image the runner opened Table A from Wanted, took control on turn five of seed 3, selected the Ranger and hovered the Dragon. This rehearsal grants no career reward.

For the paid hunt, the capture run started with a save code produced by engine wins through the six Trail stops and the first four Dragon hunts. The runner imported it through Camp, played the fifth hunt through the board controls on seed 6 and checked the resulting save. It added the captured card, removed another card, saved the deck, reloaded the page and reopened the builder. The published browser check can also play all five hunts from a Trail-complete save. [Browser journey](../../scripts/browser-showdown-bounty-journey.mjs)

The optional Poker PNG is the original seed-17 browser capture from PR #235. [Original file and capture manifest](https://github.com/alejandro-publius/cowboys-vs-wizards/tree/8a641d18532fdb2b5cf7a0adec068d75128aee1b/docs/evidence/devpost-gallery)
