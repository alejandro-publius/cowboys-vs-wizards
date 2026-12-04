// Exact assertions for the open rows of the Bear Trap, Covered Wagon, Gatling Crew and Lasso
// task checklists (.kiro/specs/card-cowboy-*/tasks.md). Each literal title cites the one clause
// whose task assertion it runs. Helpers follow prototypes/showdown/rules.test.js.
import test from "node:test";
import assert from "node:assert/strict";
import {DECKS, TYPES} from "../../src/game/showdown/cards.js";
import {viewFor} from "../../src/game/showdown/contract.js";
import {presentEvent} from "../../src/game/showdown/presenter.js";
import {deckProblems, settle} from "../../src/game/showdown/progress.js";
import {applyAction, attackOutcome, canAttack, createShowdown, legalActions} from "../../src/game/showdown/rules.js";
import {saveAt} from "../../prototypes/showdown/trail-sim.mjs";

const troop = (type, health = TYPES[type].health, extra = {}) => ({cardId: `${type}-1`, health, attacked: false, stunned: false, cover: false, gear: [], arrived: 0, ...extra});
// Turn 4, given side to act, nothing spent, boards as given, empty hands, no traps, both Bases on 5.
function position(cowboy, wizard, active = "cowboy") {
  const state = createShowdown(690);
  Object.assign(state, {turn: 4, active});
  for (const side of ["cowboy", "wizard"]) Object.assign(state.sides[side], {hand: [], discard: [], traps: [], base: 5});
  state.sides.cowboy.board = [...cowboy, null, null, null].slice(0, 3);
  state.sides.wizard.board = [...wizard, null, null, null].slice(0, 3);
  return state;
}
const attacks = (state) => legalActions(state).filter((a) => a.type === "attack").map((a) => `${a.slot}>${a.target}`);
const act = (state, action) => applyAction(state, action).state;
const types = (events) => events.map((event) => event.type);
const healths = (board) => board.map((t) => t && t.health);
const ownsAll = (save, type, count) => ({...save, collection: {...save.collection, [type]: count}});

// ---------------------------------------------------------------- Bear Trap

test("CARD-COWBOY-BEAR-TRAP-01: the Bear Trap is a Cowboy trap with effect snare, rarity uncommon and fresh", () => {
  assert.deepEqual(TYPES["cowboy-bear-trap"], {side: "cowboy", name: "Bear Trap", rarity: "uncommon", kind: "trap", effect: "snare", fresh: true});
});

test("CARD-COWBOY-BEAR-TRAP-02: one Bear Trap in hand gives exactly one set action, and setting it places it face down", () => {
  const state = position([troop("cowboy-sheriff")], []);
  state.sides.cowboy.hand = ["cowboy-bear-trap-1"];
  assert.deepEqual(legalActions(state).filter((a) => a.type === "set"), [{type: "set", cardId: "cowboy-bear-trap-1"}]);
  assert.deepEqual(act(state, {type: "set", cardId: "cowboy-bear-trap-1"}).sides.cowboy.traps, ["cowboy-bear-trap-1"]);
});

test("CARD-COWBOY-BEAR-TRAP-05: setting a Bear Trap emits a set event naming only the side", () => {
  const state = position([], []);
  state.sides.cowboy.hand = ["cowboy-bear-trap-1"];
  assert.deepEqual(applyAction(state, {type: "set", cardId: "cowboy-bear-trap-1"}).events, [{type: "set", side: "cowboy"}]);
});

test("CARD-COWBOY-BEAR-TRAP-06: with a Bear Trap face down, the Wizard view gives the Cowboys a trapCount and no traps list", () => {
  const state = position([], []);
  state.sides.cowboy.hand = ["cowboy-bear-trap-1"];
  const view = viewFor(act(state, {type: "set", cardId: "cowboy-bear-trap-1"}), "wizard");
  assert.equal(view.sides.cowboy.trapCount, 1);
  assert.equal("traps" in view.sides.cowboy, false);
});

