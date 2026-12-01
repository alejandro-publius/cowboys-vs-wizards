# Kiro submission polish

Four native Kiro CLI 3.8.0 sessions used Claude Opus 5.5 from separate checkouts at `6a8f987`. Codex reviewed and integrated the code and checked the combined build in Chrome.

| Work | Native session | Verified result |
| --- | --- | --- |
| Listen mode | `sess_c7e2feed-bf67-4934-9c03-fd9f889f6ff4` | Kiro wired the opt-in duel button to the public combat log and turn announcements. The integrated code passed 24 Listen, session, and mode tests. Chrome at 1440×900 and 375×667 exercised keyboard opt-in, public turn narration, stop, and the missing-Web-Speech fallback with a speech recorder. |
| Frontier Kit example | `sess_a9a46bbc-c33b-4deb-928d-34f98cbd74fd` | Kiro built Lantern Race and a simulator adapter. The independent run reproduced four expected balance-gate verdicts and all 28 focused kit tests passed. Each control file holds 300 paired rows on two fixed seed ranges. [Run the example](../../packages/frontier-kit/README.md#try-it-first-lantern-race) |
| Phone-sized attack gallery | `sess_b9843bc9-3e6f-41c0-a6be-45afca58dbb7` | Kiro exercised the book, replay, gallery, and Play controls with touch emulation. It found that the attack Effect row began below the landscape panel’s scroll boundary. Codex put Target and Effect ahead of the description on short screens. The red/green Chrome check reproduced the cutoff at 667×375 and verified the fix. Touch replay and return passed at both 667×375 and 375×667. |
| Submission review video | `sess_ea1a649d-bfc0-4062-91c7-342e3b49f509` | Kiro captioned the 55-second project trailer and added a five-second end card. Codex combined the opening gameplay and Poker footage with the existing Saloon review cut. The private export runs 1:51 and decodes as 1920×1080 H.264. It uses previously captured, captioned footage and is silent. |

## Reproduce the focused checks

```sh
node --test tests/match/showdown-listen.test.js tests/match/showdown-session.test.js tests/match/showdown-modes.test.js
node packages/frontier-kit/examples/lantern-race/demo.mjs
npm run build -- --diorama --contest
```

In the built game, start a duel and choose **Listen** in the header. The existing keyboard controls and screen reader live regions remain available. The browser checks verified calls to Web Speech. In two-player mode, speech stopped when the curtain came up and resumed with the next public turn after Ready. Physical iPhone, Safari, and spoken-voice acceptance remain open.

For the 1:51 review export, the first 36.5 seconds are Kiro’s captioned gameplay and Poker footage. The next 69.8 seconds are the existing Saloon cut from source time 0:07 through 1:16.8. The final five seconds show the play URL. The opening and Saloon chapters are older captures. Public upload is an owner decision.
