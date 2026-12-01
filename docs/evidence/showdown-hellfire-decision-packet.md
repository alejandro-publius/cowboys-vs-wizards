# Empty-board Hellfire: decision packet (CARD-WIZARD-HELLFIRE-04)

## December 1 ruling and verification

Alex chose the current game behavior. Hellfire requires at least one enemy troop it can hit. It hits covered and Ghostly troops in standard Showdown. In Even Fight it hits only troops outside cover.

Kiro CLI on Opus 5.5 drafted the rulebook and requirement test in session `sess_9125d043-7548-408a-bb30-5c95dd492b3c`. Antigravity CLI on Neon XHigh received the approved rule and the referee files and authored the referee change independently of the engine in session `d0e6bc24-553e-48fd-ae18-124a5ea1f13b`. Codex integrated both changes. The seed-109 regression failed against the old referee and passed after the update. Both implementations reject the cast, and the referee preserves state on rejection. The product test also verifies that the Wizard can still play Boneyard.

| Check | Result |
| --- | --- |
| Card requirements, catalog properties and referee regressions | 85 of 85 Node tests passed. The trace links `CARD-WIZARD-HELLFIRE-04` with zero unresolved references. |
| Independent Python referee | 29 passed. The pre-existing integration case was skipped. |
| Re-frozen comparison | The same 2,500 seeded duels and 154,202 recorded actions matched after every action. Zero state mismatches, unsupported rules, or oracle contract violations. |
| Complete judge proof | Historical defect evidence and the 250-duel illustrated browser receipt remain outstanding. |

Players can also type a Hellfire question in the Rules Desk. Kiro CLI proposed the card-name lookup in session `sess_d3d5c31f-919e-4463-ad85-44875e08f1f7`. Codex CLI found the three citations displaced by the added rule and verified their regenerated line numbers. The integrated desk now cites the eligibility rule, including the Even Fight exception. All 21 indexed clauses match their sources and all 15 Rules Desk tests passed. [Rules Desk regression](../../tests/match/rules-desk.test.js)

