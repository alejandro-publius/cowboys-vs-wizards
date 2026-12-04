---
name: design-playtest-plan
description: Plan and record a first-time human playtest of a Cowboys vs. Wizards Showdown design question (is a rule understood, is a choice felt, is a reward noticed) with the repository's protocols, prototypes/showdown/PLAYTEST.md and experiments/dragon-discovery/PROTOCOL.md, pick the fixed deal or position to show, and keep bot evidence and human evidence apart. Use when a designer asks whether players will understand a card, rule or arc choice, wants interview questions or a pass line, or needs to record what testers said. Not for browser, device or accessibility checks, which have their own owners.
license: MIT
compatibility: Needs people. The agent prepares the plan and records results a person observed; it never reports a human outcome it did not receive. Requirement KNA-13 in .kiro/specs/native-kiro-adoption/requirements.md covers the Dragon study.
metadata:
  game: cowboys-vs-wizards
  area: playtest
  version: "1"
---

# Human playtest for a design question

Bots measure outcomes; only people show whether a rule is clear or a choice is fun (build-evidence
steering). Agents report human lines as pending until a person supplies them (goal steering).

## Pick the protocol

| Question | Protocol |
| --- | --- |
| Is the first fifteen minutes learnable? | `prototypes/showdown/PLAYTEST.md`: three to five first-time players, fifteen minutes each, one at a time, fresh browser profile |
| Can a newcomer discover a mode or reward? | `experiments/dragon-discovery/PROTOCOL.md` (G10): five players, timed, scored interview; build with `node experiments/dragon-discovery/build.mjs` |
| Does a card or rule read correctly? | Teach-back from `docs/submission/resource-leverage-checklist.md`: show one fixed exchange, ask what happened, write their words before explaining |
| Does an arc's signature choice matter to people? | The per-arc questions in `docs/design/arc-cardplay.md` ("did you ever choose a different piece of Gear because of the board?") |

## Fix what they see

Use a deal that reproduces: Boot Hill practice `?practice=0` or `?practice=60` (showdown-practice
skill), an experiment turn such as `?turn=dragon-c5`, an Outrider case such as `?outrider=case-e`, or
Even Fight `?even-fight=1`. Record the build commit from the live `build.json` manifest, the date,
device and browser. Choose the position before the session and keep it for every player.

## Run it (from PLAYTEST.md)

- Say only: play, think aloud, I cannot answer questions. When asked, reply "what would you try?"
  Write every question down: each is something the screen failed to say.
- Tick moments with the minute: first unassisted attack, a deliberate tribute, reading a keyword,
  using Take cover, opening "All the rules", the first loss and what they do next.
- Afterwards ask how you win, what Guard does, what a tribute costs, the best moment, what confused
  them, and whether they would play fifteen more minutes and why.
- Pass line for the first session: all three win Trail duels 1 to 3 inside fifteen minutes unaided,
  no one stuck over a minute, at least two explain winning and tributes, at least two would play again.
- Keep the Camp report with the answers: **Camp ledger → Playtest report → Copy report**
  (`src/game/showdown/playtest.js` writes one line per finished duel).

## Record

Use anonymous labels P1, P2, P3 and the results table in `PLAYTEST.md`; quote the player's own words
and leave unobserved cells blank. Do not invent observations or summarize a session that did not
happen. A step that failed is fixed alone and retried with one more player; a rule nobody used or
understood is a candidate to cut, not to explain harder. Bring the result and the alternative to Alex.
