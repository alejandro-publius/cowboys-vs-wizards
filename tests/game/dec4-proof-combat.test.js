// Exact single-clause proofs for five Cowboy card specs: Dynamiter, Mounted Billy, Outrider, Ranger
// and Deadeye (.kiro/specs/card-cowboy-*/requirements.md). Each literal title cites the one
// CARD-COWBOY clause its assertions check. The tests run in the order of the rows in those specs'
// tasks.md, and every expected value is what the current engine (src/game/showdown/) does.
// The whole-card tests in card-ears-catalog-proofs.test.js are unchanged.
// Written by Kiro CLI (Claude Opus 5.5) on 2026-12-03.
import test from "node:test";
import assert from "node:assert/strict";
import {DECKS, TYPES} from "../../src/game/showdown/cards.js";
import {presentEvent} from "../../src/game/showdown/presenter.js";
import {deckProblems, newSave, owned, settle} from "../../src/game/showdown/progress.js";
import {applyAction, attackOf, canAttack, createShowdown, legalActions, planTurn, playTurn} from "../../src/game/showdown/rules.js";
import {STARTER, TRAIL, deckAfter} from "../../src/game/showdown/trail.js";
import {saveAt} from "../../prototypes/showdown/trail-sim.mjs";

const OFFICE = {cardId: "cowboy-sheriffs-office-1", side: "cowboy"};
const SIX_SHOOTER = "cowboy-six-shooter-1";

// A troop as the engine stores it. `arrived: 0` means it stood before this turn, so it may act.
function troop(type, idx = 1, {health = TYPES[type].health, cover = false, stunned = false, gear = []} = {}) {
  return {cardId: `${type}-${idx}`, health, attacked: false, stunned, cover, gear: [...gear], arrived: 0, ready: false};
}

// Turn 4 with nothing played yet: empty hands, traps and graveyards and both Bases on 5 unless given.
// `own` is the active side's board, `foe` the other side's; `deck` replaces the active side's deck.
function stage({active = "cowboy", turn = 4, own = [], foe = [], hand = [], deck, traps = {}, bases = {}, location = null} = {}) {
  const state = createShowdown(42);
  Object.assign(state, {turn, active, location: location && {...location}});
  for (const side of ["cowboy", "wizard"]) {
    Object.assign(state.sides[side], {hand: [], discard: [], traps: [...(traps[side] ?? [])], base: bases[side] ?? 5});
  }
  const enemy = active === "cowboy" ? "wizard" : "cowboy";
  state.sides[active].hand = [...hand];
  if (deck) state.sides[active].deck = [...deck];
  state.sides[active].board = [own[0] ?? null, own[1] ?? null, own[2] ?? null];
  state.sides[enemy].board = [foe[0] ?? null, foe[1] ?? null, foe[2] ?? null];
  return state;
}

const types = (events) => events.map((event) => event.type);
const healths = (board) => board.map((each) => each && each.health);
const summons = (state) => legalActions(state).filter((action) => action.type === "summon");
const attacks = (state) => legalActions(state).filter((action) => action.type === "attack").map((action) => `${action.slot}>${action.target}`);
const fight = (state, slot = 0, target = 0) => applyAction(state, {type: "attack", slot, target});
const ride = (state, slot = 0) => applyAction(state, {type: "attack", slot, target: "base"});
const ownedLimit = (type, copies) => {
  const save = saveAt();
  return {...save, collection: {...save.collection, [type]: copies}};
};

// ---------------------------------------------------------------- Dynamiter

test("CARD-COWBOY-DYNAMITER-01: the card table defines the Dynamiter with every field", () => {
  assert.deepEqual(TYPES["cowboy-dynamiter"], {
    side: "cowboy", name: "Dynamiter", kind: "troop", stars: 3, attack: 3, health: 1,
    bounty: false, keys: ["laststand"], rarity: "uncommon", tag: "Outlaw",
  });
});

test("CARD-COWBOY-DYNAMITER-02: a Dynamiter in hand with a free slot is summoned with no tribute", () => {
  for (const own of [[], [troop("cowboy-sheriff"), troop("cowboy-billy")]]) {
    assert.deepEqual(summons(stage({own, hand: ["cowboy-dynamiter-1"]})), [{type: "summon", cardId: "cowboy-dynamiter-1", tributes: []}]);
  }
});