The original freeze remains available at `cf56e93`, with its original first-run receipt. [Updated comparison receipt](../../proof/referee/receipts/first-run-5d113c514709c608f410d2d4a6541f56eeabcc44b72672f03088e7e3fcd9d103.json) · [Requirement map](../requirement-test-map.md) · [Rulebook](../../prototypes/showdown/RULEBOOK.md#10-rulings)

## Original decision packet

Prepared 2026-12-01 (America/Los_Angeles) by a native Kiro CLI worker in a detached checkout at `1065501`. This is a decision aid. It changes no rule, card, test or referee file, and it does not close the row. The open question goes to Fable (issue 143) or Alex.

## The question

May the Wizards cast Hellfire when it would hit no Cowboy troop?

- The engine says no. `legalActions` in `src/game/showdown/rules.js` (lines 121 to 126) offers an untargeted spell only when `enemy.board.some((troop) => exposedToSpell(state, troop))`.
- The frozen independent referee says yes. `proof/referee/SCHEMA.md` ruling R10: "Hellfire with no enemy troops is accepted and does nothing." `proof/referee/referee.py` `_spell` has no board check for `damage-all`.
- The rulebook (`prototypes/showdown/RULEBOOK.md` §4.3 and §10 "Ghostly") does not address it. Its header says the code wins where the two disagree.

## What the tracked spec says

`.kiro/specs/card-wizard-hellfire/requirements.md`, quoted exactly:

> **CARD-WIZARD-HELLFIRE-04.** WHILE the Cowboy board is empty, THE engine SHALL offer no Hellfire action.

The clause text is unambiguous for an empty board, and the engine matches it. The repository does not record it as an accepted ruling, though:

- The spec arrived in one integration commit (`79e6517`, "Integrate and validate the native Kiro Showdown swarm") with no approval note, and its `tasks.md` has every task unchecked.
- `tests/game/card-specs.test.js` (line 139), `tests/game/card-ears-catalog-proofs.test.js` (line 3), `docs/requirement-test-map.md` (line 298), `docs/PROJECT-STATUS.md` (line 36), `docs/design/even-fight-preview.md` (line 25) and `docs/evidence/kiro-referee-disagreement-triage.md` (C1) all call it an open design decision.
- `node scripts/trace.mjs --json` lists it as the one unlinked card clause (`docs/evidence/kiro-resource-closeout-1130/scope-counts.json`).

Issue 143 was not read for this packet because the task allowed no external access. If Fable has already ruled there, that ruling replaces this packet.

## Reproduction (run in this checkout)

| Command | Result |
| --- | --- |
| `node --test --test-name-pattern="seed 109 opens" tests/game/referee-legal-branches.test.js` | exit 0, 1 pass, 0 skipped (Python 3.14.7 present). The test asserts the disagreement still exists: C1 = 1, unexplained = 0, sample `[0, {type: "spell", cardId: "wizard-hellfire-1"}, engineAccepted false, refereeAccepted true]`. |
| `node scripts/referee/first-divergence.mjs` | exit 2, `first-divergence stale: no first-run receipt for key 5b066db0…`. Sources have moved since the first-run freeze, so this older reproducer no longer runs. The named test above does run. |
| Ignored probe: seed 109 through `engineSide`, `applyAction` and `referee.py --stream` | Results below. |
| `node --test --test-name-pattern="PROP-020" tests/game/showdown-catalog-fast-check.test.js` | exit 0, 1 pass. The Even Fight cover rule for spells holds as specified. |

A passing named test means the disagreement was reproduced. It does not mean the issue is resolved.

### Seed 109, position 0

Corpus variant `outfitted`, not Even Fight. Turn 1, Wizards to act, both boards empty, both Bases on 5. Wizard hand: Golden Ward, Wizard, Hellfire, Singularity.

| | Engine | Referee |
| --- | --- | --- |
| Legal actions | `[{type: "end"}]` only | Hellfire accepted |
| `{type: "spell", cardId: "wizard-hellfire-1"}` | `illegal action` thrown | accepted, `error: null` |
| Wizard hand after | unchanged | Hellfire removed |
| Wizard discard after | unchanged | `["wizard-hellfire-1"]` |
| Other-card play | still available | used (`allowances.other: false`) |
| Orbs | no change | no change: Bases 5 and 5, no troops |

From this point the two sides' states differ: the card is in hand in one and in the discard in the other. The triage note traces seeds 180 and 228 to the same first divergence. It does not classify the other 42 of the 45 frozen divergent duels.

## Modes

Hellfire appears in Trail decks (Imp Hollow 2, Dragon's Roost 1), in progress decks (The Stargazer 2, The Graveyard Coven 1), in the even match (1) and in Even Fight (whose Wizard deck is the even match with Skeleton and Imp counts changed). The engine uses one function for all of them. The only difference is `state.evenFight`, which feeds `exposedToSpell`.

Engine offers measured in this checkout with an ignored probe (Wizards to act, hand `["wizard-hellfire-1"]`, Sheriff and Billy on 3 orbs):

| Mode | Cowboy board | Hellfire offered | Cowboy orbs after the cast |
| --- | --- | --- | --- |
| Trail, even match, rivals, bounties (`evenFight` unset) | empty | no | none |
| same | Sheriff in cover | yes | Sheriff 3 → 2 |
| Even Fight (`evenFight: true`) | empty | no | none |
| Even Fight | Sheriff in cover | **no** | none |
| Even Fight | Sheriff in cover, Billy exposed | yes | Sheriff 3, Billy 3 → 2 |

The two modes raise separate questions:

- **Standard rules (Trail and the rest).** The question is only the empty board. The referee models these rules, and this is where C1 comes from.
- **Even Fight.** The engine also refuses Hellfire when every Cowboy troop is in cover, so the Cowboy board is not empty. That matches PROP-020 and the Even Fight lesson ("Cover shields troops from spells, including Hellfire"). It does not match CARD-WIZARD-HELLFIRE-03 and -09 as written, which describe the standard rules only. The frozen referee has no Even Fight mode: R12 says "A troop in cover still loses orbs to spells", and the referee corpus (`even`, `outfitted`, `heavy`) never sets `evenFight`. No referee check covers Even Fight's version of this question.

## What a player can do today

- **Human Wizard seat** (two-player Even Fight, the Wizard campaign): Hellfire cannot be played when it would hit nothing. The hand card shows "No enemy troop this spell can hit. Hold it and press End turn." (`src/ui/showdown-screen.js`, `blockedReason`). The card stays in hand for a later turn.
- **CPU Wizard** (Trail, even match, rivals, bounties, Even Fight solo): it picks from `legalActions`, so it never spends Hellfire on an empty board. In Even Fight it never casts Hellfire into a fully covered board either.
- **Cowboy player**: in Even Fight, covering every troop turns Hellfire off for that Wizard turn. In standard rules, cover does not stop Hellfire. In both, an empty Cowboy board means Hellfire waits in the Wizard's hand.

## The two candidate rulings

### A. Keep the restriction (adopt CARD-WIZARD-HELLFIRE-04 as written)

Ruling text: "Hellfire can be played only when it would hit at least one Cowboy troop." In Even Fight, a troop in cover does not count.

- **Legal actions:** unchanged. On seed 109 position 0 the only action stays `end`.
- **Orbs:** unchanged in every position.
- **Player impact:** none. The game already behaves this way. The rulebook gains one sentence, which helps a human Wizard who wonders why the card is greyed out.
- **Work this implies (not done here):** add the sentence to RULEBOOK.md §4.3 or §10. Add a test titled `CARD-WIZARD-HELLFIRE-04` that asserts no spell action on an empty board. The referee's owner must re-freeze R10 to reject the cast. After that, C1 goes to 0 and the seed-109 test's expectation changes.
- **Cost:** no rules change for players. The frozen referee has to be re-frozen, which reopens its independence record.

### B. Allow the empty cast (follow referee R10)

Ruling text: "Hellfire can be played whenever the Wizards could play another card, even when it hits nothing. It then hits nothing, goes to the graveyard and uses that turn's other-card play."

- **Legal actions:** on seed 109 position 0 the engine would list `{type: "spell", cardId: "wizard-hellfire-1"}` alongside `end`. The same applies whenever the Wizards hold Hellfire, the other-card play is unused, no Wizard troop has acted, and the Cowboy board is empty.
- **Orbs:** no orb moves on that cast. Bases stay 5 and 5 on seed 109. The Wizards lose the card and the turn's other-card play, so no Singularity, gear or location can follow that turn.
- **Even Fight:** needs its own line, because the referee does not model it. Either B also allows the cast into a fully covered board (the same "hits nothing" result), or Even Fight keeps today's refusal. Choose one explicitly.
- **Player impact** A human Wizard can spend a card and the turn's other-card play without damaging a troop. The value of freeing a hand slot is unmeasured. A level-0 CPU could choose the action because it samples legal moves. No Trail duel pairs level 0 with Hellfire today. Its effect on bots that sample legal actions, and whether higher-level CPUs would choose it, is unmeasured.
- **Work this implies (not done here):** an engine change in `legalActions`, which `src/game/` only allows against an approved requirement. Rewrite CARD-WIZARD-HELLFIRE-03 and -04. Update the UI blocked reason. Rerun the balance and CPU receipts that include Hellfire decks. R10 stays as it is.
- **Cost:** an extra legal action that is mostly a trap for new players, and new balance evidence to collect.

Either ruling ends C1. Neither one says anything about the 42 unclassified divergent duels.

## Verification after a decision

Once the ruling and its implementation land, run:

```sh
node --test --test-name-pattern="seed 109|CARD-WIZARD-HELLFIRE|PROP-020" tests/game/referee-legal-branches.test.js tests/game/card-specs.test.js tests/game/showdown-catalog-fast-check.test.js
```

Expected after either ruling: the seed-109 test, rewritten to expect agreement, reports C1 = 0 at position 0. A new `CARD-WIZARD-HELLFIRE-04` test asserts the chosen offer. PROP-020 still passes, or is amended if B changes Even Fight. Then run `node scripts/trace.mjs --json` once to confirm `CARD-WIZARD-HELLFIRE-04` is linked, and `node scripts/referee/hellfire-parity-probe.mjs` once to count the frozen duels that still disagree. Baseline today: the same command exits 0 with 6 of 6 passing and none skipped. The six are the seed-109 test, PROP-020 and four Hellfire clause tests covering 03, 05, 07 and 09 to 15. No test cites 04. Today, the seed-109 test passing means the disagreement is still open.

## Limitations

- Issue 143 was not read. No external writes were made.
- The seed-109 probe and mode table come from throwaway scripts under `.artifacts/` (ignored). They were not added as tests.
- `first-divergence.mjs` is stale against current sources (exit 2). The parity probe and broad referee batches were not run, by instruction.
- The effect of candidate B on CPU choices and balance is an estimate and has not been measured.
