# Showdown Replay Inspector

Open the Replay Inspector at `/replay/` to watch Billy attack Bone Wall under two historical rulesets. Each column shows the Cowboy seat after the selected action, the public events from that action, and the outcome of its own recording. Expand **Inspect seat view and event fields** to see the values behind the board.

The build takes both engines from `prepareEngines(scratch)`. This verifies the original Git inputs and the two Billy card hashes, then compiles the one-point candidate in an isolated directory. Each engine uses its own historical `contract.js` for `viewFor`. The browser calls the shared synchronous `compareReplayPair` with those engines and the committed input pair. The published experiment record supplies provenance. [Billy experiment record](../../docs/evidence/billy-replay.md)

## Build and verify

Use the repository’s Node.js 22.18+ environment with its installed esbuild, Git history containing the pinned inputs, and tar. Run from the repository root.

```sh
node apps/replay-inspector/build.mjs
node scripts/showdown-replay.mjs --billy
node scripts/check-pages-tree.mjs --dir dist --replay-only --out-dir .artifacts/replay-inspector
```

The build writes **dist/replay/index.html**. Open that file directly for offline use. The focused check serves it under the Pages project path and uses the existing headless Chrome CDP harness. Set `CHROME` to the Chrome executable on Linux. It compares both complete browser traces with the CLI, checks the two endings against the recorded experiment, operates the timeline by keyboard, inspects the two boards at the first difference, and exercises local file import.

These commands stage and check the assembled Pages tree.

```sh
node scripts/stage-pages.mjs --commit "$(git rev-parse HEAD)"
node scripts/check-pages-tree.mjs --commit "$(git rev-parse HEAD)"
```

Staging copies the standalone file to **dist/web/replay/index.html**. The full `--browser` tree check also runs the inspector parity check. To run just that browser check on the staged copy, use `node scripts/check-pages-tree.mjs --replay-only`.

## Moves and local files

The **Balance Lab** at `/replay/?lab=showdown` runs 16 consecutive seeds with each faction opening, under both versions. Showdown uses the two pinned Billy rulesets and the level-2 audit bots. Poker runs its five-card engine with keep-all and standard Cowboy discards. The Wizard uses standard discards throughout. Both call Frontier Kit's `measurePairedCohort`. This exploratory sample runs on demand and has no release verdict.

The results include every paired outcome. A Showdown link regenerates that deal's actions and opens the first divergence in the Inspector. A Poker link deals the measured seed with the matching opener. A URL with `?lab=poker&seed=501` reproduces the whole sample. The single offline HTML contains the worker and both simulators. Opening the separate Poker game from a downloaded copy leads to the published Poker table.

Codex checked the compiled worker against the archived audit and the Poker CLI. On Showdown seeds 901010000–901010015, all 32 pairs matched both recorded winners and ending turns. Cowboy wins moved from 21/32 to 16/32 and five matchups changed winner. On Poker seeds 501–516, Cowboy wins moved from 8/32 to 16/32 and eight matchups changed winner. Recording Showdown seed 726421019 again also reproduced both complete action lists in the Billy fixture.

- A fresh recording opens at its first divergence, or at the opening when both traces agree. **Previous**, **Next**, the native range control and **Jump to first divergence** move both columns together.
- `#move=0` denotes the opening. `#move=N` for positive N shows the board after action index N − 1. An opening divergence (an opening/initial kind or index −1) maps to move 0. The shorter side holds its last recorded board and has no events on later moves.
- **Import replay pair** reads a local JSON file. Each arm must use schema version 1 and the identity of its corresponding bundled engine. The same shared comparison validates and plays the actions. Input data has no module-resolution role. An unsuccessful import leaves the current recording available.
- Links for local files include `&source=local`. Reopening one prompts for the file and then restores the linked move. File contents stay in memory. **Load Billy sample** returns to the bundled recording.

## Shared interface

The integration inputs are [portable-replay.js](../../src/game/showdown/portable-replay.js), [billy-attack.json](../../proof/replays/billy-attack.json) and [the Node CLI](../../scripts/showdown-replay.mjs). The first two are static bundle imports. The CLI supplies the independent browser-test expectation.

`window.showdownReplayComparison` returns a fresh copy of the loaded comparison. It returns `null` while awaiting a local file. Each arm exposes `initialView`, `steps` and `result`. Each step exposes `turn`, `actionType`, `events` and `view`. The top-level `firstDivergence` is either `null` or the shared comparator’s `{index, kind}`. The getter exposes the same Cowboy seat used by the visible board.
