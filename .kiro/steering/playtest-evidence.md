---
inclusion: fileMatch
fileMatchPattern:
  - "prototypes/showdown/PLAYTEST.md"
  - "prototypes/showdown/playtest.js"
  - "src/game/showdown/playtest.js"
  - "src/match/showdown-playtest.js"
  - "tests/match/showdown-playtest.test.js"
---

# Playtest evidence

Use when planning a human playtest, recording its results or changing the Camp playtest log. Claims about clarity and fun need these sessions (`build-evidence.md`). A bot, a scripted browser run or an agent session is not one.

- Follow `prototypes/showdown/PLAYTEST.md` as written: a fresh browser profile or private session for each player, one player at a time, permission before recording, and only the scripted opening line. Record the date, device, browser and the commit from the live `build.json`.
- Record only what was observed: P1, P2 and P3 labels, the player's own words and minute marks, and blank cells for anything unobserved. An agent may prepare the sheet but never writes a participant row, quote or answer.
- Keep each player's copied Camp report (Camp ledger → Playtest report → Copy report) with that player's answers. Its lines give the duel, result, turns, seconds, whether "All the rules" was opened and the build label.
- Judge a study by its own pass line: the three-player line in `PLAYTEST.md`, or KNA-13 for the Dragon onboarding study (five first-time players on one build, individual timings kept). Fewer sessions are a partial observation, not a pass.
- The log stores no name, device, clock time or other personal detail, and nothing leaves the browser. A change to `src/match/showdown-playtest.js` or `src/game/showdown/playtest.js` keeps that, decides no reward, leaves the progress save alone and never stamps a build label on a line the page did not log.

Checks: `node --test tests/match/showdown-playtest.test.js`. Practice deals must leave the playtest report unchanged; `scripts/browser-showdown-practice.mjs` checks this in the practice replay workflow.

Sources: [playtest protocol](../../prototypes/showdown/PLAYTEST.md) · [playtest issue 20](https://github.com/alejandro-publius/cowboys-vs-wizards/issues/20) · [log module](../../src/match/showdown-playtest.js) · [practice replay workflow](../workflows/showdown-practice-replay.workflow.json) · [KNA-13](../specs/native-kiro-adoption/requirements.md)