test("CARD-COWBOY-DYNAMITER-03: a Dynamiter summoned from the hand cannot attack on its arrival turn", () => {
  const state = stage({foe: [troop("wizard-skeleton")], hand: ["cowboy-dynamiter-1"]});
  const arrived = applyAction(state, {type: "summon", cardId: "cowboy-dynamiter-1", tributes: []}).state;
  const dynamiter = arrived.sides.cowboy.board[0];
  assert.deepEqual([dynamiter.cardId, dynamiter.arrived, dynamiter.ready], ["cowboy-dynamiter-1", 4, false]);
  assert.equal(canAttack(arrived, dynamiter), false);
  assert.deepEqual(attacks(arrived), []);
});

test("CARD-COWBOY-DYNAMITER-05: a Dynamiter that attacks a 3-orb Skeleton defeats it and keeps its 1 orb", () => {
  const {state, events} = fight(stage({own: [troop("cowboy-dynamiter")], foe: [troop("wizard-skeleton")]}));
  assert.equal(state.sides.wizard.board[0], null);
  assert.equal(state.sides.cowboy.board[0].health, 1);
  assert.deepEqual(events, [{type: "attack", side: "cowboy", cardId: "cowboy-dynamiter-1", target: "wizard-skeleton-1",
    covered: false, hitBack: 0, baseDamage: 0, targetLeft: 0, attackerLeft: 1}]);
});

test("CARD-COWBOY-DYNAMITER-06: a 3-orb Skeleton that attacks a Dynamiter defeats it and is left on 2 orbs", () => {
  const {state, events} = fight(stage({active: "wizard", own: [troop("wizard-skeleton")], foe: [troop("cowboy-dynamiter")]}));
  assert.equal(state.sides.cowboy.board[0], null);
  assert.equal(state.sides.wizard.board[0].health, 2);
  assert.deepEqual(events, [
    {type: "attack", side: "wizard", cardId: "wizard-skeleton-1", target: "cowboy-dynamiter-1", covered: false, hitBack: 0, baseDamage: 0, targetLeft: 0, attackerLeft: 3},
    {type: "laststand", side: "cowboy", cardId: "cowboy-dynamiter-1", target: "wizard-skeleton-1", left: 2},
  ]);
});

test("CARD-COWBOY-DYNAMITER-07: an Imp that attacks an uncovered Dynamiter falls with it, and 2 orbs reach the Cowboy Base", () => {
  const {state, events} = fight(stage({active: "wizard", own: [troop("wizard-imp")], foe: [troop("cowboy-dynamiter")]}));
  assert.deepEqual([state.sides.wizard.board[0], state.sides.cowboy.board[0]], [null, null]);
  assert.equal(state.sides.cowboy.base, 3);
  assert.deepEqual(events, [
    {type: "attack", side: "wizard", cardId: "wizard-imp-1", target: "cowboy-dynamiter-1", covered: false, hitBack: 0, baseDamage: 2, targetLeft: 0, attackerLeft: 1},
    {type: "laststand", side: "cowboy", cardId: "cowboy-dynamiter-1", target: "wizard-imp-1", left: 0},
  ]);
});

test("CARD-COWBOY-DYNAMITER-08: a Wizard that attacks a Dynamiter in cover defeats it, drops to 3 orbs and leaves the Cowboy Base on 5", () => {
  const {state, events} = fight(stage({active: "wizard", own: [troop("wizard-wizard")], foe: [troop("cowboy-dynamiter", 1, {cover: true})]}));
  assert.equal(state.sides.cowboy.board[0], null);
  assert.equal(state.sides.wizard.board[0].health, 3);
  assert.equal(state.sides.cowboy.base, 5);
  assert.deepEqual(events, [
    {type: "attack", side: "wizard", cardId: "wizard-wizard-1", target: "cowboy-dynamiter-1", covered: true, hitBack: 0, baseDamage: 0, targetLeft: 0, attackerLeft: 4},
    {type: "laststand", side: "cowboy", cardId: "cowboy-dynamiter-1", target: "wizard-wizard-1", left: 3},
  ]);
});

test("CARD-COWBOY-DYNAMITER-09: a Dynamiter that defeats a Jack-o'-Lantern falls to the Jack's Last Stand, the only one that fires", () => {
  const {state, events} = fight(stage({own: [troop("cowboy-dynamiter")], foe: [troop("wizard-jack-o-lantern")]}));
  assert.deepEqual([state.sides.cowboy.board[0], state.sides.wizard.board[0]], [null, null]);
  assert.deepEqual(types(events), ["attack", "laststand"]);
  assert.deepEqual(events.filter((event) => event.type === "laststand"),
    [{type: "laststand", side: "wizard", cardId: "wizard-jack-o-lantern-1", target: "cowboy-dynamiter-1", left: 0}]);
});