test("CARD-COWBOY-BEAR-TRAP-07: the Bear Trap takes 2 orbs before the attack resolves and goes to the Cowboy discard", () => {
  const state = position([troop("cowboy-sheriff")], [troop("wizard-wizard")], "wizard");
  state.sides.cowboy.traps = ["cowboy-bear-trap-1"];
  const {state: after, events} = applyAction(state, {type: "attack", slot: 0, target: 0});
  assert.deepEqual(types(events), ["trap", "attack"]);
  assert.equal(events[0].left, 2);
  assert.deepEqual([after.sides.cowboy.traps, after.sides.cowboy.discard], [[], ["cowboy-bear-trap-1"]]);
});

test("CARD-COWBOY-BEAR-TRAP-10: with two Cowboy traps face down, one attack springs only the older", () => {
  const state = position([troop("cowboy-sheriff")], [troop("wizard-wizard")], "wizard");
  state.sides.cowboy.traps = ["cowboy-bear-trap-1", "cowboy-bear-trap-2"];
  assert.deepEqual(act(state, {type: "attack", slot: 0, target: 0}).sides.cowboy.traps, ["cowboy-bear-trap-2"]);
});

test("CARD-COWBOY-BEAR-TRAP-11: a geared Skeleton defeated by the Bear Trap takes its Bone Armor to the Wizard discard", () => {
  const state = position([troop("cowboy-sheriff")], [troop("wizard-skeleton", 2, {gear: ["wizard-bone-armor-1"]})], "wizard");
  state.sides.cowboy.traps = ["cowboy-bear-trap-1"];
  const after = act(state, {type: "attack", slot: 0, target: 0});
  assert.equal(after.sides.wizard.board[0], null);
  assert.deepEqual([...after.sides.wizard.discard].sort(), ["wizard-bone-armor-1", "wizard-skeleton-1"]);
});

test("CARD-COWBOY-BEAR-TRAP-12: a Jack-o'-Lantern defeated by the Bear Trap makes no Last Stand", () => {
  const state = position([troop("cowboy-sheriff")], [troop("wizard-jack-o-lantern")], "wizard");
  state.sides.cowboy.traps = ["cowboy-bear-trap-1"];
  const {state: after, events} = applyAction(state, {type: "attack", slot: 0, target: 0});
  assert.equal(after.sides.wizard.board[0], null);
  assert.equal(events.some((e) => e.type === "laststand"), false);
  assert.equal(after.sides.cowboy.board[0].health, 3);
});

test("CARD-COWBOY-BEAR-TRAP-13: a Headless Horseman riding past into a Bear Trap is left on 1 orb and still hits the Base", () => {
  const state = position([troop("cowboy-sheriff")], [troop("wizard-headless-horseman", 3)], "wizard");
  state.sides.cowboy.traps = ["cowboy-bear-trap-1"];
  const after = act(state, {type: "attack", slot: 0, target: "base"});
  assert.equal(after.sides.wizard.board[0].health, 1);
  assert.equal(after.sides.cowboy.base, 4);
});

test("CARD-COWBOY-BEAR-TRAP-14: the log line for a Bear Trap defeating an Imp", () => {
  const state = position([troop("cowboy-sheriff")], [troop("wizard-imp")], "wizard");
  state.sides.cowboy.traps = ["cowboy-bear-trap-1"];
  const trap = applyAction(state, {type: "attack", slot: 0, target: 0}).events.find((e) => e.type === "trap");
  assert.equal(presentEvent(trap), "Trap! The Cowboys' Bear Trap caught Imp: defeated before it struck.");
});

test("CARD-COWBOY-BEAR-TRAP-15: the even-match Cowboy deck holds 1 Bear Trap", () => {
  assert.equal(DECKS.cowboy["cowboy-bear-trap"], 1);
});

test("CARD-COWBOY-BEAR-TRAP-16: winning Imp Hollow pays 1 Bear Trap, swapped into the deck for 1 Deadeye", () => {
  const before = saveAt({wins: 3});
  const {save, earned} = settle(before, "trail", true);
  assert.ok(earned.cards.some(([type, count]) => type === "cowboy-bear-trap" && count === 1));
  assert.equal(save.collection["cowboy-bear-trap"], (before.collection["cowboy-bear-trap"] ?? 0) + 1);
  assert.equal(save.deck["cowboy-bear-trap"], (before.deck["cowboy-bear-trap"] ?? 0) + 1);
  assert.equal(save.deck["cowboy-deadeye"], before.deck["cowboy-deadeye"] - 1);
});

