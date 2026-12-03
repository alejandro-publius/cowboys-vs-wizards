# REVIEW.md

Review Cowboys vs Wizards changes against these project invariants. Flag a specific line or a specific missing piece of evidence. Do not flag style, naming or formatting alone.

## Invariants

1. **Rules match code.** `rules.js` is authoritative and RULEBOOK.md must agree with it. Flag a move change (attack, cover, traps, keywords, tribute, ward, rulings) that leaves the other one stale or lacks an acceptance case from docs/design/.

2. **Rules stay pure.** Code in src/game/ must not depend on the DOM, rendering, filesystem, network or models. Flag any new dependency from rules code on those.

3. **Keyword meaning is stable.** A new effect needs a new keyword or its own sentence. Flag a changed keyword meaning, or a rule that applies unevenly to hand, graveyard or tribute arrivals.

4. **Balance claims need the contract.** Faction share must stay within 45–55% and first-seat skew may grow by at most 1 point, on both tune and holdout. Flag card, stat or deck changes with no measured run. Flag edits to the balance contract file inside a tuning change.

5. **Evidence is real and attributed.** Test, replay, visual and PR claims must come from an actual run by the named agent or app, on the build being released. Flag copied or historical receipts presented as new, and conclusions that go beyond what was measured. Human or physical-device results must not be inferred from automated ones.

6. **Release replays follow the current build.** A rules change that alters a published replay or decision position must update or remove that position and its results. Flag stale replay evidence.

7. **Refactors preserve behavior.** A refactor must show unchanged outcomes, such as the same seeds, replays and tests. Flag unexplained behavior differences, and flag extra scope. Retired lane paths stay untouched.