test("CARD-COWBOY-DYNAMITER-10: Singularity and Hellfire each take the Dynamiter's orb with no Last Stand", () => {
  for (const cast of [{type: "spell", cardId: "wizard-singularity-1", target: 0}, {type: "spell", cardId: "wizard-hellfire-1"}]) {
    const state = stage({active: "wizard", own: [troop("wizard-skeleton")], foe: [troop("cowboy-dynamiter")], hand: [cast.cardId]});
    const {state: after, events} = applyAction(state, cast);
    assert.deepEqual(events, [{type: "spell", side: "wizard", cardId: cast.cardId, target: "cowboy-dynamiter-1", left: 0, stunned: false}]);
    assert.equal(after.sides.cowboy.board[0], null);
    assert.deepEqual(after.sides.wizard.board, state.sides.wizard.board);
  }
});

test("CARD-COWBOY-DYNAMITER-11: a Dragon's Sweep that takes the Dynamiter's orb fires no Last Stand and costs the Dragon no orb", () => {
  const {state, events} = fight(stage({active: "wizard", own: [troop("wizard-dragon")], foe: [troop("cowboy-sheriff"), troop("cowboy-dynamiter")]}));
  assert.deepEqual(events, [
    {type: "attack", side: "wizard", cardId: "wizard-dragon-1", target: "cowboy-sheriff-1", covered: false, hitBack: 0, baseDamage: 0, targetLeft: 0, attackerLeft: 5},
    {type: "sweep", side: "wizard", cardId: "wizard-dragon-1", count: 1},
  ]);
  assert.deepEqual(state.sides.cowboy.board, [null, null, null]);
  assert.deepEqual(state.sides.cowboy.discard, ["cowboy-sheriff-1", "cowboy-dynamiter-1"]);
  assert.equal(state.sides.wizard.board[0].health, 5);
});

test("CARD-COWBOY-DYNAMITER-12: a Dynamiter paid as tribute for Billy fires no Last Stand", () => {
  const state = stage({own: [troop("cowboy-dynamiter")], foe: [troop("wizard-skeleton")], hand: ["cowboy-billy-1"]});
  const {state: after, events} = applyAction(state, {type: "summon", cardId: "cowboy-billy-1", tributes: [0]});
  assert.deepEqual(events, [
    {type: "tribute", side: "cowboy", cardId: "cowboy-dynamiter-1"},
    {type: "summon", side: "cowboy", cardId: "cowboy-billy-1"},
  ]);
  assert.deepEqual(after.sides.cowboy.discard, ["cowboy-dynamiter-1"]);
  assert.deepEqual(after.sides.wizard.board, state.sides.wizard.board);
});

test("CARD-COWBOY-DYNAMITER-13: a Wizard Hex cancels the Dynamiter's attack, leaving it on 1 orb and its target unchanged", () => {
  const state = stage({own: [troop("cowboy-dynamiter")], foe: [troop("wizard-skeleton")], traps: {wizard: ["wizard-hex-1"]}});
  const {state: after, events} = fight(state);
  assert.deepEqual(events, [{type: "trap", side: "wizard", cardId: "wizard-hex-1", target: "cowboy-dynamiter-1", left: 1, stopped: true}]);
  assert.equal(after.sides.cowboy.board[0].health, 1);
  assert.deepEqual(after.sides.wizard.board, state.sides.wizard.board);
  assert.deepEqual([after.sides.wizard.traps, after.sides.wizard.discard], [[], ["wizard-hex-1"]]);
  assert.deepEqual(attacks(after), []);
});

test("CARD-COWBOY-DYNAMITER-14: the log reads the Dynamiter's Last Stand that defeats a Wizard", () => {
  const event = {type: "laststand", side: "cowboy", cardId: "cowboy-dynamiter-1", target: "wizard-wizard-1", left: 0};
  assert.equal(presentEvent(event), "Last Stand: Dynamiter took an orb off Wizard, defeating it.");
  // The engine emits this event when the Dynamiter falls to a 4-orb Wizard's hit back.
  const {events} = fight(stage({own: [troop("cowboy-dynamiter")], foe: [troop("wizard-wizard")]}));
  assert.deepEqual(events.filter((each) => each.type === "laststand"), [event]);
});

