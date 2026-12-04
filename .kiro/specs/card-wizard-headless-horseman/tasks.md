# CARD-WIZARD-HEADLESS-HORSEMAN tasks

Test tasks only. No engine, catalog or UI change is planned. The plan put rules tests in `prototypes/showdown/rules.test.js`. Tasks 1, 3 and 7 are proven instead by the `tests/game/card-ears-catalog-proofs.test.js` test ending "Headless Horseman engine and catalog specification" ("catalog proofs" below), whose title cites CARD-WIZARD-HEADLESS-HORSEMAN-01 to CARD-WIZARD-HEADLESS-HORSEMAN-12. `node --test tests/game/card-ears-catalog-proofs.test.js` passed 30 of 30 on 2026-12-03 (America/Los_Angeles). Tasks 2, 4, 5 and 6 are open.

Already covered by existing tests (to re-run, not rewrite):
- 05: "Raise returns the last Undead troop ..." (raised Headless Horseman cannot attack).
- 14: showdown-3d-presentation.test.js "every troop opens a real rules-engine preview, ..." (the Ride preview has a `ride` beat).
- In `prototypes/showdown/rules.test.js`, Ride and Guard are tested with Cowboy riders only; tasks 2 and 3 add the Wizard rider.

## Tasks

- [x] 1. Tribute and strike (03, 04). Wizards to act, a Skeleton on the board, hand `["wizard-headless-horseman-1"]`, a Cowboy Sheriff opposite. Assert the summon needs `tributes: [0]` and the Horseman's `canAttack` is true. Covered: catalog proofs. On turn 4, with a Skeleton in Wizard slot 0 and a Sheriff in Cowboy slot 0, the tributes of every `wizard-headless-horseman-1` summon in `legalActions` deep-equal `[[0]]`. Applying that summon puts `wizard-headless-horseman-1` in slot 0, and `canAttack` is true.
- [ ] 2. Ride-past (06, 08, 09, 12). Wizards to act, a Horseman on slot 0, Cowboy board `[Sheriff, Billy]`. Assert targets `["0>0", "0>1", "0>base"]`. Ride past: Cowboy Base 5 → 4, both Cowboy troops unchanged, Horseman still 3 orbs, log "The Wizards' Headless Horseman struck the Cowboys' Base for 1."
- [x] 3. Guard blocks (07). Cowboy board `[Sheriff, Covered Wagon]`. Assert targets `["0>1"]`. Covered: catalog proofs. With a Horseman in Wizard slot 0 and Cowboy board `[Sheriff, Covered Wagon, null]`, the attack actions deep-equal `[{type: "attack", slot: 0, target: 1}]`. The reversed board `[Covered Wagon, Sheriff, null]` gives targets `[0]`.
- [ ] 4. Empty board (10). Empty Cowboy board: Base 5 → 3. With the Boneyard in play: Base 5 → 2.
- [ ] 5. Trap on a ride-past (11). Cowboy trap `["cowboy-bear-trap-1"]`. Ride past. Assert events `["trap", "attack"]`, the Horseman on 1 orb, and the Cowboy Base on 4.
- [ ] 6. Ride beat (13). In `tests/match/showdown-3d-presentation.test.js`, present the ride-past from task 2 and assert one beat of kind `ride` with `hit.sides.cowboy.base` 4. Run `node --test tests/match/showdown-3d-presentation.test.js`.
- [x] 7. Catalog and decks (01, 02). Covered: catalog proofs. `TYPES["wizard-headless-horseman"]` deep-equals `{side: "wizard", name: "Headless Horseman", rarity: "rare", kind: "troop", stars: 5, attack: 2, health: 3, tag: "Undead", keys: ["ride"], fresh: true}`. The Horseman counts across `DECKS.wizard` and every `TRAIL`, `RIVALS` and `BOUNTIES` deck deep-equal `{even: 1, "hexed-mile": 2, "dragons-roost": 1, imp: 2, bonewright: 2, coven: 1}`.
