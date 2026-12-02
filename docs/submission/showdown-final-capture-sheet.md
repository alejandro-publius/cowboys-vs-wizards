# Showdown final capture sheet

The [current narrated repo demo](../media/showdown-trailer.mp4) runs 1:38.32. This page documents a separate longer edit.

Claude Code drafted this handoff on December 1, 2026, from `232b524`. The planned walkthrough runs 2:44, or 2:36 without the optional sixth shot. It opens with a Boot Hill win and ends with a developer reviewing a Kiro proposal. The first three shots now have a 37.083-second silent take from the illustrated `cf56e93` build. Label each segment by its filmed build. The owner still needs to approve the narration and final cut. [Recording details](#recorded-boot-hill-opening) · [Publication checklist](#left-open-for-the-owner)

The silent 1:51 review export is **reference footage only**. Its parts are mapped in [What the 1:51 reference covers](#what-the-151-reference-covers). Every gameplay clip in it predates this build's Play picker and troop silhouettes.

## At a glance

| # | Time | Len | Shot | Footage |
| --- | --- | --- | --- | --- |
| 1 | 0:00–0:18 | 18 s | Boot Hill: the last turn | Recorded, raw 0:00–0:14.067 |
| 2 | 0:18–0:32 | 14 s | The win reward | Recorded, raw 0:14.067–0:24.567 |
| 3 | 0:32–0:42 | 10 s | The Trail's next stop | Recorded, raw 0:24.567–0:37.083 |
| 4 | 0:42–1:02 | 20 s | Ride or Fight? | RECAPTURE |
| 5 | 1:02–1:22 | 20 s | Wanted: scout the Dragon | NEW |
| 6 | 1:22–1:30 | 8 s | Hunt five: the boss joins you (optional, cut first) | RECAPTURE |
| 7 | 1:30–1:42 | 12 s | More ways to play | RECAPTURE / NEW |
| 8 | 1:42–1:52 | 10 s | Kiro: the developer's ask | NEW (terminal) |
| 9 | 1:52–2:04 | 12 s | Kiro: the Rail Yard draft | NEW (editor) |
| 10 | 2:04–2:19 | 15 s | Review: cards and decks affected | NEW (terminal) |
| 11 | 2:19–2:34 | 15 s | Review: the decision gate | NEW (terminal) |
| 12 | 2:34–2:44 | 10 s | End card | NEW, or reuse the 1:51 end card |

NEW: no existing footage. RECAPTURE: older footage exists, but it shows an earlier build. The draft narration has 275 words over 164 seconds, about 101 words per minute. It has not been timed aloud.

## Recorded Boot Hill opening

The rehearsal and the filmed take used fresh Chrome profiles on seed 0. Both played exactly the same actions, including 11 card plays and 15 attacks. On turn 17 the Sheriff took the Wizard Base's last orb. The player kept Covered Wagon, returned to the Campaign picker and opened Raven Roost. The filmed run reported zero browser errors.

`Showdown_Boot_Hill_Opening.mp4` contains 2,225 H.264 frames at 1920 × 1080 and 60 fps, with no audio track. Its SHA-256 is `fe29a2edc11326239e7727b0f6903e4a86f0c7e0cee5e074d181502d3a9cb658`. The staged pages manifest identified `cf56e93c96df870726e5b963f866eb60075f7782`. The table’s planned edit points and the raw take’s actual timestamps serve different purposes.

## Before recording

1. **Stage the pinned build** on the capture machine, using the [trailer's recipe](https://github.com/alejandro-publius/cowboys-vs-wizards/blob/232b524998db7a0789383ae0b45184c55b180b9a/docs/submission/showdown-trailer.md#recreate-the-cut): `npm ci`, then `node scripts/stage-pages.mjs --commit 232b524998db7a0789383ae0b45184c55b180b9a`, then `python3 -m http.server 8000 --bind 127.0.0.1 --directory dist/web`. The root is built with `--diorama --contest` (`scripts/stage-pages.mjs:38`). Open `/build.json` and confirm it names `232b524998db…`. If you film another build, change every caption to match it.
2. **Use a fresh browser profile.** Shot 2's bonus offer is seeded by the saved roll count, so only a new save shows Covered Wagon and Deadeye (`src/game/showdown/progress.js:183-188`). Capture shots 1–3 in one session. Use a 1920×1080 window, the same size as the 1:51 export, and crop the browser's own interface.
3. **Check the title.** It must show **Play**, **Saloon**, **Camp**, **Attacks** and **•••**. **Ride or Fight?** sits under **•••** and appears only when the Outrider gate verified `case-e` at build time (`src/app.js:298-305`; **•••** is `scripts/build-graybox.mjs:109`). If it is missing, stop: shot 4 has no verified position.
4. **Play at recorded speed.** Jump cuts and held real frames are allowed. Speed changes, staged frames and mock interfaces are not ([judge demo rules](judge-demo-script.md#before-recording)).
5. **Persistent caption.** Shots 1–7: `Build 232b524 · scripted capture · not a human playtest`, or `Build 232b524 · played by the developer · not a first-time playtest` if a person plays. Shots 8–11: `Developer tools in this repository · zero duels run · no card or rule changed`. Use plain text. A designed title card needs the owner's approval.
6. **Keep product names off screen.** Exact attribution belongs in the written description. On screen, write "another AI coding tool" and "a browser" ([rules check](rules-check.md#risks-to-settle-before-submitting)). The organisers decide whether this is required. Kiro may be named.

## Shot list

Clicks are in **bold**. Narration is a draft for the owner, who may re-record it, rewrite it or cut it. Where the narration describes a frame, the frame must match it. If it does not, change the words, not the footage.

### 1 · 0:00–0:18 · Boot Hill: the last turn

- **Picture and clicks.** Open `http://127.0.0.1:8000/?seed=0`, then **Play** → **Campaign** → **Boot Hill**. `?seed` fixes the deal for retakes (`src/app.js:36-38`, `:135`). Play the duel, then cut into its final Cowboy turn with a visible cut. End on an attack that takes the Wizard Base's last orb, not a fatigue win, and hold on the win.
- **On screen.** The persistent caption only.
- **Narration (33 words).** "Showdown is a haunted-Western card duel that runs in your browser. You lead the Cowboys and choose every attack, and your troops shield your Base. This hit takes the Wizard Base's last orb."
- **Source.** Pitch: [brag sheet](kiro-brag-sheet.md), line 31. Route: `src/ui/showdown-3d/play-flow.js:37-64`. The keyboard check on the illustrated `232b524` build won Boot Hill on `?seed=0` in 8 turns, with 11 plays and 15 attacks. [Browser follow-up](../evidence/claude-showdown-followup.md)

### 2 · 0:18–0:32 · The win reward

- **Picture and clicks.** In the illustrated `cf56e93` rehearsal the board showed **Choose a card**, with **Covered Wagon** and **Deadeye**. Choose **Covered Wagon**, then hold on **Added Covered Wagon** and **Build with Covered Wagon**.
- **On screen.** The available cards and the confirmation after selection.
- **Narration (19 words).** "Winning earns a bonus card. I’ll take Covered Wagon, a troop with Guard I can build around next match."
- **Source.** Panel text: `src/ui/showdown-screen.js:97`, `:100`, `:425-433`. Payout and offer were computed from the engine for a new save ([verification](#verification-receipt)). The deck stays at 16 cards.

### 3 · 0:32–0:42 · The Trail's next stop

- **Picture and clicks.** In the duel header, **Play** → **Campaign**. The picker shows "Boot Hill, Cleared", "Raven Roost, Play" and "The Bone Fence, Locked". The pager reads "1–3 / 6".
- **On screen.** The persistent caption only.
- **Narration (18 words).** "Each win opens the next of six Trail duels. Raven Roost is next, and it pays the Outrider."
- **Source.** Header Play and tile states: `src/ui/showdown-3d/play-flow.js:8-12`, `:55-64`, `:72-76`. Raven Roost pays Outrider ×2 (`src/game/showdown/trail.js`).

### 4 · 0:42–1:02 · Ride or Fight?

- **Picture and clicks.** Cut to a fresh load of `/`. Click **•••** → **Ride or Fight?**. Hold on the lesson "Choose the Outrider. Attack a troop, or ride past it to the Wizard Base." Click **Outrider** → **Skeleton** and let the exchange resolve. Then **Restart this duel** → **Outrider** → **Wizard Base**.
- **On screen.** Lower third: `Title → ••• → Ride or Fight?`
- **Narration (33 words).** "Ride or Fight? replays one recorded turn with the Outrider. Strike the Skeleton and it hits back. Ride past it, and you hit the Wizard Base instead. Restart puts the same turn back."
- **Source.** Lesson and restart text: `src/app.js:286`, `src/match/showdown-outrider.js:27`. The counterattack line comes from the [earlier 1:59 transcript](https://github.com/alejandro-publius/cowboys-vs-wizards/blob/232b524998db7a0789383ae0b45184c55b180b9a/docs/submission/judge-demo-narration.md#007--fight-then-ride) at `dad6175`, where the Skeleton dropped to two orbs and the Outrider to one. Confirm it on the new frames.

### 5 · 1:02–1:22 · Wanted: scout the Dragon

- **Picture and clicks.** From the title, **Saloon** → **Wanted** → **Scout the Graveyard Dragon**. On Table A, click **Ranger attacks the Dragon**. Hold on "Recorded lines". Then click **Try Table B** and choose **Ranger attacks the Dragon** again so the flipped result shows. End on **Back to Wanted**.
- **On screen.** Lower third: `Saloon → Wanted → Scout the Graveyard Dragon`. Keep the room's own caveat readable: "Playing the rest of the duel yourself can change the result."
- **Narration (36 words).** "In the Saloon, the Wanted board lets you scout a boss before you hunt it. Shoot the resting Dragon, or its Jack-o'-Lantern? The recorded bot lines answer, and on the second table the better target flips."
- **Source.** Controls: `src/ui/showdown-3d/saloon-room.js:43`, `src/ui/showdown-camp.js:52-53`, `apps/replay-room/src/room.mjs:8-14`, `:125-137`, `:227-228`, `src/app.js:240`. Recorded lines from [`lessons.json`](../../apps/replay-room/src/lessons.json): Table A (seed 3) Dragon → Cowboys win on turn 15, Jack → Wizards on turn 10. Table B (seed 70) Dragon → Wizards on turn 14, Jack → Cowboys on turn 17. These are fixed-policy bot lines, not human results ([search and replay](../../experiments/showdown-dragon-strategy/rival-README.md)). Scouting works on a fresh save ([judge walkthrough](../JUDGE-GUIDE.md#play-the-frontier)).

### 6 · 1:22–1:30 · Hunt five: the boss joins you (optional, cut first)

- **Picture and clicks.** Start from a save with the Trail finished and four Dragon hunts won. Win the fifth hunt. Hold on "Captured Dragon joins your collection", "Earned on hunt five" and **Build with Captured Dragon**.
- **On screen.** The panel text.
- **Narration (14 words).** "Finish the Trail, win five hunts against one boss, and it joins your collection."
- **Source.** `src/ui/showdown-screen.js:413-423`; [current build](../PROJECT-STATUS.md#current-build). The save setup is the one the [bounty journey check](../../scripts/browser-showdown-bounty-journey.mjs) uses, and it needs Playwright. If the save is not ready, cut the shot. Alternatively, with the owner's approval, use [gallery stills 02 and 03](devpost-gallery.md) captioned with their build, `79c1d0d`.

### 7 · 1:30–1:42 · More ways to play

- **Picture and clicks.** Three seconds each: title **Attacks** with one replay playing, `/?even-fight=1`, `/poker/` with one draw, and `/graybox/` Camp.
- **On screen.** Lower third for each: `Title → Attacks`, `/?even-fight=1`, `/poker/`, `/graybox/`.
- **Narration (21 words).** "There's also an attack gallery, Even Fight with fixed decks, Boot Hill Poker, and a lightweight version of the same game."
- **Source.** `src/ui/showdown-3d/scene.js:646-655`, `src/app.js:214-224`, `scripts/check-pages-tree.mjs:105-114` and `:148-161`. The routes are staged by [`stage-pages.mjs`](../../scripts/stage-pages.mjs).

### 8 · 1:42–1:52 · Kiro: the developer's ask

- **Picture and clicks.** Use a terminal at the repository root with a large font and a neutral theme. Run the brief command from [the Kiro beat](#the-kiro-beat-exact-commands). Hold on its first line: "Draft a Showdown update for a developer to review. Return JSON only. Do not call tools or run battles."
- **On screen.** `The brief is built from the shipped card catalog. No model runs in this step.`
- **Narration (16 words).** "Kiro also helps plan updates. A developer asks for a new region and a Wanted outlaw."
- **Source.** [Draft and review an update](../design/showdown-update-proposals.md#draft-and-review-an-update). The model call itself (`kiro-cli chat …`) is not filmed. A live run would spend Kiro credits, so that is an owner decision.

### 9 · 1:52–2:04 · Kiro: the Rail Yard draft

- **Picture and clicks.** Open [`tasks/showdown-updates/rail-yard.json`](../../tasks/showdown-updates/rail-yard.json) in the Kiro IDE, or another editor with its name cropped. Scroll its `changes`: Rail Yard (region), Yard Boss (outlaw), Coupling Chain (card) and Switch Shot (attack).
- **On screen.** `Drafted with Kiro CLI (session sess_7bf86200…) and edited by another AI coding tool.`
- **Narration (21 words).** "Kiro drafted Rail Yard: a region, an outlaw, a card and an attack, each compared with something already in the game."
- **Source.** Kiro CLI 3.8.0 on Claude Opus 5.5 drafted the concepts in session `sess_7bf86200-1825-4930-b62f-5d74177ef3d7`, using 0.719 credits across two calls. Codex checked the draft against the cover, trap and counterattack rules and edited this worked example ([attribution](../design/showdown-update-proposals.md#worked-example)). No transcript of that session is tracked. The draft file has no provenance field.

### 10 · 2:04–2:19 · Review: cards and decks affected

- **Picture and clicks.** Show [the Skill's](../../.kiro/skills/showdown-update-review/SKILL.md) front matter for three seconds. Then run the report command. Hold on "Draft for developer review. Zero bot duels run." Scroll through "Balance hypotheses" to "Current card and deck exposure", and stop on Bone Wall.
- **On screen.** `Kiro's showdown-update-review Skill runs these same steps.`
- **Narration (28 words).** "The review checks each card the draft names against the shipped game and shows which decks use it. No duels have run yet; every effect is a hypothesis."
- **Source.** The report output is byte-identical to the [tracked report](../evidence/showdown-rail-yard-proposal.md) ([verification](#verification-receipt)). Native sessions `sess_b312df81…` and `sess_dca23f69…` loaded the Skill for proposal review, and the unrelated control `sess_a1b601ac…` did not ([December 1 checks](../evidence/kiro-deep-capabilities.md)). Kiro regenerated this report byte for byte (K-117) ([register](../evidence/kiro-high-roi-implementations.md)).

### 11 · 2:19–2:34 · Review: the decision gate

- **Picture and clicks.** Run the queue command. Hold on "State: **awaiting decision**". Then run the approval check with the pending record. Hold on exit 2 and on `"approved": false`, `"deployPermission": false` and `Decision is "pending", not "approved".`
- **On screen.** `Decision record on screen: a pending capture control, not a design decision.`
- **Narration (25 words).** "The queue holds the draft until a person decides. The approval check refuses anything not approved, and even an approval grants no permission to ship."
- **Source.** Kiro CLI authored the queue (`sess_2b723361…`, [December 1 checks](../evidence/kiro-deep-capabilities.md)) and the approval check (K-122, [register](../evidence/kiro-high-roi-implementations.md)). Codex integrated both and tightened their input handling. The rule that a check always returns `deployPermission: false` is in the [Skill](../../.kiro/skills/showdown-update-review/SKILL.md), at line 29.

### 12 · 2:34–2:44 · End card

- **Picture.** The title screen held, with a plain caption.
- **On screen.** `Play: alejandro-publius.github.io/cowboys-vs-wizards · Source: github.com/alejandro-publius/cowboys-vs-wizards · Build 232b524`
- **Narration (9 words).** "Play Showdown in your browser at the link below."
- **Note.** The 1:51 export's five-second end card can be reused only if it shows nothing but the URL. Its content was not reviewed here.

## The Kiro beat: exact commands

Run these from the root of a `232b524` checkout. None of them installs anything, calls a model or runs a duel. Each one ran here with the result shown.

```sh
# Shot 8: exit 0, 77 lines of prompt text
node scripts/review-showdown-update.mjs brief 'Pitch a new map region and a Wanted outlaw. Show trade-offs across troops, spells and traps.'

# Shot 10: exit 0, the same bytes as docs/evidence/showdown-rail-yard-proposal.md
node scripts/review-showdown-update.mjs report tasks/showdown-updates/rail-yard.json

# Shot 11: exit 0, "State: **awaiting decision**"
node scripts/showdown-update-queue.mjs tasks/showdown-updates --format md

# Shot 11: exit 2, "approved": false, "deployPermission": false
node scripts/review-showdown-update.mjs check-approval tasks/showdown-updates/rail-yard.json .artifacts/capture-sheet/pending.decision.json
```

Before the last command, create `.artifacts/capture-sheet/pending.decision.json` and leave it out of Git. The four fingerprint fields are what `node scripts/review-showdown-update.mjs digest tasks/showdown-updates/rail-yard.json` prints at `232b524`.

```json
{
  "proposalId": "rail-yard-signal-cover",
  "proposalSha256": "969efc1f28c9f9e784b24d7ef19f2960a6569ee5b0ceb0d16a56b882d8b77ce9",
  "snapshotSha256": "a8b1fcfcc544a661239cbfec7a8350b8ce333a025a88ba426a2603b3d8c5efd1",
  "approvalDigest": "81fe4e91872dee113129037b640ef1c77a23834ea0097e57c6a39785693692a2",
  "reviewer": "capture-sheet control (not a design decision)",
  "decision": "pending"
}
```

## Which shots need recapture

| Shot | Existing footage | Why it cannot stand for `232b524` | Action |
| --- | --- | --- | --- |
| 1–3 | The 37.083-second illustrated take contains the last turn, reward and Raven Roost. | Filmed on `cf56e93` | Edit and caption the verified take |
| 4 | 1:51 export 0:05–0:14, which is the trailer's `outrider` scene. Also the private November 23 draft (`35d7447`) and the 1:59 cut (`dad6175`). | `6a8f987` and `97ee4b8` (November 30) changed the troop silhouettes, and `5dd316b` changed the title | Recapture |
| 5 | [Gallery still 01](../media/devpost/01-scout-the-graveyard-dragon.png), at `79c1d0d` | A still, from before the silhouette change | Capture new video |
| 6 | Gallery stills [02](../media/devpost/02-capture-after-five-hunts.png) and [03](../media/devpost/03-captured-dragon-in-deck.png), at `79c1d0d` | Stills, from before the silhouette change. Card faces reuse the board miniatures ([3D README](../../src/ui/showdown-3d/README.md)), and `6a8f987` changed those models. | Recapture, or use the stills with the owner's approval |
| 7 | 1:51 export 0:29.5–0:36.5, the trailer's `poker` scene on seed 17 | Poker changed in `a28720c` (November 29), after the trailer was committed in `e56a3b1` (November 27). There is no footage of Attacks, Even Fight or `/graybox/`. | Recapture Poker, capture the rest new |
| 8–11 | None | — | New terminal and editor capture; output is deterministic |
| 12 | 1:51 export 1:46.3–1:51.3 | Content not reviewed here | Reuse only if it shows just the URL |

### What the 1:51 reference covers

Composition per the [submission polish record](../evidence/kiro-submission-polish.md). Kiro session `sess_ea1a649d…` captioned the trailer and made the end card, and Codex assembled the export. It is private and outside Git, and this checkout does not record its location.

| 1:51 time | Source | Content | Use here |
| --- | --- | --- | --- |
| 0:00–0:36.5 | [Source trailer](https://github.com/alejandro-publius/cowboys-vs-wizards/blob/232b524998db7a0789383ae0b45184c55b180b9a/docs/submission/showdown-trailer.md) master 0:00–0:36.5 | `opening`, Ride or Fight, `book`, `forge`, Boot Hill Poker. Frames from [`timeline.mjs`](../../scripts/trailer/timeline.mjs). | Reference for pace and click paths in shots 4 and 7 |
| 0:36.5–1:46.3 | November 26 Saloon cut, source 0:07–1:16.8, on public build `b69ca62` | Billy's two shots, the Headless Horseman turn, the Kiro workflow still, the spec and the 100,000-duel audit ([transcript](https://github.com/alejandro-publius/cowboys-vs-wizards/blob/232b524998db7a0789383ae0b45184c55b180b9a/docs/submission/judge-demo-narration.md#november-26-transcript)) | Not used. It is a different Kiro story, and this cut shows the developer proposal workflow instead. |
| 1:46.3–1:51.3 | Kiro end card | Play URL | Possible reuse for shot 12 |

## Confirmed routes

These are the routes the staged build serves, as defined in source and asserted by the Pages checker. The last recorded browser run of that checker passed 44 checks at `26027df`, which includes the Play picker but predates the silhouette commits. Kiro CLI session `sess_1f7dcec5…` ran it ([receipt](../evidence/showdown-book-wanted-26027df.json), [claim review](../evidence/kiro-judge-claim-review-84cc875.json)). No browser opened these routes at `232b524` in this session. See [Verification](#verification-receipt).

| Route | Opens | Source | Shot |
| --- | --- | --- | --- |
| `/` → **Play** → **Campaign** / **Even Fight** | Battlefield picker, then the duel | `play-flow.js:30-77`; checker `:349`, `:363-366` | 1, 3 |
| `/?seed=N` | The same deal on every Camp start | `src/app.js:36-38` | 1 |
| `/` → **•••** → **Ride or Fight?** (also `?outrider=case-e`) | The gate-verified Outrider turn | `src/app.js:276-305`, `:417` | 4 |
| `/` → **Saloon** → **Wanted** (also `?room=wanted`) | Wanted board and Dragon scouting | `src/app.js:369-378`, `:431` | 5, 6 |
| `/` → **Attacks** | Attack replay gallery | `scene.js:646-655` | 7 |
| `/?even-fight=1` | Fixed-deck Even Fight | `src/app.js:214-224`, `:420` | 7 |
| `/poker/` | Boot Hill Poker | checker `:148-161` | 7 |
| `/graybox/` | The same game on the lightweight board, with direct Camp entry | checker `:105-114`, `:519-527` | 7 |
| `/3d/`, `/showdown/`, `?saloon=review`, `?practice=0` or `60`, `?room=replay` | Copy of `/`, reference page, Billy review, practice deals, Replay Room | [release line](../design/release-line.md), [current build](../PROJECT-STATUS.md#current-build) | Not filmed |

Listen mode is also left out. Its output is browser speech, and physical-device and spoken-voice acceptance are open ([polish record](../evidence/kiro-submission-polish.md)).

## Do not claim

- That Rail Yard, or any proposal, is approved, built or balanced, or that any card or rule changed.
- That the recorded bot lines predict human play, or that this capture is a playtest.
- That the filmed build is the live game, unless the live `build.json` named the same commit when you filmed.
- That Kiro drafted on camera. The draft shown is recorded and was edited by another tool.
- Any credit, usage or playtest figure on screen.

## Left open for the owner

- **Category.** Which submission category this video supports.
- **Narration.** Whose voice to use, whether to use these draft lines, and the final wording. No narration has been recorded for this plan.
- **Publication.** The YouTube upload and the Devpost link. Do not put a placeholder link in the form.
- **Acceptance.** Alex accepts the final cut. The Rail Yard design decision and the final submission candidate are separate open gates ([claim review](../evidence/kiro-judge-claim-review-84cc875.json), `openGates`).
- **Product names on screen.** The organisers decide this. This plan follows the low-risk wording.
- **Optional live Kiro shot.** Filming `kiro-cli chat` would spend credits.

## Verification receipt

This is the evidence note for this sheet. Everything below ran on December 1 in the detached `232b524` checkout with Node v26.0.0 and no installed dependencies. Outputs went to `.artifacts/capture-sheet/`, which is not committed.

| Check | Result |
| --- | --- |
| `review-showdown-update.mjs report` on Rail Yard | Exit 0. `diff` against [the tracked report](../evidence/showdown-rail-yard-proposal.md) was empty. |
| `showdown-update-queue.mjs … --format md` | Exit 0. "State: **awaiting decision**", approval digest `81fe4e91…692a2` |
| `review-showdown-update.mjs digest` | The four fingerprint fields shown above |
| `check-approval` with the pending record | Exit 2. `"approved": false`, `"deployPermission": false`, `Decision is "pending", not "approved".` |
| `review-showdown-update.mjs brief '…'` | Exit 0, 77 lines, first line as quoted in shot 8 |
| Engine: `settle(newSave(), "trail", true)` | Covered Wagon ×2 earned. The deck becomes Sheriff ×6, Billy ×5, Deadeye ×3, Covered Wagon ×2 (16). The offer is Covered Wagon or Deadeye. |
| Engine: Trail list | Six stops. Raven Roost pays Outrider ×2. |
| Replay lessons (`apps/replay-room/src/lessons.json`, imported by `src/app.js:9`) | Table A is seed 3 and Table B is seed 70, with the winners quoted in shot 5 |
| [Source trailer](https://github.com/alejandro-publius/cowboys-vs-wizards/blob/232b524998db7a0789383ae0b45184c55b180b9a/docs/media/showdown-trailer.mp4) | The MP4 header reads 55.000 s. `timeline.mjs` totals 3,300 frames at 60 fps, with `outrider` at 0:05–0:14 and `poker` at 0:29.5–0:36.5. |
| 1:51 composition | 36.5 + 69.8 + 5 = 111.3 s, per the [polish record](../evidence/kiro-submission-polish.md) |
| Shot timings and narration rate | Shots are contiguous from 0:00 to 2:44, every shot is at or under 2.2 words per second, and the total is 275 words |
| `node scripts/check-links.mjs` | Recorded in the commit message for this sheet |

**Limits of Claude Code's original shot-planning session at `232b524`.** The later Boot Hill take and its video inspection are recorded above.

- **Staging and browser checks were blocked.** That covers `npm ci`, `stage-pages.mjs --commit …` and `check-pages-tree.mjs --browser`. No dependencies are installed in this worktree. The `node_modules` entry here is a symlink into another worker's worktree, outside this session's allowed directory, and installing is out of scope. Route claims therefore rest on the source lines cited and the `26027df` receipt.
- **`ffprobe` was not run** because it needed an approval this session could not give. The trailer's MP4 header was read with Node instead.
- **No footage was viewed or recorded.** The 1:51 export and the November 26 cut are private files. Their timings come from the polish record and the narration transcript.
- **Narration was not timed aloud.**