test("CARD-COWBOY-DYNAMITER-15: the even-match Cowboy deck holds 1 Dynamiter", () => {
  assert.equal(DECKS.cowboy["cowboy-dynamiter"], 1);
});

test("CARD-COWBOY-DYNAMITER-16: winning Imp Hollow adds 1 Dynamiter and swaps it in for 1 Sheriff", () => {
  const before = saveAt({wins: 3});
  assert.equal(TRAIL[before.wins].name, "Imp Hollow");
  const {save, earned} = settle(before, "trail", true);
  assert.deepEqual(earned.cards, [["cowboy-dynamiter", 1], ["cowboy-bear-trap", 1]]);
  assert.deepEqual([before.collection["cowboy-dynamiter"], save.collection["cowboy-dynamiter"]], [undefined, 1]);
  assert.deepEqual([before.deck["cowboy-dynamiter"], save.deck["cowboy-dynamiter"]], [undefined, 1]);
  assert.deepEqual([before.deck["cowboy-sheriff"], save.deck["cowboy-sheriff"]], [4, 3]);
});

test("CARD-COWBOY-DYNAMITER-17: a fourth Dynamiter across deck and side deck breaks the Uncommon limit", () => {
  const save = ownedLimit("cowboy-dynamiter", 4);
  const deck = {"cowboy-sheriff": 13, "cowboy-dynamiter": 3};
  assert.deepEqual(deckProblems(save, deck), []);
  assert.deepEqual(deckProblems(save, deck, {"cowboy-dynamiter": 1}), ["Dynamiter is Uncommon: at most 3 in a deck and its side deck."]);
});

// ---------------------------------------------------------------- Mounted Billy

test("CARD-COWBOY-MOUNTED-BILLY-01: the card table defines Mounted Billy with every field", () => {
  assert.deepEqual(TYPES["cowboy-mounted-billy"], {
    side: "cowboy", name: "Mounted Billy", kind: "troop", stars: 7, attack: 3, health: 5,
    bounty: false, keys: ["ride"], rarity: "rare", tag: "Outlaw",
  });
});

test("CARD-COWBOY-MOUNTED-BILLY-02: Mounted Billy is offered one summon per pair of own troops and none below two", () => {
  const sheriffs = [troop("cowboy-sheriff", 1), troop("cowboy-sheriff", 2), troop("cowboy-sheriff", 3)];
  const paid = (own) => summons(stage({own, hand: ["cowboy-mounted-billy-1"]})).map((action) => action.tributes);
  assert.deepEqual([1, 2, 3].map((count) => paid(sheriffs.slice(0, count)).length), [0, 1, 3]);
  assert.deepEqual(paid([]), []);
  assert.deepEqual(paid(sheriffs.slice(0, 2)), [[0, 1]]);
  assert.deepEqual(paid([sheriffs[0], null, sheriffs[2]]), [[0, 2]]);
  assert.deepEqual(paid(sheriffs), [[0, 1], [0, 2], [1, 2]]);
});

test("CARD-COWBOY-MOUNTED-BILLY-03: Mounted Billy summoned with two tributes after turn 1 attacks on its arrival turn", () => {
  for (const turn of [2, 4]) {
    const state = stage({turn, own: [troop("cowboy-sheriff", 1), troop("cowboy-sheriff", 2)], foe: [troop("wizard-skeleton")], hand: ["cowboy-mounted-billy-1"]});
    const arrived = applyAction(state, {type: "summon", cardId: "cowboy-mounted-billy-1", tributes: [0, 1]}).state;
    const billy = arrived.sides.cowboy.board[0];
    assert.deepEqual([billy.cardId, billy.arrived, billy.ready], ["cowboy-mounted-billy-1", turn, true]);
    assert.equal(canAttack(arrived, billy), true);
    assert.deepEqual(attacks(arrived), ["0>0", "0>base"]);
  }
});

test("CARD-COWBOY-MOUNTED-BILLY-09: the even-match Cowboy deck holds 1 Mounted Billy", () => {
  assert.equal(DECKS.cowboy["cowboy-mounted-billy"], 1);
});

