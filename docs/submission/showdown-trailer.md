# Showdown retro demo

Watch the 1:38.32 film with optional English captions. The first 1:20.32 follows Showdown and Billy. The last 18 seconds show the same kit in the Replay Inspector, Boot Hill Poker and Switchyard Draft. [Watch the MP4](../media/showdown-trailer.mp4) · [Narration and captions](judge-demo-narration.md)

The separate 21-second spot, [One Point](one-point/README.md), comes in landscape and portrait and has an editable production prompt.

## Shot list

Times are elapsed minutes and seconds. Routes below start at the root of the filmed build. The game shots use its real controls. The two results screens use the game’s artwork and the measured outputs linked below.

| Time | Footage | Route or source |
| --- | --- | --- |
| 0:00.00–0:07.44 | Illustrated title, then Billy’s Twin Draw | `/?menu=1&seed=0`, then `/?gallery=attacks` → Twin Draw → Replay |
| 0:07.44–0:14.92 | Summon on Raven Roost | `/?even-fight=1&battlefield=raven-roost&seed=0` |
| 0:14.92–0:23.20 | Switch the spur between two Sheriffs. The new arrival takes cover and the other fires. | `/?practice=0` → Sheriff → End Turn → Sheriff. Select each in turn. |
| 0:23.20–0:31.20 | Rune Cannon crosses three rings | `/?gallery=attacks` → Rune Cannon → Replay |
| 0:31.20–0:38.56 | Wanted posters, then the painted Dragon and Wraith cards | `/?room=wanted&seed=0`, then `/?saloon=play&seed=0` → Character Book. Both bosses are unlocked in the example save. |
| 0:38.56–0:44.56 | Update Arcs and the Frostcrown Divide preview | `/?gallery=arcs` → Frostcrown Divide → Preview |
| 0:44.56–0:49.60 | The Saloon’s illustrated book opens onto Billy’s table | `/?saloon=play&seed=0` → Billy’s Duel |
| 0:49.60–0:58.52 | Billy fires for two, then one. Bone Wall survives the second shot with one orb. | Billy’s Duel → Current → Proposed |
| 0:58.52–1:07.92 | Attack on turn nine for a Wizard win on turn 18. Take cover for a Cowboy win on turn 21. | Proposed → attack the Horseman → take cover |
| 1:07.92–1:13.60 | The Saloon Journal | `/?saloon=play&seed=0` → Journal |
| 1:13.60–1:20.32 | Billy’s illustrated audit. 59.792% to 51.920% Cowboy wins and 58.136% opening-player wins with the proposal. | [Recorded outcomes and verifier](../evidence/billy-seat-audit/README.md) |
| 1:20.32–1:25.32 | Step from move 22 to 23 to inspect the first divergence | `/replay/#move=22` → Next |
| 1:25.32–1:30.32 | A pair of fours beats ace high. Redeal the same hand. | `/poker/?seed=17` → 1 → Enter → R |
| 1:30.32–1:38.32 | Shared priority passes at 100/200 Copper wins. Copper-only priority fails at 200/200 on the same holdout. | [Standalone Switchyard Draft](../../examples/frontier-kit-consumer/README.md) |

## Open the filmed build

The capture combines the title, selection spur, updated Saloon and Wanted art, Update Arcs, card atlas and Replay Inspector in one review revision. The example campaign used the game’s progression rules to unlock the two boss portraits. The shots were driven through browser controls. [Exact source tree](https://github.com/alejandro-publius/cowboys-vs-wizards/tree/8a606f222aa09d5dfebbd402bfc017423c5e9ce8)

```sh
git fetch origin codex/retro-demo-capture-dec1
git worktree add --detach ../showdown-film-source 8a606f222aa09d5dfebbd402bfc017423c5e9ce8
cd ../showdown-film-source
npm ci
node scripts/stage-pages.mjs --commit 8a606f222aa09d5dfebbd402bfc017423c5e9ce8
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist/web
```

Open the routes above at `http://127.0.0.1:8000/`. For the decision in the film, run `node scripts/billy-balance-gate.mjs --arm candidate` from the capture checkout. To replay Switchyard, pack Frontier Kit, install its tarball in the standalone example and run `npm test` there. The test checks both rules on the holdout and a damaged input. [Installation and commands](../../examples/frontier-kit-consumer/README.md)

The master is 1280 × 720 H.264 at 25 fps, with 2,458 frames, stereo AAC, 13 chapters and a selectable English subtitle track. The Pages build copies this file to `/showdown-trailer.mp4`. [Film master](../media/showdown-trailer.mp4)