test("CARD-COWBOY-BEAR-TRAP-17: 3 Bear Traps in the deck and 1 in the side deck is a deck problem", () => {
  const save = ownsAll(saveAt(), "cowboy-bear-trap", 4);
  assert.deepEqual(deckProblems(save, {"cowboy-sheriff": 13, "cowboy-bear-trap": 3}), []);
  assert.ok(deckProblems(save, {"cowboy-sheriff": 13, "cowboy-bear-trap": 3}, {"cowboy-bear-trap": 1}).length > 0);
});

// ---------------------------------------------------------------- Covered Wagon

test("CARD-COWBOY-COVERED-WAGON-01: the Covered Wagon's full card table entry", () => {
  assert.deepEqual(TYPES["cowboy-covered-wagon"], {
    side: "cowboy", name: "Covered Wagon", kind: "troop", stars: 4, attack: 1, health: 4,
    bounty: false, keys: ["guard"], rarity: "common", tag: "Rig",
  });
});

test("CARD-COWBOY-COVERED-WAGON-02: a Covered Wagon in hand is summoned free", () => {
  const state = position([], []);
  state.sides.cowboy.hand = ["cowboy-covered-wagon-1"];
  assert.deepEqual(legalActions(state).filter((a) => a.type === "summon"), [{type: "summon", cardId: "cowboy-covered-wagon-1", tributes: []}]);
});

test("CARD-COWBOY-COVERED-WAGON-03: with a Covered Wagon standing, every ready Wizard attacker may target only its slot", () => {
  const state = position([troop("cowboy-sheriff"), troop("cowboy-covered-wagon")], [troop("wizard-skeleton"), troop("wizard-wizard", 4, {cardId: "wizard-wizard-1"})], "wizard");
  assert.deepEqual(attacks(state), ["0>1", "1>1"]);
});

test("CARD-COWBOY-COVERED-WAGON-04: a Headless Horseman facing a Covered Wagon may not ride past to the Base", () => {
  const state = position([troop("cowboy-covered-wagon"), troop("cowboy-sheriff")], [troop("wizard-headless-horseman")], "wizard");
  assert.deepEqual(attacks(state), ["0>0"]);
});

test("CARD-COWBOY-COVERED-WAGON-05: a Dragon attacking the Covered Wagon still sweeps the Sheriff beside it", () => {
  const state = position([troop("cowboy-covered-wagon"), troop("cowboy-sheriff")], [troop("wizard-dragon")], "wizard");
  assert.equal(act(state, {type: "attack", slot: 0, target: 0}).sides.cowboy.board[1].health, 2);
});

test("CARD-COWBOY-COVERED-WAGON-08: the even-match Cowboy deck holds 2 Covered Wagons", () => {
  assert.equal(DECKS.cowboy["cowboy-covered-wagon"], 2);
});

// ---------------------------------------------------------------- Gatling Crew

test("CARD-COWBOY-GATLING-CREW-01: the Gatling Crew's full card table entry", () => {
  assert.deepEqual(TYPES["cowboy-gatling-crew"], {
    side: "cowboy", name: "Gatling Crew", kind: "troop", stars: 7, attack: 4, health: 4,
    bounty: false, keys: ["sweep"], rarity: "rare", tag: "Rig",
  });
});

test("CARD-COWBOY-GATLING-CREW-02: 1, 2 and 3 own troops give 0, 1 and 3 Gatling Crew summons", () => {
  const sheriffs = [1, 2, 3].map((n) => troop("cowboy-sheriff", 3, {cardId: `cowboy-sheriff-${n}`}));
  const counts = [1, 2, 3].map((n) => {
    const state = position(sheriffs.slice(0, n), []);
    state.sides.cowboy.hand = ["cowboy-gatling-crew-1"];
    return legalActions(state).filter((a) => a.type === "summon" && a.cardId === "cowboy-gatling-crew-1").length;
  });
  assert.deepEqual(counts, [0, 1, 3]);
});

