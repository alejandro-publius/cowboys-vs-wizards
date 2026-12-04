---
name: qa-audio-cues
description: Verify Cowboys vs. Wizards Showdown sound without listening to it, covering combat cues on their animation beats, opt-in battlefield music and its credits, and Listen mode speech recorded at the Web Speech boundary on desktop and phone. Use when src/ui/showdown-3d/combat-audio.js, battlefield-music.js, src/ui/showdown-listen.js, assets/audio/ or the music staging change, or someone asks whether audio is opt-in, credited, in sync or leaks hidden cards. Not for mixing, composing or judging how it sounds.
license: MIT
compatibility: Node suites run without a browser. The Listen replay needs installed Google Chrome and a playwright entry file passed with --playwright. The music check needs a staged Pages tree. ffprobe is optional for file metadata. Nothing is played aloud.
metadata:
  game: cowboys-vs-wizards
  version: "1"
  area: audio
---

# Audio and speech checks

1. Node: `node --test tests/match/showdown-combat-audio.test.js tests/match/showdown-listen.test.js`
   - Combat audio unlocks only on opt-in and plays one cue at each matching beat. A new stage replaces the current cue, mute cancels across stages, and late decoding cannot revive cleared playback.
   - Listen is silent before the player's gesture. Draws, burns, set traps, summons, tribute, gear, locations, wards and cover are never spoken, and no spoken line names a hand, deck or face-down card.
2. Listen replay, desktop and phone, with negative controls (speech is recorded, never voiced):

   ```sh
   npm run build -- --diorama --contest
   node scripts/check-showdown-listen-replay.mjs dist/cowboys-vs-wizards-showdown-3d.html --playwright <path>/node_modules/playwright/index.mjs --out .artifacts/showdown-listen-replay
   ```

   The repo has no Playwright package, so the module path is required (`--playwright` or `PLAYWRIGHT_MODULE`). End turn must speak exactly the `listenLines()` the engine gives for the same seed and action.
3. Music staging: `node scripts/stage-pages.mjs`, then `node scripts/check-pages-tree.mjs`. Every recording in `assets/audio/battlefields/tracks.json`, `CREDITS.txt` and `tracks.json` must be served byte-identical under `music/` and stay outside the HTML. With `--browser`, a fresh board loads no soundtrack. Music starts on request, a new deal changes the arrangement, and mute works on its own.
4. File facts (optional): `ffprobe -v error -show_entries stream=codec_name,sample_rate,channels:format=duration -of compact assets/audio/last-call.mp3`. The two combat cues are 48 kHz stereo MP3s, cut to 2.19 s and 2.49 s by the commands in `assets/audio/README.md`. The battlefield tracks are 44.1 kHz MP3s.

## Report

Test counts, the Listen replay's utterance log summary and each control's outcome, the music check lines and any credit entry missing from `tracks.json`. Quote licences from `tracks.json` and `CREDITS.txt`; do not infer them.

## Limits

These checks prove when sound is requested and what text is spoken, not loudness, mix, sync by ear or voice quality. A person listens for those. Leave system audio and VoiceOver settings alone. Play-by-ear's speech checks are in `qa-play-by-ear`.

Sources: [assets/audio/README.md](../../../assets/audio/README.md) · [assets/audio/battlefields/CREDITS.txt](../../../assets/audio/battlefields/CREDITS.txt) · [scripts/check-showdown-listen-replay.mjs](../../../scripts/check-showdown-listen-replay.mjs) · [scripts/check-pages-tree.mjs](../../../scripts/check-pages-tree.mjs)
