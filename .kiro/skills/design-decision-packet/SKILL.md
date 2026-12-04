---
name: design-decision-packet
description: Turn finished Cowboys vs. Wizards Showdown studies into one decision packet for Alex or Fable that leads with the decision, names the player choice it improves, compares the smallest playable alternative with the current game on the same matchup, and cites reproducible commands, seeds and the open human question. Use when a designer has replay, balance or playtest results and asks to write them up, recommend keep, tune, replace or cut, or prepare a ruling request. Not for reviewing a draft update JSON (use showdown-update-review).
license: MIT
compatibility: Writes Markdown only, in the folder the task owns (usually docs/design/ or docs/evidence/). The coordinator owns docs/kiro-build-log.md and integration.
metadata:
  game: cowboys-vs-wizards
  area: decision-design
  version: "1"
---

# Design decision packet

AGENTS.md ("Game design R&D"): treat every card, stat, deck and mechanic as a hypothesis; consider
tuning, replacing or cutting as readily as adding; explain which player decision improves, what
evidence prompted the idea and what it costs in rules or learning time; compare the smallest
playable alternative with the current game on the same matchup. Gameplay decisions belong to Alex;
Fable's are recorded on issue 143 and in `docs/design/`.

## Before writing, answer the four questions

From `docs/submission/resource-leverage-checklist.md` ("How to choose the next Kiro task"):
altitude (whose decision gets easier, and what they do next), depth (the smallest deal, trace or
commit pair that could disprove the claim, and its independent check), range (one borrowed method,
such as a paired comparison or a teach-back), speed (reuse the recorded deal and automate the rest).

## Packet layout

1. **Decision asked.** One sentence: keep, tune, replace or cut, and who decides.
2. **Player decision.** Which choice in a duel or the Camp becomes clearer or more meaningful.
3. **Alternatives.** The current game and the smallest playable alternative, each with a link or a
   command that opens it (`?practice=`, `?turn=`, `?outrider=`, `?even-fight=1`, a scratch build).
4. **Evidence.** Per study: the command, seeds, both seats, bot level, commit, counts with
   denominators, tune and holdout separately, and one deal worth replaying with its first changed
   event (design-replay-divergence or design-decision-branch).
5. **Cost.** New rules text, keywords, learning time, art or model needs (planned with the user first).
6. **Open questions.** What only a person can answer (design-playtest-plan) and checks not yet run,
   marked pending.

Models in this repository: `docs/evidence/showdown-card-choice-review.md` (leads with the verdict, a
denominator table and the Kiro recommendation), `docs/evidence/showdown-hellfire-decision-packet.md`
(a ruling request with reproduction commands), `docs/design/even-fight-preview.md` (promotion gates).

## Rules for the text

- DSC-5 (`.kiro/specs/dec2-sprint-closeout/requirements.md`): name the player-facing reason, the
  replay or regression checks and the design decision needed for release.
- Label planned, observed and verified precisely; a bot result is an estimate for that bot, deck,
  map and seed range. Never invent test, visual, human or Kiro-usage evidence; attribute work to the
  app and agent that did it.
- Date in America/Los_Angeles. Link files relatively and run `node scripts/check-links.mjs` (it checks
  tracked Markdown, so `git add` a new page first or check its links by hand).
- Do not edit `src/game/`, cards or decks to "pre-apply" the recommendation.
