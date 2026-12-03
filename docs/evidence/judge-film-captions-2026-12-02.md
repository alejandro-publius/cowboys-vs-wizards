# Judge film captions and cold-load checks

On December 2, 2026, the README and judge guide on [`7d3df2b`](https://github.com/alejandro-publius/cowboys-vs-wizards/commit/7d3df2bab010b19debe3f9fa1952de5ba5b3ed8b) opened the MP4 directly. Headless Google Chrome 158.0.8127.91 decoded the 98.32-second film and exposed **zero text tracks**. Its native menu offered Download, Playback speed and Picture-in-picture. In the same browser the separate 21.20-second One Point player offered English, loaded eight cues and showed “Would you take one point off Billy?” at one second.

The public film answered the byte request `0-31` with HTTP 206 and `Content-Range: bytes 0-31/20121884`. Its SHA-256 matched the checked-in master, `df2e29841f5f507d4af1ea6a6fff0631cad4e0cef20cab8889534fb7f418cc2f`. `ffprobe` found H.264 video at 1280 × 720, AAC audio and an English `mov_text` subtitle stream in the MP4.

## Caption selection

Codex served `dist/web/trailer/` locally under the repository’s Pages prefix and tested it in headless Google Chrome 158.0.8127.91. The player loaded the original MP4 and a WebVTT track generated from the [English SRT](../submission/night-shift-demo.en.srt). Its public address after deployment is [the judge film player](https://alejandro-publius.github.io/cowboys-vs-wizards/trailer/).

Starting from a freshly loaded player, six **Tab** presses focused Chrome’s **Show more media controls** button. **Space**, **Arrow Down**, **Space** opened the captions menu. Three **Arrow Down** presses focused **English** and **Space** selected it. The accessibility tree identified the focused controls after each key. The selected track reported `mode="showing"` and 23 cues. A separate check compared every browser cue’s ID, start, end and text with the source SRT. Seeking activated these cues.

| Film time | Active English cue |
| --- | --- |
| 0:01.0 | I built Frontier Kit for solo card-game designers like me. |
| 0:50.2 | Billy’s two-point shot breaks Bone Wall. |
| 1:36.4 | It wins all 200 held-out games. The kit rejects that rule. |

## Judge guide navigation

Claude Code audited the guide’s Saloon directions. Codex followed the published links in fresh Chrome profiles on the same build. **Wanted → The Graveyard Dragon → Scout with the Ranger** opened the scouting replay with a **Back to Wanted** control. From the Saloon home, **Billy’s duel** opened the table with **Fire for 2** and **Fire for 1**.

## Load and input observations

Each unthrottled trial used a fresh headless Chrome process and profile, disabled browser cache, blocked service workers and used a 1280 × 800 desktop viewport on an Apple M1 Mac running macOS 15.1.1. DNS, TLS, CDN and OS caches could carry over between trials. Film timings run from navigation to the first decoded frame (`readyState >= 2`).

| Film and route | Trials (ms) | Median |
| --- | --- | ---: |
| Public Pages, raw 98.32-second judge film | 1,132 · 655 · 751 | 751 ms |
| Public Pages, separate 21.20-second One Point spot | 844 · 416 · 426 | 426 ms |
| Local staged site, raw judge film | 318 · 283 · 312 | 312 ms |
| Same local site, judge film in the captioned player | 55 · 43 · 50 | 50 ms |

The local routes shared a byte-range server and identical film bytes. The raw route opened the MP4 as a document. The player loaded it from HTML with `preload="metadata"`. These timings describe the routes and their different loading behavior. The captioned player was timed only on the local staged site.

On the public game home, the HTML contained 3,614,884 compressed bytes (5,721,752 decoded). Fresh profiles let Codex check the first visit to **Play** and **Modes** separately. The first column times navigation to a visible, enabled title button that received a center-point hit test. A trusted mouse click then opened the destination.

| Public title button | Button ready (ms) | Click to usable destination (ms) | Destination |
| --- | --- | --- | --- |
| Play | 827 · 624 · 886 | 241 · 234 · 244 | The Outrider could be selected on Bone Fence for Ride or Fight. |
| Modes | 634 · 1,230 · 806 | 76 · 85 · 93 | Campaign had focus and both Campaign and Even Fight could receive a click. |

Chrome recorded no new HTTP resource timing entries after either click through 300 ms after the destination became usable. These timings apply to this desktop and network.

To repeat the caption check, stage the release, serve `dist/web` and open `/trailer/` under the site prefix. Select English from Chrome’s media controls and seek to the three positions above. The browser check in [check-pages-tree.mjs](../../scripts/check-pages-tree.mjs) also selects the track and checks the opening cue.