test("CARD-COWBOY-MOUNTED-BILLY-10: winning The Hexed Mile adds 1 Mounted Billy and swaps it in for 1 Billy", () => {
  const before = saveAt({wins: 4});
  assert.equal(TRAIL[before.wins].name, "The Hexed Mile");
  const {save, earned} = settle(before, "trail", true);
  assert.deepEqual(earned.cards, [["cowboy-mounted-billy", 1]]);
  assert.deepEqual([before.collection["cowboy-mounted-billy"], save.collection["cowboy-mounted-billy"]], [undefined, 1]);
  assert.deepEqual([before.deck["cowboy-mounted-billy"], save.deck["cowboy-mounted-billy"]], [undefined, 1]);
  assert.deepEqual([before.deck["cowboy-billy"], save.deck["cowboy-billy"]], [4, 3]);
});

// ---------------------------------------------------------------- Outrider

test("CARD-COWBOY-OUTRIDER-01: the card table defines the Outrider with every field", () => {
  assert.deepEqual(TYPES["cowboy-outrider"], {
    side: "cowboy", name: "Outrider", kind: "troop", stars: 3, attack: 1, health: 3,
    bounty: false, keys: ["ride"], rarity: "common", tag: "Lawman",
  });
});

test("CARD-COWBOY-OUTRIDER-02: an Outrider in hand with a free slot is summoned with no tribute", () => {
  for (const own of [[], [troop("cowboy-sheriff"), troop("cowboy-billy")]]) {
    assert.deepEqual(summons(stage({own, hand: ["cowboy-outrider-1"]})), [{type: "summon", cardId: "cowboy-outrider-1", tributes: []}]);
  }
});

test("CARD-COWBOY-OUTRIDER-03: an Outrider summoned from the hand cannot ride out on its arrival turn", () => {
  const state = stage({foe: [troop("wizard-skeleton")], hand: ["cowboy-outrider-1"]});
  const arrived = applyAction(state, {type: "summon", cardId: "cowboy-outrider-1", tributes: []}).state;
  const outrider = arrived.sides.cowboy.board[0];
  assert.deepEqual([outrider.cardId, outrider.arrived, outrider.ready], ["cowboy-outrider-1", 4, false]);
  assert.equal(canAttack(arrived, outrider), false);
  assert.deepEqual(legalActions(arrived).filter((action) => action.type === "attack" && action.slot === 0), []);
});

test("CARD-COWBOY-OUTRIDER-04: a ready Outrider may attack every unguarded enemy troop or ride to the Base", () => {
  const state = stage({own: [troop("cowboy-outrider"), troop("cowboy-sheriff")], foe: [troop("wizard-skeleton"), null, troop("wizard-wizard")]});
  assert.deepEqual(attacks(state), ["0>0", "0>2", "0>base", "1>0", "1>2"]);
});

test("CARD-COWBOY-OUTRIDER-06: an Outrider riding past a standing troop takes exactly 1 orb off the Base at 1 or 2 attack", () => {
  for (const gear of [[], [SIX_SHOOTER]]) {
    const state = stage({own: [troop("cowboy-outrider", 1, {gear})], foe: [troop("wizard-skeleton")]});
    assert.equal(attackOf(state, state.sides.cowboy.board[0]), 1 + gear.length);
    assert.equal(ride(state).state.sides.wizard.base, 4);
  }
});

test("CARD-COWBOY-OUTRIDER-07: riding past leaves the orbs of every troop on both boards unchanged", () => {
  const state = stage({own: [troop("cowboy-outrider", 1, {health: 2}), troop("cowboy-sheriff")],
    foe: [troop("wizard-skeleton"), troop("wizard-wizard"), troop("wizard-jack-o-lantern")]});
  const after = ride(state).state;
  assert.deepEqual([healths(state.sides.cowboy.board), healths(state.sides.wizard.board)], [[2, 3, null], [3, 4, 1]]);
  assert.deepEqual([healths(after.sides.cowboy.board), healths(after.sides.wizard.board)], [[2, 3, null], [3, 4, 1]]);
});

test("CARD-COWBOY-OUTRIDER-08: against an empty board a ready Outrider strikes the Base for its full attack", () => {
  const plain = stage({own: [troop("cowboy-outrider")]});
  assert.deepEqual(attacks(plain), ["0>base"]);
  assert.equal(ride(plain).state.sides.wizard.base, 4);
  const armed = stage({own: [troop("cowboy-outrider", 1, {gear: [SIX_SHOOTER]})]});
  assert.equal(ride(armed).state.sides.wizard.base, 3);
});

