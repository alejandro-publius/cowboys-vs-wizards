# Play a shared challenge from the Camp leaderboard · December 2, 2026

Claude Code (Claude Opus 5.5) added one **Play this challenge** button to the shared challenge on the Camp leaderboard, working from `cdeb370`. The illustrated Camp and the graybox both mount the same board (`src/ui/showdown-leaderboard.js`), so both get the same button.

The button appears only when three things hold. The page's build label equals the link's released build. The duel the normal Camp start would deal now has the link's duel ID and encounter name. No card is waiting on offer. The name check is needed because every Trail stop is logged as `trail` and each bounty's five hunts share one ID. When the button cannot appear, a one-line reason sits beside the saved comparison. Examples: "This challenge is for build 000000000000. This game is build abcdef012345." and "Boot Hill is already won. This save is at Raven Roost." [Eligibility](../../src/match/showdown-leaderboard-challenge.js)

A click inside `writeCamp` first reloads the stored career. If another tab changed it, the Camp shows its usual notice and skips the click. The click then rechecks the same conditions and calls the Camp's `onDuel`. That is the same start a Trail tile uses, with the saved deck, the grit bonus, the reward flow and the playtest log. The deal seed comes from the link's `?seed=`, which the page already reads. Opening a link stores nothing. The shared score is never added to the local log.

## Checks run

```sh
node --test tests/game/showdown-leaderboard.test.js tests/game/showdown-engine-purity.test.js tests/match/showdown-leaderboard-challenge.test.js tests/match/showdown-playtest.test.js
# ℹ tests 30 · ℹ pass 30 · ℹ fail 0
node --test tests/match/showdown-modes.test.js
# ℹ tests 15 · ℹ pass 15 · ℹ fail 0
```

The new tests cover these cases.

- a fresh Boot Hill career on the matching build
- a different named stop under `trail`
- an archived build, a `+local` build and an unlabeled build
- locked rivals, bounties and Open range
- hunts that share one ID
- an unclaimed card
- a board drawn before another tab moved the career on

`src/app.js` was also bundled in memory with esbuild, once with the graybox flags and once with the illustrated flags. Both bundles had no errors and contain the button.

## Staged browser verification

Codex opened real challenge links in both the illustrated and graybox Camps. The production game dealt the exact opening hand predicted by the engine for Boot Hill seed 11. Archived builds, locked stops and unclaimed rewards showed their reasons. A keyboard activation after another tab advanced the campaign preserved the new save. Replacing the score fragment in the same tab refreshed the comparison and removed an invalid challenge. Opening the link and dealing the hand left the local campaign and score log intact.

The combined Node checks passed 45/45. The 390 × 844 screenshot uses a constructed nine-turn score on preview build `26031babb5ac`. [Phone screenshot](../media/showdown-play-shared-challenge.jpg) · [Browser check](../../scripts/check-showdown-leaderboard.mjs)
