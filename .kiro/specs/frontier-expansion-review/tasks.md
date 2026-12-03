# Implementing the expansion review

The card text, paper calculations and archived Coast example are ready to use. Start new duels and human playtests after the 12 recruits are built. A solo designer can make a decision after step 1. Each later step has a question that justifies doing the work. [Arc design and sample brief](design.md) · [Acceptance requirements](requirements.md)

- [ ] 1. After the cast is built, make the first three briefs with existing tools.
  - Record the revision containing all 12 recruit IDs and their named abilities. Use the existing report, an archived result where applicable, and a visible turn from each arc. Begin with one unprompted observation per arc when a participant is available. If wording is still ambiguous, repeat the observation with other players. Record human feedback separately.
  - Acceptance: For Mesa say when a Cowboy could equip Gear. For Coast say who benefited from the mill. For Frostcrown say whether the defender noticed cover before the tick. Mark any missing answer explicitly. Each brief states a player decision, a smaller change to consider and what evidence would change the call. _Requirements: EV-1, EV-4, EV-6, EV-7, EV-8, EV-9, EV-10._
  - [x] Record all 12 recruit IDs and verify one prepared opening per arc. [Three opening decisions](../../../docs/evidence/showdown-arc-opening-review.md)
  - [ ] Collect the first unprompted player observation for Mesa, Coast and Frostcrown. Record their actual choices and words.

- [ ] 2. If the brief cannot answer how often a play happens, collect the smallest event counts needed.
  - Use the existing legal-action list, resolved events and `signals`. Distinguish draws, searches, discards, milling and recoveries. Record the affected card, owner, battlefield and active Location. For a timing claim, collect all starting games and the named deadline.
  - Acceptance: Six Satchels in eight eligible two-Gear offers is 6/8 including one pass. Four one-Gear offers stay separate. A refreshed Scorch with two legal clears counts as one threat. A cleared mark, an absorbed tick, zero opportunities and an incomplete log receive distinct labels. _Requirements: EV-1, EV-4, EV-6, EV-8, EV-9._

- [ ] 3. When an unresolved question needs individual records, accept the versioned expansion evidence.
  - Extend `packages/frontier-kit/balance-gate.mjs` and `packages/frontier-kit/review.mjs` at the existing review entry point. Validate identities, revision, units, coverage and the digest of the bytes reviewed.
  - Acceptance: The legacy Switchyard input produces its original verdict and Markdown. An absent optional collection leaves its metric unmeasured. An unsupported version, duplicate identity or impossible count gives a named input error. Missing paired outcomes are identified explicitly. _Requirements: EV-1, EV-3, EV-4, EV-9, EV-10._

- [ ] 4. If a card decision still turns on action value, compare paired continuations in declared stages.
  - Requires step 3. Take the first eligible decision per duel within each declared stage, including a later or synergy-enabled stage relevant to the question. For a player-perspective estimate, pair the same compatible hidden world across actions and average multiple worlds per decision. Verify the pilot can execute the payoff. Keep exact historical replays available as witnesses.
  - Acceptance: The two concealed Bellkeeper deals produce 0 pp on average with opposite replay outcomes. Both branches preserve a previously revealed card’s position until a legal effect changes it. A pilot facing the same view and random input makes the same choice. Swapping action labels reverses the sign. Dropping a paired branch withholds that estimate, and pick logs alone show usage. _Requirements: EV-2, EV-3, EV-4, EV-7._

- [ ] 5. If the field mix matters to the decision, compare opponents and battlefields.
  - Requires step 3 for the optional input. Use recorded joint counts for the focal deck or a named scenario with explicit weights. Show scheduled pairings, registrations and observed encounters with their own labels. Compare the isolated Location or battlefield rule while holding both decks and opening assignments fixed.
  - Acceptance: In the 50/50 to 80/20 example the card contributes 0 pp and the increased share of Rush opponents contributes +6 pp. A missing positive-weight matchup withholds the affected estimate. Matchup rows remain available without field observations. _Requirements: EV-1, EV-3, EV-5, EV-9._
  - [x] Field-mix slice: optional `expansionEvidence` `fieldMixes` through `frontier-balance --review`, exercised by the real CLI. Other expansion arrays, observed-encounter collection and the Location rule comparison remain open. _Requirement: EV-11._ [Evidence](../../../docs/evidence/kiro-field-mix.md)

- [ ] 6. Return the supported evidence to the Kiro balance Power and the developer.
  - Extend the existing brief with the results of whichever steps answered the question. Keep the rule-based reference verdict, cohort checks and action recommendation visible separately. For a proposed release, predeclare deck pairings, intended counters, opening seats, pilot and untouched confirmation deals. Use shuffled starts for estimates and identify practice openings.
  - Acceptance: The Coast brief reports 391/1,024 → 559/1,024 against stock Wizards, names which target the trap protects and gives a smaller alternative. A missing registered matchup stays visible, reused holdout is labeled seen, and the designer makes the final release decision. The existing command is `frontier-balance --review study.json`. [CLI and exit codes](../../../packages/frontier-kit/API.md#review-a-card-or-battlefield-update) _Requirements: EV-5, EV-6, EV-7, EV-8, EV-9, EV-10._