test("CARD-COWBOY-GATLING-CREW-03: paying slots 0 and 1 sends both tributes to the discard and the Gatling Crew takes slot 0", () => {
  const state = position([troop("cowboy-sheriff", 3, {cardId: "cowboy-sheriff-1"}), troop("cowboy-sheriff", 3, {cardId: "cowboy-sheriff-2"})], []);
  state.sides.cowboy.hand = ["cowboy-gatling-crew-1"];
  const {state: after, events} = applyAction(state, {type: "summon", cardId: "cowboy-gatling-crew-1", tributes: [0, 1]});
  assert.deepEqual(types(events).slice(0, 3), ["tribute", "tribute", "summon"]);
  assert.deepEqual(after.sides.cowboy.discard, ["cowboy-sheriff-1", "cowboy-sheriff-2"]);
  assert.equal(after.sides.cowboy.board[0].cardId, "cowboy-gatling-crew-1");
});

test("CARD-COWBOY-GATLING-CREW-04: a Gatling Crew summoned on turn 4 may attack on arrival", () => {
  const state = position([troop("cowboy-sheriff", 3, {cardId: "cowboy-sheriff-1"}), troop("cowboy-sheriff", 3, {cardId: "cowboy-sheriff-2"})], [troop("wizard-skeleton")]);
  state.sides.cowboy.hand = ["cowboy-gatling-crew-1"];
  const after = act(state, {type: "summon", cardId: "cowboy-gatling-crew-1", tributes: [0, 1]});
  assert.equal(canAttack(after, after.sides.cowboy.board[0]), true);
  assert.deepEqual(attacks(after), ["0>0"]);
});

test("CARD-COWBOY-GATLING-CREW-05: a Gatling Crew attack takes 1 orb from every other Wizard troop and defeats those at 0", () => {
  const state = position([troop("cowboy-gatling-crew")], [troop("wizard-skeleton"), troop("wizard-imp"), troop("wizard-wizard")]);
  const after = act(state, {type: "attack", slot: 0, target: 0});
  assert.deepEqual(healths(after.sides.wizard.board), [null, null, 3]);
  assert.deepEqual([...after.sides.wizard.discard].sort(), ["wizard-imp-1", "wizard-skeleton-1"]);
});

test("CARD-COWBOY-GATLING-CREW-06: a Gatling Crew attack on one of three Wizard troops emits one sweep event with count 2", () => {
  const state = position([troop("cowboy-gatling-crew")], [troop("wizard-skeleton"), troop("wizard-wizard"), troop("wizard-bone-wall", 4, {cardId: "wizard-bone-wall-1"})]);
  const sweeps = applyAction(state, {type: "attack", slot: 0, target: 2}).events.filter((e) => e.type === "sweep");
  assert.equal(sweeps.length, 1);
  assert.equal(sweeps[0].count, 2);
});

test("CARD-COWBOY-GATLING-CREW-07: the Sweep still lands when the Dragon's hit back defeats a 3-orb Gatling Crew", () => {
  const state = position([troop("cowboy-gatling-crew", 3)], [troop("wizard-dragon"), troop("wizard-skeleton")]);
  const {state: after, events} = applyAction(state, {type: "attack", slot: 0, target: 0});
  assert.equal(after.sides.cowboy.board[0], null);
  assert.equal(after.sides.wizard.board[1].health, 2);
  assert.ok(types(events).includes("sweep"));
});

test("CARD-COWBOY-GATLING-CREW-08: the Wizard Base loses only the fight's 1 orb of spill whatever the Sweep defeats", () => {
  const state = position([troop("cowboy-gatling-crew")], [troop("wizard-skeleton"), troop("wizard-imp"), troop("wizard-jack-o-lantern")]);
  const after = act(state, {type: "attack", slot: 0, target: 0});
  assert.deepEqual(healths(after.sides.wizard.board), [null, null, null]);
  assert.equal(after.sides.wizard.base, 4);
});

