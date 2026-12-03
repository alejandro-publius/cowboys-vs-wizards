# Camp leaderboard

The leaderboard reads the existing log of up to 300 finished duels. A nine-turn win keeps its rank when playback speed or an attack animation changes. Each encounter and build gets a separate table. When rules change, earlier results remain available with their original build. [Ranking model](../../src/game/showdown/leaderboard.js)

A challenge link carries an encounter, a released build label, a deal seed and a reported turn count. The recipient sees their own best win for that combination. Both players use their own decks and campaign bonuses. The link never adds the sender’s score to the recipient’s log. [Challenge format and comparison](../../src/match/showdown-leaderboard-challenge.js)

![Example Boot Hill standings. Two nine-turn wins share first place and a twelve-turn win ranks third.](showdown-camp-leaderboard/boot-hill-challenge.jpg)

This screenshot uses sample scores in the illustrated game at `6beee88b0d84`. The friend’s reported ten-turn result and the local nine-turn win are both on seed 42.

## Reproduce the checks

```sh
node --test tests/game/showdown-leaderboard.test.js tests/game/showdown-engine-purity.test.js tests/match/showdown-leaderboard-challenge.test.js tests/match/showdown-playtest.test.js
node scripts/stage-pages.mjs
node scripts/check-pages-tree.mjs --leaderboard-only
```

The browser check enters from Camp and from a direct link in both the illustrated and graybox games. It checks tied scores, two Trail stops that share an internal ID, older logs, keyboard focus and a challenge opened with a different player's fixture. It compares both stored saves and playtest logs before and after opening the board. [Browser check](../../scripts/check-showdown-leaderboard.mjs)

## Contributions

Claude Code Opus 5.5 wrote the ranking model and its initial tests. A separate Opus 5.5 CLI session using Ultracode wrote the browser regression. Codex integrated the two Camp interfaces, challenge links and compatibility with older saves, then ran the checks on the staged game. [Ranking tests](../../tests/game/showdown-leaderboard.test.js) · [Challenge tests](../../tests/match/showdown-leaderboard-challenge.test.js)
