# A challenge unlocks while its leaderboard is open

On December 2, 2026, Codex opened a Raven Roost share link in Chrome 158.0.8127.91 against the published graybox build `7d3df2bab010`. A fresh career correctly showed Raven Roost as locked. A second tab then saved the state produced by the game’s Boot Hill win and reward functions. The original tab received the career and win-log storage events and still showed the locked message. Reloading the same URL enabled **Play this challenge**.

On the patched local graybox, the same two-tab sequence exposed the button immediately. Activating it by keyboard started Raven Roost on turn one. The focused browser check also exercised the illustrated Camp and graybox. A newer, unseen career update still stopped an action based on an older board. The storage and duel data in these checks are deterministic fixtures.

To reproduce the unit coverage, run `node --test tests/match/showdown-leaderboard-challenge.test.js tests/match/showdown-campaign.test.js`. All 16 tests passed. From a clean checkout, stage Pages with the current commit and run `node scripts/check-pages-tree.mjs --dir dist/web --leaderboard-only` for both Camp screens.

Kiro CLI’s Opus 5.5 review of the challenge helpers, session `sess_10483d4b-fb38-4ae9-a047-5e4116177f7f` at maximum effort, found the single-tab open, finish and reopen flow consistent. Codex ran Kiro’s five suggested checks, including a personal best after 100 faster scores on other deals. All five passed. Codex separately found the open-tab display defect in the deployed UI, implemented the fix and verified it with two Chrome tabs.