test("CARD-COWBOY-GATLING-CREW-09: against a Bone Wall and a Skeleton the Gatling Crew may target only the Bone Wall", () => {
  const state = position([troop("cowboy-gatling-crew")], [troop("wizard-skeleton"), troop("wizard-bone-wall")]);
  assert.deepEqual(attacks(state), ["0>1"]);
});

test("CARD-COWBOY-GATLING-CREW-10: Guard does not shield the Skeleton beside a Bone Wall from Sweep", () => {
  const state = position([troop("cowboy-gatling-crew")], [troop("wizard-bone-wall"), troop("wizard-skeleton")]);
  assert.equal(act(state, {type: "attack", slot: 0, target: 0}).sides.wizard.board[1].health, 2);
});

test("CARD-COWBOY-GATLING-CREW-11: a Jack-o'-Lantern defeated by Sweep makes no Last Stand on the Gatling Crew", () => {
  const state = position([troop("cowboy-gatling-crew")], [troop("wizard-skeleton"), troop("wizard-jack-o-lantern")]);
  const {state: after, events} = applyAction(state, {type: "attack", slot: 0, target: 0});
  assert.equal(after.sides.wizard.board[1], null);
  assert.equal(events.some((e) => e.type === "laststand"), false);
  assert.equal(after.sides.cowboy.board[0].health, 4);
});

test("CARD-COWBOY-GATLING-CREW-12: Sweep takes an orb from a Lantern Wraith", () => {
  const state = position([troop("cowboy-gatling-crew")], [troop("wizard-skeleton"), troop("wizard-lantern-wraith")]);
  assert.equal(act(state, {type: "attack", slot: 0, target: 0}).sides.wizard.board[1].health, 3);
});

test("CARD-COWBOY-GATLING-CREW-13: a Hex cancels the Gatling Crew attack and its Sweep", () => {
  const state = position([troop("cowboy-gatling-crew")], [troop("wizard-skeleton"), troop("wizard-wizard"), troop("wizard-imp")]);
  state.sides.wizard.traps = ["wizard-hex-1"];
  const {state: after, events} = applyAction(state, {type: "attack", slot: 0, target: 0});
  assert.deepEqual(types(events), ["trap"]);
  assert.deepEqual(healths(after.sides.wizard.board), [3, 4, 1]);
});

test("CARD-COWBOY-GATLING-CREW-14: a Wizard troop attacking the Gatling Crew sets off no Sweep", () => {
  const state = position([troop("cowboy-gatling-crew"), troop("cowboy-sheriff")], [troop("wizard-skeleton"), troop("wizard-wizard"), troop("wizard-imp")], "wizard");
  const {state: after, events} = applyAction(state, {type: "attack", slot: 0, target: 0});
  assert.equal(events.some((e) => e.type === "sweep"), false);
  assert.deepEqual(healths(after.sides.wizard.board).slice(1), [4, 1]);
  assert.equal(after.sides.cowboy.board[1].health, 3);
});

test("CARD-COWBOY-GATLING-CREW-15: attackOutcome previews a Gatling Crew attack without its Sweep and changes nothing", () => {
  const state = position([troop("cowboy-gatling-crew")], [troop("wizard-skeleton"), troop("wizard-imp"), troop("wizard-wizard")]);
  const before = structuredClone(state);
  assert.deepEqual(attackOutcome(state, 0, 0), {baseDamage: 1, targetLeft: 0, attackerLeft: 4});
  assert.deepEqual(state, before);
});

test("CARD-COWBOY-GATLING-CREW-16: the log line for a Gatling Crew Sweep of 2", () => {
  assert.equal(presentEvent({type: "sweep", side: "cowboy", cardId: "cowboy-gatling-crew-1", count: 2}), "Sweep: Gatling Crew also hit 2 other troops for 1.");
});

test("CARD-COWBOY-GATLING-CREW-17: the even-match Cowboy deck holds no Gatling Crew", () => {
  assert.equal(DECKS.cowboy["cowboy-gatling-crew"], undefined);
});

