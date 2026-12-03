# Judge film captions and cold-load checks

On December 2, 2026, the README and judge guide on [`7d3df2b`](https://github.com/alejandro-publius/cowboys-vs-wizards/commit/7d3df2bab010b19debe3f9fa1952de5ba5b3ed8b) opened the MP4 directly. Google Chrome 158.0.8127.91 decoded the 98.32-second film and exposed **zero text tracks**. Its native menu offered Download, Playback speed and Picture-in-picture. In the same browser the existing One Point player offered English, loaded eight cues and showed “Would you take one point off Billy?” at one second.

The public film answered the byte request `0-31` with HTTP 206 and `Content-Range: bytes 0-31/20121884`. Its SHA-256 matched the checked-in master, `df2e29841f5f507d4af1ea6a6fff0631cad4e0cef20cab8889534fb7f418cc2f`. `ffprobe` found H.264 video at 1280 × 720, AAC audio and an English `mov_text` subtitle stream in the MP4.

## Caption selection

The staged [judge player](https://alejandro-publius.github.io/cowboys-vs-wizards/trailer/) loaded the same MP4 and a WebVTT track generated from the [English SRT](../submission/night-shift-demo.en.srt). Codex opened the native media menu through Chrome’s accessibility tree, selected **Show closed captions menu → English** with the keyboard and observed `mode="showing"`. All 23 browser cue IDs, start times, end times and texts matched the SRT. Seeking activated the following cues.

| Film time | Active English cue |
| --- | --- |
| 0:01.0 | I built Frontier Kit for solo card-game designers like me. |
| 0:50.2 | Billy’s two-point shot breaks Bone Wall. |
| 1:36.4 | It wins all 200 held-out games. The kit rejects that rule. |

## Cold-load observations

Codex launched a fresh headless Google Chrome process for each navigation, disabled the browser cache, blocked service workers and used a 1280 × 800 desktop viewport. The Mac ran macOS 15.1.1 on Apple M1. Timing started immediately before navigation and ended at a decoded frame (`readyState >= 2`) or at the visible title Play button. Each row lists three unthrottled trials in milliseconds.

| Origin and entry | Condition | Trials | Median |
| --- | --- | --- | ---: |
| Public Pages game home | Title Play button visible | 1,329 · 996 · 1,010 | 1,010 ms |
| Public Pages raw film | First decoded frame | 1,132 · 655 · 751 | 751 ms |
| Public Pages One Point player | First decoded frame | 844 · 416 · 426 | 426 ms |
| Local staged site, raw film | First decoded frame | 318 · 283 · 312 | 312 ms |
| Same local site, captioned player | First decoded frame | 55 · 43 · 50 | 50 ms |

The two local routes shared the same loopback server with byte-range support, the same film bytes and the same browser configuration. The public game home served 3,614,884 compressed HTML bytes (5,721,752 decoded). These timings describe this desktop and these requests. A phone or a differently loaded network can give a different result.

To repeat the caption check, stage the release, serve `dist/web` and open `/trailer/`. In Chrome’s video controls, choose English from the captions menu and seek to the three positions above. The Pages check also loads the opening caption in Chrome.
