# Tasks: Lasso (`cowboy-lasso`)

Status words: **covered**, **partial** and **unsigned** as in the Sheriff tasks. Test titles in `tests/game/card-ears-catalog-proofs.test.js` and `tests/game/dec4-proof-board.test.js` cite these IDs. `node --test tests/game/dec4-proof-board.test.js` passed (53 tests, 0 failed). "Proof board" below means `tests/game/dec4-proof-board.test.js`.

- [x] CARD-COWBOY-LASSO-01 covered: proof board, "CARD-COWBOY-LASSO-01: the Lasso's full card table entry": `TYPES["cowboy-lasso"]` deep-equals `{side: "cowboy", name: "Lasso", kind: "spell", stars: undefined, attack: undefined, health: undefined, bounty: false, keys: [], rarity: "uncommon", effect: "tie"}`.
- [x] CARD-COWBOY-LASSO-02 covered: proof board, "CARD-COWBOY-LASSO-02: the Lasso skips Ghostly and already stunned troops": against a Wizard, a Lantern Wraith and a stunned Skeleton, the Lasso actions deep-equal `[{type: "spell", cardId: "cowboy-lasso-1", target: 0}]`.
- [x] CARD-COWBOY-LASSO-03 covered: proof board, "CARD-COWBOY-LASSO-03: no Lasso action against an empty Wizard board": no `spell` action for `cowboy-lasso-1`.
- [x] CARD-COWBOY-LASSO-04 covered: proof board, "CARD-COWBOY-LASSO-04: the Lasso stuns its target and leaves its orbs unchanged": after the cast, `wizard.board[0].stunned === true` and its health equals the value before.
- [x] CARD-COWBOY-LASSO-05 covered: proof board, "CARD-COWBOY-LASSO-05: a cast Lasso leaves the hand for the caster's discard": `cowboy.hand` no longer holds `cowboy-lasso-1` and `cowboy.discard.at(-1)` is `cowboy-lasso-1`.
- [x] CARD-COWBOY-LASSO-06 covered: rules, "Lasso stuns a troop for its next turn only": after the cast and `end`, `assert.deepEqual(attacks(state), [])`.
- [x] CARD-COWBOY-LASSO-07 covered: same test, after two more `end` actions, `assert.deepEqual(attacks(state), ["0>0"])`.
- [x] CARD-COWBOY-LASSO-08 covered: proof board, "CARD-COWBOY-LASSO-08: a stunned troop may still take cover": in the Wizard turn after the cast, `legalActions` includes a `cover` action for slot 0.
- [x] CARD-COWBOY-LASSO-09 covered: proof board, "CARD-COWBOY-LASSO-09: a stunned Wizard at 4 orbs hits a Sheriff back to 1 orb": the Sheriff's health is 1.
- [x] CARD-COWBOY-LASSO-10 covered: proof board, "CARD-COWBOY-LASSO-10: a stunned Bone Wall still guards the Skeleton beside it": Skeleton in slot 0, stunned Bone Wall in slot 1; attacks deep-equal `["0>1"]`.
- [x] CARD-COWBOY-LASSO-11 covered: proof board, "CARD-COWBOY-LASSO-11: after a Lasso, no other spell, gear or location may be played that turn": with a Deadeye, a Six-Shooter and a Sheriff's Office also in hand, spell, gear and location actions are offered before the cast and none after it.
- [x] CARD-COWBOY-LASSO-12 covered: proof board, "CARD-COWBOY-LASSO-12: after a Lasso, a Sheriff in hand can still be summoned": summon actions deep-equal `[{type: "summon", cardId: "cowboy-sheriff-2", tributes: []}]`.
- [x] CARD-COWBOY-LASSO-13 covered: proof board, "CARD-COWBOY-LASSO-13: a Lasso cast emits one spell event with stunned true and the target's unchanged orbs": `applied.events` deep-equals `[{type: "spell", side: "cowboy", cardId: "cowboy-lasso-1", target: "wizard-wizard-1", left: 4, stunned: true}]`.
- [x] CARD-COWBOY-LASSO-14 covered: proof board, "CARD-COWBOY-LASSO-14: the log line for a Cowboy Lasso on a Wizard": `presentEvent` of that event equals "The Cowboys' Lasso hit Wizard: stunned for its next turn."
- [x] CARD-COWBOY-LASSO-15 covered: proof board, "CARD-COWBOY-LASSO-15: the even-match Cowboy deck holds 1 Lasso": `DECKS.cowboy["cowboy-lasso"]` equals 1.
- [x] CARD-COWBOY-LASSO-16 covered: proof board, "CARD-COWBOY-LASSO-16: winning The Bone Fence pays 1 Lasso, swapped into the deck for 1 Deadeye": `settle(saveAt({wins: 2}), "trail", true).earned.cards` includes `["cowboy-lasso", 1]`, collection and deck Lassos each rise by 1 and the Deadeye count falls by 1.
- [x] CARD-COWBOY-LASSO-17 covered: proof board, "CARD-COWBOY-LASSO-17: 3 Lassos in the deck and a fourth in the side deck is a deck problem": with 4 owned, a deck of 3 has no problem and adding a side deck of 1 returns at least one problem.
- [x] Link IDs covered: every test title above cites its ID, and `node scripts/trace.mjs --require CARD-COWBOY-LASSO` exits 0 with "required CARD-COWBOY-LASSO: all proven".