test("CARD-COWBOY-GATLING-CREW-18: winning Dragon's Roost pays 1 Gatling Crew, swapped into the deck for 1 Billy", () => {
  const before = saveAt({wins: 5});
  const {save, earned} = settle(before, "trail", true);
  assert.deepEqual(earned.cards, [["cowboy-gatling-crew", 1]]);
  assert.equal(save.collection["cowboy-gatling-crew"], 1);
  assert.equal(save.deck["cowboy-gatling-crew"], 1);
  assert.equal(save.deck["cowboy-billy"], before.deck["cowboy-billy"] - 1);
});

test("CARD-COWBOY-GATLING-CREW-19: 2 Gatling Crews in the deck and 1 in the side deck is a deck problem", () => {
  const save = ownsAll(saveAt(), "cowboy-gatling-crew", 3);
  assert.deepEqual(deckProblems(save, {"cowboy-sheriff": 14, "cowboy-gatling-crew": 2}), []);
  assert.ok(deckProblems(save, {"cowboy-sheriff": 14, "cowboy-gatling-crew": 2}, {"cowboy-gatling-crew": 1}).length > 0);
});

// ---------------------------------------------------------------- Lasso

const lassoed = () => {
  const state = position([troop("cowboy-sheriff")], [troop("wizard-wizard")]);
  state.sides.cowboy.hand = ["cowboy-lasso-1"];
  return state;
};

test("CARD-COWBOY-LASSO-01: the Lasso's full card table entry", () => {
  assert.deepEqual(TYPES["cowboy-lasso"], {side: "cowboy", name: "Lasso", kind: "spell", stars: undefined, attack: undefined, health: undefined, bounty: false, keys: [], rarity: "uncommon", effect: "tie"});
});

test("CARD-COWBOY-LASSO-02: the Lasso skips Ghostly and already stunned troops", () => {
  const state = position([troop("cowboy-sheriff")], [troop("wizard-wizard"), troop("wizard-lantern-wraith"), troop("wizard-skeleton", 3, {stunned: true})]);
  state.sides.cowboy.hand = ["cowboy-lasso-1"];
  assert.deepEqual(legalActions(state).filter((a) => a.cardId === "cowboy-lasso-1"), [{type: "spell", cardId: "cowboy-lasso-1", target: 0}]);
});

test("CARD-COWBOY-LASSO-03: no Lasso action against an empty Wizard board", () => {
  const state = position([troop("cowboy-sheriff")], []);
  state.sides.cowboy.hand = ["cowboy-lasso-1"];
  assert.equal(legalActions(state).some((a) => a.type === "spell" && a.cardId === "cowboy-lasso-1"), false);
});

test("CARD-COWBOY-LASSO-04: the Lasso stuns its target and leaves its orbs unchanged", () => {
  const state = lassoed();
  const health = state.sides.wizard.board[0].health;
  const after = act(state, {type: "spell", cardId: "cowboy-lasso-1", target: 0});
  assert.equal(after.sides.wizard.board[0].stunned, true);
  assert.equal(after.sides.wizard.board[0].health, health);
});

test("CARD-COWBOY-LASSO-05: a cast Lasso leaves the hand for the caster's discard", () => {
  const after = act(lassoed(), {type: "spell", cardId: "cowboy-lasso-1", target: 0});
  assert.equal(after.sides.cowboy.hand.includes("cowboy-lasso-1"), false);
  assert.equal(after.sides.cowboy.discard.at(-1), "cowboy-lasso-1");
});

test("CARD-COWBOY-LASSO-08: a stunned troop may still take cover", () => {
  const wizardTurn = act(act(lassoed(), {type: "spell", cardId: "cowboy-lasso-1", target: 0}), {type: "end"});
  assert.equal(wizardTurn.active, "wizard");
  assert.ok(legalActions(wizardTurn).some((a) => a.type === "cover" && a.slot === 0));
});

