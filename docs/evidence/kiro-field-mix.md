# When a deck wins more, what changed?

The expansion review estimates how much a card change shifts the deck’s win rate against the same opponents on the same maps. It then estimates what happens when those opponents or maps become more common. This lets a designer inspect a proposed buff even as the field changes.

## Evidence

| Controlled example | Change at the original mix | Change from opponent and map mix | Total |
| --- | ---: | ---: | ---: |
| Identical builds, easier matchup becomes more common | 0 pp | +6 pp | +6 pp |
| Candidate improves against the tested field, then faces more difficult matchups | +5 pp | −3 pp | +2 pp |

These are constructed, paired outcomes. Codex checked the production CLI against an independent exact-fraction calculation across two maps, both focal sides, draws and missing observations. The second example illustrates how an aggregate can hide part of an improvement. The units are percentage points.

Designers can supply counted encounters for a named population and time window, or weights for a hypothetical field. The CLI reads win rates from the validated held-out pairs. Each deal uses both opening seats. A missing weighted matchup suppresses each estimate that needs it and names the missing opponent and map. Each report records the input’s SHA-256. Attribution to one card assumes that the comparison changed only that card. The measured matchups and the release decision remain available independently of any field estimate.

Kiro CLI implemented the versioned evidence format, calculator, package wiring and 11 CLI tests in session `sess_a91f7e16-e7b2-433f-b076-384cf1792057` on the play-design branch. The expansion spec tracks the remaining battlefield-rule comparison and other evidence types. [EV-11 requirements](../../.kiro/specs/frontier-expansion-review/requirements.md) · [Study format and example](../../packages/frontier-kit/API.md#review-a-card-or-battlefield-update) · [CLI regression tests](../../tests/game/frontier-field-mix.test.js)

All 23 focused tests passed, including the independent offline consumer installation. The archived four-orb Sheriff comparison still returned the hold decision (exit 2). Its 2,285-byte report matched the parent revision byte for byte, SHA-256 `0f9334fdf314e151179195d725b2003eee7833a19209b7d26f3396a3ea558e68`.
