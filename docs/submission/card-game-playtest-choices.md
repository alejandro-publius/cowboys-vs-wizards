# Card-game lessons as Showdown playtest choices (tracker A-061)

Kiro CLI (Opus 5.5) drafted this plan on November 30, 2026, at `732bf6a`. The coordinator checked the source links and current Showdown rule references. All candidates are proposals for Alex and Fable ([issue #143](https://github.com/alejandro-publius/cowboys-vs-wizards/issues/143)). Human trials are pending.

## Sources compared

Each publisher source below supports one decision to test in Showdown.

| Franchise | Official source | Lesson taken | What Showdown already has (no novelty claimed) | Feeds |
| --- | --- | --- | --- | --- |
| Yu-Gi-Oh! (Konami) | [TCG rulebook index](https://www.yugioh-card.com/en/rulebook/index.html) | Monster, Spell and Trap are the main card families. The card type helps signal when it can be played. | Five kinds with marks, troop ●, spell ✦, trap ▲, gear ◆, location ■ ([RULEBOOK §2, lines 11–17](../../prototypes/showdown/RULEBOOK.md)). Traps are set face down and spring on an enemy attack (§7). Each kind group may be played once a turn (lines 39–43). | Choice 1 |
| Hearthstone (Blizzard) | [Hearthstone guide](https://hearthstone.blizzard.com/en-us/news/24244450) | A mechanic is explained in context, at the card where it applies, so the player does not leave the board to look it up. | Keyword spans carry a `title` rule, and the graybox Keywords panel lists the keywords of the duel's public deck lists ([`src/ui/showdown-screen.js`](../../src/ui/showdown-screen.js) lines 31 and 638–641). The illustrated hand inspector appends each keyword's rule and a short card ruling ([`src/ui/showdown-3d/table-ui.js`](../../src/ui/showdown-3d/table-ui.js) lines 56–69 and 115–116). | Choice 2 |
| Magic: The Gathering (Wizards of the Coast) | [Magic rules index](https://magic.wizards.com/en/rules) | Basic rules stay short because a separate comprehensive reference settles corner cases. | §10 Rulings is the corner-case layer (lines 95–109). The illustrated hand rulings already carry some of it in context (Raise, traps, Hellfire and Ghostly). The Saloon Rules desk answers from a checked-in index of 20 clauses with path and line ([`src/ui/rules-desk.js`](../../src/ui/rules-desk.js), [`src/ui/rules-desk.data.json`](../../src/ui/rules-desk.data.json)). No Ride, Last Stand, Sweep, Ghostly or Raise ruling is indexed there today. | Choice 2 |
| Pokémon TCG (The Pokémon Company) | [Rulebook, page 8](https://assets.pokemon.com/assets/cms2/pdf/trading-card-game/rulebook/par_rulebook_en.pdf#page=8) | The layout distinguishes the Active Spot, Bench, and Prize cards so players can locate each part of the decision on the table. | 3 troop slots, 2 trap slots and a table location slot (§3). Each Base shows its orbs. Which targets are open appears after an attacker is chosen, in the prompt: "A Guard stands in the way: attack it first." or "No enemy troops: strike the Base." ([`src/ui/showdown-screen.js`](../../src/ui/showdown-screen.js) line 606). | Choice 3 |

In Showdown, occupying a slot affects whether an opposing troop can hit the Base. Guard and Ride add exceptions covered by the existing rules. The third trial asks whether a visible status makes the ordinary case clearer in the Boot Hill deal.

## Winner patterns applied

These come from the [competitive benchmark](kiroween-competitive-benchmark.md#november-17-follow-up-on-the-judging-rubric).

- [InteractionKit](https://devpost.com/software/kiro-interactionkit) (first overall, 2025): the benchmark reads it as "show the first legal move before explaining the architecture." Each choice below is measured at one legal move in a fixed deal, not across a whole duel.
- [UnitSet](https://devpost.com/software/unitset) (second overall): one complete path from choice to consequence. Each trial runs from a card or target choice to the visible board result.
- [SpookBnB](https://devpost.com/software/spookbnb-when-dark-mode-gets-truly-dark) (third overall): show the rule through what the player sees. Choice 3 puts the Base rule on the board itself.
- [Seance](https://devpost.com/software/seance) (Best Costume Contest): keep the theme attached to the interaction and give new players one guided route. All candidates reuse existing Western wording and existing routes (`?practice=`, `?outrider=case-e`).

Metrics follow the benchmark's §7 rule: five people cannot support a rate, so every gate below is stated as counts out of a small group.

## Baseline checks run for this plan

Run once on November 30, 2026 at `732bf6a`, from the project root, with Node's built-in runner. The tests cover baseline behavior for the planned experiments.

| Command | Result |
| --- | --- |
| `node --test tests/match/haunted-mischief.test.js` | exit 0, 4 of 4 pass |
| `node --test tests/match/rules-desk.test.js` | exit 0, 14 of 14 pass |
| `node --test tests/match/showdown-board-zones.test.js` | exit 0, 2 of 2 pass |
| `node --test tests/match/showdown-outrider-gate.test.js` | exit 0, 11 of 11 pass |
| `node --test tests/match/showdown-hand-faces.test.js` | exit 0, 1 of 1 pass |

Deal contents below were read from the engine in this checkout with `createShowdown(seed, practiceDuel(seed).duel.options)`, the same call `src/match/showdown-session.js` line 20 makes. Boot Hill practice gives the Cowboys 8 Sheriff, 5 Billy and 3 Deadeye against 16 Skeletons, with the Wizard Base at 3 orbs and the Cowboys first. Seed 0 opens with Billy, Sheriff, Billy, Sheriff. Seed 60 opens with Sheriff, Deadeye, Sheriff, Billy. Outrider case-e is read from `experiments/showdown-outrider/decision/positions.json`.

## Choice 1. Turn budget shown before the first action (Yu-Gi-Oh! categories)

**Player decision.** In `?practice=60`, on the first Cowboy turn where Deadeye has an enemy Skeleton to target: cast Deadeye before attacking, or attack first. Attacking first locks the hand for the rest of the turn (RULEBOOK line 43).

**Baseline.** The hand shows each card's kind mark. The limit appears only after the fact, when a blocked card is pressed: "Gunsmoke's out — no more cards this turn. Use a ready troop or press End turn." (`blockedReason`, `src/ui/showdown-screen.js` line 111). The other refusals are "One troop a turn." and the trap, spell, gear and location messages that follow it.

**Candidate (proposal).** One line above the hand that names the three play groups and their state, using the existing marks: troop ● open or used, spell/gear/location ✦◆■ open or used, trap ▲ open or used, followed by "Acting with a troop ends card play this turn." It reads only `summonUsed`, `castUsed`, `setUsed` and `attacking` from the seat's public view, which the engine already exposes (`legalActions`, `src/game/showdown/rules.js`). It adds no rule. Learning cost: one line of text, and it repeats a rule the player already meets in RULEBOOK §4.

**Kiro surface.** The Kiro spec [`.kiro/specs/haunted-saloon-mischief/requirements.md`](../../.kiro/specs/haunted-saloon-mischief/requirements.md): HSM-1 (explain why a hand card is unavailable, keep "One troop a turn.") and HSM-2 (guidance from the active seat's public view only). The candidate would be an HSM-1 extension, written as a new requirement before any code. The implementer agent is [`.kiro/agents/showdown-presenter.json`](../../.kiro/agents/showdown-presenter.json). Its shell allowlist covers `node --test tests/match/showdown-*.test.js*` but not `haunted-mischief.test.js`, so the coordinator runs the check below.

**Smallest evidence check.** `node --test tests/match/haunted-mischief.test.js` (4 of 4 at `732bf6a`). A candidate test in that file should assert that each group the line shows as open has at least one matching entry in `legalActions`, and that the line is identical across different hidden Wizard hands (HSM-2).

**Human trial (before and after).** Build the graybox with `npm run build` at the baseline commit and at the candidate commit. Open `dist/cowboys-vs-wizards-board-duel.html?practice=60` in a fresh browser profile. Say only "Win this duel." The observer counts, for turns 1 to 6, each time the player sees the "no more cards this turn" refusal and each Cowboy turn that ends with a castable Deadeye still in hand. After the first such turn, ask "Did you mean to keep Deadeye?" and record the answer verbatim.

**Adoption gate.** Adopt only if all of these hold: at least 2 of 3 baseline players hit the refusal or say they meant to cast Deadeye; at most 1 of 3 candidate players does; no candidate player takes over 90 seconds to the first legal summon unless a baseline player also did; the check above passes. If fewer than 2 baseline players show the problem, cut the candidate. The baseline refusal is then enough.

## Choice 2. A Ride ruling beside the Ride keyword (Hearthstone tooltips plus Magic reference)

**Player decision.** In Ride or Fight? (`?outrider=case-e`, Cowboy turn 3), the Outrider on 2 orbs faces one Skeleton on 3 orbs. The Wizards have no traps and no Guard, and their Base has 4 orbs. The player chooses: ride past the Skeleton to strike the Base, or fight the Skeleton.

**Baseline.** This screen runs in the illustrated build. The hand inspector shows each keyword's rule, for Ride "Can ride past enemy troops to strike the Base for 1 orb, unless one of them has Guard." (RULEBOOK line 84), followed by a card ruling from `handRuling` (`src/ui/showdown-3d/table-ui.js` lines 56–69). That function has rulings for Raise, gear, locations, traps, Hellfire, Ward and targeted spells, and none for Ride. A board card's text is exposed only as a `title` tooltip (line 122). The rulings that decide this turn sit in §10 and §5: "Riding past is always 1 orb, whatever the rider's attack." (line 97), "A ride-past is an attack, so it springs a trap." (line 98) and "A target that survives deals its own attack to your troop." (line 56).

**Candidate (proposal).** Add a Ride ruling to `handRuling` and show the same sentence in the board card's description, quoting lines 97 and 98 verbatim. The text is the rulebook's own, so it names no outcome and makes no recommendation, as outrider-gate G5 requires. Optionally index the same two clauses in the Saloon Rules desk with `scripts/build-rules-desk.mjs`, which `tests/match/rules-desk.test.js` then pins to their lines. Learning cost: two sentences, shown only on cards with Ride.

**Kiro surface.** The read-only custom agent [`.kiro/agents/showdown-rules-lawyer.json`](../../.kiro/agents/showdown-rules-lawyer.json). It answers from `prototypes/showdown/RULEBOOK.md` with literal quotes and 1-based line numbers, and abstains when the rulebook does not settle a question. Before the trial, ask it "Is riding past always 1 orb?" and "Does the Base hit back when a rider strikes it?" Every candidate quote must match a line the agent cites. The second question is an open check: §5 defines hitting back for a surviving target, and line 132 says a Base attack is not a fight, but no line says a Base never hits back. If the agent abstains, the candidate says nothing about hitting back and the gap goes to Fable as a rulebook question. The Camp gate this screen depends on is [`.kiro/specs/outrider-gate/requirements.md`](../../.kiro/specs/outrider-gate/requirements.md) (G4 public payload, G5 neutral presentation). The implementer is [`.kiro/agents/showdown-presenter.json`](../../.kiro/agents/showdown-presenter.json), whose allowlist covers both checks below.

**Smallest evidence check.** `node --test tests/match/showdown-hand-faces.test.js` (1 of 1 at `732bf6a`). It already asserts each existing hand ruling, for example Raise and Hellfire, so the candidate adds one assertion that a Ride card's details contain the line 97 sentence. `node --test tests/match/showdown-outrider-gate.test.js` (11 of 11) must stay green, because the candidate appears on that screen.

**Human trial (before and after).** Use the existing [three-first-time-player protocol](judge-demo-script.md#three-first-time-players), unchanged: stage each build with `node scripts/stage-pages.mjs --commit <sha>`, confirm `build.json` names that commit, start at the illustrated title in a fresh profile, and say "Open Ride or Fight? and make your first move." Once they act, ask "What did your move do, and why did it work?" Then also ask "Did the screen tell you which move to make?" Give the explanation and the alternate replay only after both answers are recorded.

**Adoption gate.** Adopt only if: at least 2 of 3 candidate players independently explain the mechanism of their move (ride: the rider strikes the Base for 1 orb whatever its attack; fight: a Skeleton that survives hits back); that is at least one more than the baseline count; no candidate player answers that the screen told them which move to make; both checks above pass. If the baseline already reaches 2 of 3, keep the shorter card text.

## Choice 3. Base status shown on the board (Pokémon Active Spot and Prize cards)

**Player decision.** In `?practice=0`, on the first Cowboy turn where a Skeleton stands: which troop to attack with, and whether this turn can reach the Wizard Base (3 orbs). The Base opens only when the Wizards have no troops (RULEBOOK line 54).

**Baseline.** The duel lesson says "You can strike it only when the Wizards have no troops", and the prompt explains the open target after an attacker is selected (`src/ui/showdown-screen.js` line 606). The Base heading shows its name and orbs only (line 540).

**Candidate (proposal).** One status word on each Base heading, taken from board occupancy in the public view: "Closed: 1 troop stands" or "Open". With Guard on the board it reads "Closed: Guard first". A ready Ride troop on the viewer’s board shows the 1-orb route only when the engine offers that troop a legal Ride attack on the Base. Boot Hill has neither, so the trial shows only Closed and Open. This is text in the existing graybox heading. It needs no new art, layout or animation, and any change to the illustrated board goes to Alex separately. Learning cost: one short label, which states §5 where the player looks.

**Kiro surface.** [`.kiro/agents/showdown-presenter.json`](../../.kiro/agents/showdown-presenter.json), whose allowlist includes `node --test tests/match/showdown-*.test.js*` and `node scripts/browser-showdown-check.mjs dist/cowboys-vs-wizards-board-duel.html*`. The saved workflow [`.kiro/workflows/showdown-practice-replay.workflow.json`](../../.kiro/workflows/showdown-practice-replay.workflow.json) replays `?practice=0` and `?practice=60` in headless Chrome. Run it on the candidate build to confirm both practice deals still play through.

**Smallest evidence check.** `node --test tests/match/showdown-board-zones.test.js` (2 of 2 at `732bf6a`). It already asserts that board details show public names and counts. A candidate test there should assert that the Base label follows public troop occupancy and Guard, that the Ride cue follows the ready troop’s legal targets, and that hidden hands leave both labels unchanged.

**Human trial (before and after).** Build both commits with `npm run build` and open `dist/cowboys-vs-wizards-board-duel.html?practice=0` in a fresh profile. Say only "Win this duel." On the first Cowboy turn with a Skeleton standing, before the player acts, ask "Can you hit the Wizard Base right now? What would open it?" Record the answer verbatim. The observer counts each attempt to select the Base while it is closed during turns 1 to 8, and records the turn of the first Base hit.

**Adoption gate.** Adopt only if: at least 2 of 3 candidate players answer both questions correctly, at least one more than the baseline count; candidate players make no more closed-Base attempts in total than baseline players; the board-zones test and the practice-replay workflow pass. If the baseline already reaches 2 of 3, cut the label. The lesson and prompt then carry the rule.

## Shared trial rules

- Recruit first-time Showdown players. Ask for consent before any recording.
- Keep each participant in one arm for all three choices (all baseline or all candidate), so no one sees both versions of a screen. Alternate arms by arrival order. Three per arm is the minimum, six people in total.
- Run Choice 2 first, because its protocol and route already exist. Choices 1 and 3 share the graybox build and can follow in one sitting per participant.
- Record notes in a new evidence file under `docs/evidence/`, one per session, with build commit, deal, answers and counts. Attribute the observer by name. That file and its `docs/kiro-build-log.md` entry are written after a real trial, not before.
- Treat results as observations about those people under those deals. They do not support a clarity rate or a fun rating.

## Boundaries

- Proposals only. Each candidate needs a written requirement and approval before code. None changes `src/game/`, a card number, a deck or an asset.
- Only active Showdown paths are named. No retired lane path, harness or seed is used.
- The checks above were run once for this plan. The browser check, the practice-replay workflow and every human trial are **pending**.
- Per the one-file scope of A-061, `docs/kiro-build-log.md` was not updated in this task.