test("CARD-COWBOY-OUTRIDER-09: under Sheriff's Office the Outrider's attack is 2", () => {
  const without = stage({own: [troop("cowboy-outrider")]});
  assert.equal(attackOf(without, without.sides.cowboy.board[0]), 1);
  const office = stage({own: [troop("cowboy-outrider")], location: OFFICE});
  assert.equal(attackOf(office, office.sides.cowboy.board[0]), 2);
});

test("CARD-COWBOY-OUTRIDER-10: under Sheriff's Office an Outrider riding past a Skeleton still takes only 1 orb", () => {
  const {state, events} = ride(stage({own: [troop("cowboy-outrider")], foe: [troop("wizard-skeleton")], location: OFFICE}));
  assert.equal(state.sides.wizard.base, 4);
  assert.equal(events[0].baseDamage, 1);
});

test("CARD-COWBOY-OUTRIDER-11: a Wizard Hex cancels the Outrider's ride-past, keeps the Base on 5 and spends its action", () => {
  const {state, events} = ride(stage({own: [troop("cowboy-outrider")], foe: [troop("wizard-skeleton")], traps: {wizard: ["wizard-hex-1"]}}));
  assert.deepEqual(events, [{type: "trap", side: "wizard", cardId: "wizard-hex-1", target: "cowboy-outrider-1", left: 3, stopped: true}]);
  assert.equal(state.sides.wizard.base, 5);
  assert.equal(state.sides.cowboy.board[0].attacked, true);
  assert.deepEqual(legalActions(state).filter((action) => action.slot === 0), []);
});

test("CARD-COWBOY-OUTRIDER-12: an Outrider riding past onto a 1-orb Wizard Base wins the duel", () => {
  const {state} = ride(stage({own: [troop("cowboy-outrider")], foe: [troop("wizard-skeleton")], bases: {wizard: 1}}));
  assert.equal(state.sides.wizard.base, 0);
  assert.deepEqual(state.result, {winner: "cowboy", reason: "base"});
});

test("CARD-COWBOY-OUTRIDER-13: a ride-past emits a 1-orb Base attack event with no hit back and the rider's own orbs", () => {
  const {events} = ride(stage({own: [troop("cowboy-outrider", 1, {health: 2})], foe: [troop("wizard-skeleton")]}));
  assert.deepEqual(events, [{type: "attack", side: "cowboy", cardId: "cowboy-outrider-1", target: "base",
    covered: false, hitBack: 0, baseDamage: 1, targetLeft: null, attackerLeft: 2}]);
});

test("CARD-COWBOY-OUTRIDER-14: the log reads the Outrider's ride-past as a 1-orb strike on the Wizards' Base", () => {
  const {events} = ride(stage({own: [troop("cowboy-outrider")], foe: [troop("wizard-skeleton")]}));
  assert.equal(presentEvent(events[0]), "The Cowboys' Outrider struck the Wizards' Base for 1.");
});

test("CARD-COWBOY-OUTRIDER-15: the even-match Cowboy deck holds 2 Outriders", () => {
  assert.equal(DECKS.cowboy["cowboy-outrider"], 2);
});

test("CARD-COWBOY-OUTRIDER-16: winning Raven Roost adds 2 Outriders and swaps them in for 2 Sheriffs", () => {
  const before = saveAt({wins: 1});
  assert.equal(TRAIL[before.wins].name, "Raven Roost");
  const {save, earned} = settle(before, "trail", true);
  assert.deepEqual(earned.cards, [["cowboy-outrider", 2]]);
  assert.deepEqual([before.collection["cowboy-outrider"], save.collection["cowboy-outrider"]], [undefined, 2]);
  assert.deepEqual([before.deck["cowboy-outrider"], save.deck["cowboy-outrider"]], [undefined, 2]);
  assert.deepEqual([before.deck["cowboy-sheriff"], save.deck["cowboy-sheriff"]], [6, 4]);
});

test("CARD-COWBOY-OUTRIDER-17: a fifth Outrider across deck and side deck breaks the Common limit", () => {
  const save = ownedLimit("cowboy-outrider", 5);
  const deck = {"cowboy-sheriff": 12, "cowboy-outrider": 4};
  assert.deepEqual(deckProblems(save, deck), []);
  assert.deepEqual(deckProblems(save, deck, {"cowboy-outrider": 1}), ["Outrider is Common: at most 4 in a deck and its side deck."]);
});

// ---------------------------------------------------------------- Ranger