test("CARD-COWBOY-LASSO-09: a stunned Wizard at 4 orbs hits a Sheriff back to 1 orb", () => {
  const state = position([troop("cowboy-sheriff")], [troop("wizard-wizard", 4, {stunned: true})]);
  assert.equal(act(state, {type: "attack", slot: 0, target: 0}).sides.cowboy.board[0].health, 1);
});

test("CARD-COWBOY-LASSO-10: a stunned Bone Wall still guards the Skeleton beside it", () => {
  const state = position([troop("cowboy-sheriff")], [troop("wizard-skeleton"), troop("wizard-bone-wall", 4, {stunned: true})]);
  assert.deepEqual(attacks(state), ["0>1"]);
});

test("CARD-COWBOY-LASSO-11: after a Lasso, no other spell, gear or location may be played that turn", () => {
  const state = position([troop("cowboy-sheriff")], [troop("wizard-wizard"), troop("wizard-skeleton")]);
  state.sides.cowboy.hand = ["cowboy-lasso-1", "cowboy-deadeye-1", "cowboy-six-shooter-1", "cowboy-sheriffs-office-1"];
  assert.deepEqual([...new Set(legalActions(state).map((a) => a.type))].filter((t) => ["spell", "gear", "location"].includes(t)).sort(), ["gear", "location", "spell"]);
  const after = act(state, {type: "spell", cardId: "cowboy-lasso-1", target: 0});
  assert.equal(legalActions(after).some((a) => ["spell", "gear", "location"].includes(a.type)), false);
});

test("CARD-COWBOY-LASSO-12: after a Lasso, a Sheriff in hand can still be summoned", () => {
  const state = lassoed();
  state.sides.cowboy.hand.push("cowboy-sheriff-2");
  const after = act(state, {type: "spell", cardId: "cowboy-lasso-1", target: 0});
  assert.deepEqual(legalActions(after).filter((a) => a.type === "summon"), [{type: "summon", cardId: "cowboy-sheriff-2", tributes: []}]);
});

test("CARD-COWBOY-LASSO-13: a Lasso cast emits one spell event with stunned true and the target's unchanged orbs", () => {
  const applied = applyAction(lassoed(), {type: "spell", cardId: "cowboy-lasso-1", target: 0});
  assert.deepEqual(applied.events, [{type: "spell", side: "cowboy", cardId: "cowboy-lasso-1", target: "wizard-wizard-1", left: 4, stunned: true}]);
});

test("CARD-COWBOY-LASSO-14: the log line for a Cowboy Lasso on a Wizard", () => {
  const [event] = applyAction(lassoed(), {type: "spell", cardId: "cowboy-lasso-1", target: 0}).events;
  assert.equal(presentEvent(event), "The Cowboys' Lasso hit Wizard: stunned for its next turn.");
});

test("CARD-COWBOY-LASSO-15: the even-match Cowboy deck holds 1 Lasso", () => {
  assert.equal(DECKS.cowboy["cowboy-lasso"], 1);
});

test("CARD-COWBOY-LASSO-16: winning The Bone Fence pays 1 Lasso, swapped into the deck for 1 Deadeye", () => {
  const before = saveAt({wins: 2});
  const {save, earned} = settle(before, "trail", true);
  assert.ok(earned.cards.some(([type, count]) => type === "cowboy-lasso" && count === 1));
  assert.equal(save.collection["cowboy-lasso"], (before.collection["cowboy-lasso"] ?? 0) + 1);
  assert.equal(save.deck["cowboy-lasso"], (before.deck["cowboy-lasso"] ?? 0) + 1);
  assert.equal(save.deck["cowboy-deadeye"], before.deck["cowboy-deadeye"] - 1);
});

test("CARD-COWBOY-LASSO-17: 3 Lassos in the deck and a fourth in the side deck is a deck problem", () => {
  const save = ownsAll(saveAt(), "cowboy-lasso", 4);
  assert.deepEqual(deckProblems(save, {"cowboy-sheriff": 13, "cowboy-lasso": 3}), []);
  assert.ok(deckProblems(save, {"cowboy-sheriff": 13, "cowboy-lasso": 3}, {"cowboy-lasso": 1}).length > 0);
});