test("CARD-COWBOY-RANGER-01: the card table defines the Ranger with every field", () => {
  assert.deepEqual(TYPES["cowboy-ranger"], {
    side: "cowboy", name: "Ranger", kind: "troop", stars: 5, attack: 2, health: 4,
    bounty: false, keys: ["scout"], rarity: "uncommon", tag: "Lawman",
  });
});

test("CARD-COWBOY-RANGER-03: a Ranger summoned with an empty deck draws nothing and costs its Base no orb", () => {
  const state = stage({own: [troop("cowboy-sheriff")], hand: ["cowboy-ranger-1", "cowboy-deadeye-1"], deck: []});
  const {state: after, events} = applyAction(state, {type: "summon", cardId: "cowboy-ranger-1", tributes: [0]});
  assert.deepEqual(events, [
    {type: "tribute", side: "cowboy", cardId: "cowboy-sheriff-1"},
    {type: "summon", side: "cowboy", cardId: "cowboy-ranger-1"},
  ]);
  assert.deepEqual([after.sides.cowboy.hand, after.sides.cowboy.deck], [["cowboy-deadeye-1"], []]);
  assert.equal(after.sides.cowboy.base, 5);
});

test("CARD-COWBOY-RANGER-04: a Ranger paid for with a tribute attacks on its arrival turn", () => {
  const state = stage({own: [troop("cowboy-sheriff")], foe: [troop("wizard-skeleton")], hand: ["cowboy-ranger-1"]});
  const arrived = applyAction(state, {type: "summon", cardId: "cowboy-ranger-1", tributes: [0]}).state;
  const ranger = arrived.sides.cowboy.board[0];
  assert.deepEqual([ranger.cardId, ranger.arrived, ranger.ready], ["cowboy-ranger-1", 4, true]);
  assert.equal(canAttack(arrived, ranger), true);
  assert.deepEqual(attacks(arrived), ["0>0"]);
});

test("CARD-COWBOY-RANGER-05: under Sheriff's Office the Ranger's attack is 3", () => {
  const without = stage({own: [troop("cowboy-ranger")]});
  assert.equal(attackOf(without, without.sides.cowboy.board[0]), 2);
  const office = stage({own: [troop("cowboy-ranger")], location: OFFICE});
  assert.equal(attackOf(office, office.sides.cowboy.board[0]), 3);
});

test("CARD-COWBOY-RANGER-06: the level-2 plan ends with the Ranger summon that draws, and playTurn plans again with the drawn card", () => {
  const state = stage({own: [troop("cowboy-sheriff", 1, {health: 1})], foe: [troop("wizard-skeleton", 1, {health: 1})],
    hand: ["cowboy-ranger-1"], deck: ["cowboy-deadeye-1", "cowboy-billy-1"]});
  const summon = {type: "summon", cardId: "cowboy-ranger-1", tributes: [0]};
  const plan = planTurn(state);
  assert.deepEqual(plan.at(-1), summon);
  assert.deepEqual(plan, [summon]);
  // The real draw is the Deadeye, which the replanned turn then casts.
  const {events} = playTurn(state, 2);
  assert.deepEqual(events.slice(0, 4).map((event) => [event.type, event.cardId]),
    [["tribute", "cowboy-sheriff-1"], ["summon", "cowboy-ranger-1"], ["draw", undefined], ["spell", "cowboy-deadeye-1"]]);
});

test("CARD-COWBOY-RANGER-07: the even-match Cowboy deck holds 1 Ranger", () => {
  assert.equal(DECKS.cowboy["cowboy-ranger"], 1);
});

test("CARD-COWBOY-RANGER-08: winning The Bone Fence adds 1 Ranger and swaps it in for 1 Billy", () => {
  const before = saveAt({wins: 2});
  assert.equal(TRAIL[before.wins].name, "The Bone Fence");
  const {save, earned} = settle(before, "trail", true);
  assert.deepEqual(earned.cards, [["cowboy-ranger", 1], ["cowboy-lasso", 1]]);
  assert.deepEqual([before.collection["cowboy-ranger"], save.collection["cowboy-ranger"]], [undefined, 1]);
  assert.deepEqual([before.deck["cowboy-ranger"], save.deck["cowboy-ranger"]], [undefined, 1]);
  assert.deepEqual([before.deck["cowboy-billy"], save.deck["cowboy-billy"]], [5, 4]);
});

// ---------------------------------------------------------------- Deadeye

test("CARD-COWBOY-DEADEYE-02: Deadeye is offered once per enemy troop that is not Ghostly, a stunned troop included", () => {
  const state = stage({foe: [troop("wizard-skeleton", 1), troop("wizard-lantern-wraith", 1), troop("wizard-skeleton", 2, {stunned: true})],
    hand: ["cowboy-deadeye-1", "cowboy-deadeye-2"]});
  assert.deepEqual(legalActions(state).filter((action) => action.type === "spell"), [
    {type: "spell", cardId: "cowboy-deadeye-1", target: 0},
    {type: "spell", cardId: "cowboy-deadeye-1", target: 2},
  ]);
});

test("CARD-COWBOY-DEADEYE-03: a Deadeye takes 1 orb off its target and defeats a troop it leaves on 0", () => {
  const state = stage({foe: [troop("wizard-skeleton", 1), troop("wizard-skeleton", 2, {health: 1})], hand: ["cowboy-deadeye-1"]});
  const hit = applyAction(state, {type: "spell", cardId: "cowboy-deadeye-1", target: 0});
  assert.deepEqual(hit.events, [{type: "spell", side: "cowboy", cardId: "cowboy-deadeye-1", target: "wizard-skeleton-1", left: 2, stunned: false}]);
  assert.deepEqual(healths(hit.state.sides.wizard.board), [2, 1, null]);
  const kill = applyAction(state, {type: "spell", cardId: "cowboy-deadeye-1", target: 1});
  assert.deepEqual(kill.events, [{type: "spell", side: "cowboy", cardId: "cowboy-deadeye-1", target: "wizard-skeleton-2", left: 0, stunned: false}]);
  assert.deepEqual(healths(kill.state.sides.wizard.board), [3, null, null]);
  assert.deepEqual([kill.state.sides.wizard.discard, kill.state.sides.cowboy.discard], [["wizard-skeleton-2"], ["cowboy-deadeye-1"]]);
});

test("CARD-COWBOY-DEADEYE-04: a Deadeye that defeats a Jack-o'-Lantern fires no Last Stand", () => {
  const state = stage({own: [troop("cowboy-sheriff")], foe: [troop("wizard-jack-o-lantern")], hand: ["cowboy-deadeye-1"]});
  const {state: after, events} = applyAction(state, {type: "spell", cardId: "cowboy-deadeye-1", target: 0});
  assert.deepEqual(events, [{type: "spell", side: "cowboy", cardId: "cowboy-deadeye-1", target: "wizard-jack-o-lantern-1", left: 0, stunned: false}]);
  assert.equal(after.sides.wizard.board[0], null);
  assert.deepEqual(after.sides.cowboy.board, state.sides.cowboy.board);
});

test("CARD-COWBOY-DEADEYE-06: the log reads a Deadeye that leaves a Skeleton on 2 orbs", () => {
  const event = {type: "spell", side: "cowboy", cardId: "cowboy-deadeye-1", target: "wizard-skeleton-1", left: 2, stunned: false};
  assert.equal(presentEvent(event), "The Cowboys' Deadeye hit Skeleton: 2 orbs left.");
  const {events} = applyAction(stage({foe: [troop("wizard-skeleton")], hand: ["cowboy-deadeye-1"]}), {type: "spell", cardId: "cowboy-deadeye-1", target: 0});
  assert.deepEqual(events, [event]);
});

test("CARD-COWBOY-DEADEYE-07: the even-match Cowboy deck holds 1 Deadeye", () => {
  assert.equal(DECKS.cowboy["cowboy-deadeye"], 1);
});

test("CARD-COWBOY-DEADEYE-08: the Trail starter holds 3 Deadeyes", () => {
  assert.equal(STARTER["cowboy-deadeye"], 3);
});

test("CARD-COWBOY-DEADEYE-09: a new save lists 3 owned Deadeyes and no other card", () => {
  assert.deepEqual(newSave().collection, {"cowboy-deadeye": 3});
  assert.deepEqual([owned(newSave(), "cowboy-deadeye"), owned(newSave(), "cowboy-sheriff")], [3, Infinity]);
});

test("CARD-COWBOY-DEADEYE-10: after all six Trail wins the deck holds 1 Deadeye, one fewer for each of Lasso and Bear Trap", () => {
  assert.equal(deckAfter(6)["cowboy-deadeye"], 1);
  assert.deepEqual([2, 3, 4].map((wins) => deckAfter(wins)["cowboy-deadeye"]), [3, 2, 1]);
});
