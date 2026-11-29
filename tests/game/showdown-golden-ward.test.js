// Golden Ward: one cast wards every friendly troop on the board; a ward takes 1 off the next
// positive hit and breaks; unused wards expire as the caster's next turn begins.
import test from "node:test";
import assert from "node:assert/strict";
import {EFFECTS, TYPES} from "../../src/game/showdown/cards.js";
import {presentAttackForecast, presentEvent} from "../../src/game/showdown/presenter.js";
import {applyAction, attackOutcome, createShowdown, forecastAttack, legalActions, playTurn, viewFor} from "../../src/game/showdown/rules.js";

const WARD = "wizard-golden-ward-1";
const troop = (type, health = TYPES[type].health, extra = {}) => ({cardId: `${type}-1`, health, attacked: false, stunned: false, cover: false, gear: [], arrived: 0, ...extra});
const warded = (type, health, extra = {}) => troop(type, health, {ward: 1, ...extra});
// Turn 4, `active` to act, nothing spent, boards as given, empty hands.
function position(cowboy, wizard, active = "cowboy") {
  const state = createShowdown(690);
  Object.assign(state, {turn: 4, active});
  for (const side of ["cowboy", "wizard"]) state.sides[side].hand = [];
  state.sides.cowboy.board = [...cowboy, null, null, null].slice(0, 3);
  state.sides.wizard.board = [...wizard, null, null, null].slice(0, 3);
  return state;
}
const types = (events) => events.map((event) => event.type);
const wards = (board) => board.map((t) => t && (t.ward ?? 0));

test("Golden Ward is a Rare Wizard spell printed with its exact rule, appended after the older cards", () => {
  const {side, name, kind, rarity, effect} = TYPES["wizard-golden-ward"];
  assert.deepEqual({side, name, kind, rarity, effect}, {side: "wizard", name: "Golden Ward", kind: "spell", rarity: "rare", effect: "ward"});
  assert.equal(EFFECTS.ward.text, "Each friendly troop currently on the board prevents the next 1 damage it would take. Unused wards expire at the start of your next turn.");
  assert.equal(Object.keys(TYPES).at(-1), "wizard-golden-ward");
  assert.equal(TYPES["wizard-bone-armor"].effect, "bonearmor", "Bone Armor stays its own +2-orb gear card");
});

test("casting needs a friendly troop, wards every one (cover and Ghostly too), and spends the turn's spell like any other", () => {
  const empty = position([troop("cowboy-sheriff")], [], "wizard");
  empty.sides.wizard.hand = [WARD];
  assert.ok(!legalActions(empty).some((a) => a.cardId === WARD), "no friendly troop: no cast");

  const state = position([troop("cowboy-sheriff")], [troop("wizard-skeleton", 3, {cover: true, attacked: true}), troop("wizard-lantern-wraith"), troop("wizard-skeleton", 1)], "wizard");
  state.sides.wizard.hand = [WARD, "wizard-singularity-1", "wizard-bone-armor-1"];
  assert.deepEqual(legalActions(state).filter((a) => a.cardId === WARD), [{type: "spell", cardId: WARD}]);
  const {state: after, events} = applyAction(state, {type: "spell", cardId: WARD});
  assert.deepEqual(wards(after.sides.wizard.board), [1, 1, 1]);
  assert.deepEqual(events.map((e) => [e.type, e.target]), [["ward", "wizard-skeleton-1"], ["ward", "wizard-lantern-wraith-1"], ["ward", "wizard-skeleton-1"]]);
  assert.deepEqual(wards(after.sides.cowboy.board), [0, null, null], "the other side is not warded");
  assert.deepEqual(after.sides.wizard.board.map((t) => t.health), [3, 4, 1], "casting deals no damage");
  assert.ok(after.sides.wizard.discard.includes(WARD) && !after.sides.wizard.hand.includes(WARD));
  assert.ok(!legalActions(after).some((a) => ["spell", "gear", "location"].includes(a.type)), "one spell, gear or location a turn");
  assert.match(presentEvent(events[0]), /^The Wizards' Golden Ward warded Skeleton\.$/);
});

test("a recast refreshes to one charge, and troops arriving after the cast start unwarded", () => {
  const state = position([troop("cowboy-sheriff")], [warded("wizard-skeleton")], "wizard");
  state.sides.wizard.hand = [WARD, "wizard-skeleton-2"];
  const cast = applyAction(state, {type: "spell", cardId: WARD}).state;
  assert.deepEqual(wards(cast.sides.wizard.board), [1, null, null]);
  const summoned = applyAction(cast, {type: "summon", cardId: "wizard-skeleton-2", tributes: []}).state;
  assert.deepEqual(wards(summoned.sides.wizard.board), [1, 0, null]);
});

test("a warded 2-orb troop: a 3-attack hit breaks the ward and defeats it with no overflow; a 4-attack hit sends 1 to the Base", () => {
  const three = position([troop("cowboy-mounted-billy")], [warded("wizard-skeleton", 2)]);
  assert.deepEqual(attackOutcome(three, 0, 0), {baseDamage: 0, targetLeft: 0, attackerLeft: 5});
  const struck = applyAction(three, {type: "attack", slot: 0, target: 0});
  assert.deepEqual(types(struck.events), ["attack", "wardbreak"]);
  assert.deepEqual([struck.state.sides.wizard.board[0], struck.state.sides.wizard.base], [null, 5]);

  const four = position([troop("cowboy-mounted-billy", 5, {gear: ["cowboy-six-shooter-1"]})], [warded("wizard-skeleton", 2)]);
  assert.deepEqual(attackOutcome(four, 0, 0), {baseDamage: 1, targetLeft: 0, attackerLeft: 5});
  assert.equal(applyAction(four, {type: "attack", slot: 0, target: 0}).state.sides.wizard.base, 4);
  // The same hits without a ward, as before the card existed.
  assert.deepEqual(attackOutcome(position([troop("cowboy-mounted-billy")], [troop("wizard-skeleton", 2)]), 0, 0), {baseDamage: 1, targetLeft: 0, attackerLeft: 5});
});

test("two 1-damage hits: the first breaks the ward, the second takes an orb", () => {
  let state = position([troop("cowboy-sheriff"), troop("cowboy-sheriff")], [warded("wizard-bone-wall", 4)]);
  state.sides.cowboy.board[1].cardId = "cowboy-sheriff-2";
  const first = applyAction(state, {type: "attack", slot: 0, target: 0});
  assert.deepEqual([first.state.sides.wizard.board[0].health, first.state.sides.wizard.board[0].ward], [4, undefined]);
  assert.deepEqual(first.events.at(-1), {type: "wardbreak", side: "wizard", cardId: "wizard-bone-wall-1"});
  state = applyAction(first.state, {type: "attack", slot: 1, target: 0}).state;
  assert.equal(state.sides.wizard.board[0].health, 3);
});

test("Hellfire, after its usual targeting, takes an orb only from the unwarded troop", () => {
  const state = position([warded("cowboy-sheriff"), warded("cowboy-outrider"), troop("cowboy-billy")], [], "wizard");
  state.sides.wizard.hand = ["wizard-hellfire-1"];
  const {state: after, events} = applyAction(state, {type: "spell", cardId: "wizard-hellfire-1"});
  assert.deepEqual(after.sides.cowboy.board.map((t) => t.health), [3, 3, 3]);
  assert.deepEqual(wards(after.sides.cowboy.board), [0, 0, 0]);
  assert.deepEqual(types(events), ["spell", "wardbreak", "spell", "wardbreak", "spell"]);
  // Even Fight: Hellfire passes over a troop in cover, so that troop keeps its ward.
  const even = position([warded("cowboy-sheriff", 3, {cover: true}), warded("cowboy-outrider")], [], "wizard");
  even.evenFight = true;
  even.sides.wizard.hand = ["wizard-hellfire-1"];
  const passed = applyAction(even, {type: "spell", cardId: "wizard-hellfire-1"}).state;
  assert.deepEqual([wards(passed.sides.cowboy.board), passed.sides.cowboy.board.map((t) => t && t.health)], [[1, 0, null], [3, 3, null]]);
});

test("a single-target spell is stopped by a ward; a stun leaves the ward alone", () => {
  const shot = position([], [warded("wizard-skeleton", 1)]);
  shot.sides.cowboy.hand = ["cowboy-deadeye-1"];
  const {state: after, events} = applyAction(shot, {type: "spell", cardId: "cowboy-deadeye-1", target: 0});
  assert.deepEqual([after.sides.wizard.board[0].health, after.sides.wizard.board[0].ward], [1, undefined]);
  assert.match(presentEvent(events.at(-1)), /^The Wizards' Skeleton's ward stopped 1 damage and broke\.$/);
  const lasso = position([], [warded("wizard-skeleton")]);
  lasso.sides.cowboy.hand = ["cowboy-lasso-1"];
  const tied = applyAction(lasso, {type: "spell", cardId: "cowboy-lasso-1", target: 0}).state.sides.wizard.board[0];
  assert.deepEqual([tied.stunned, tied.ward], [true, 1]);
});

test("a troop saved by its ward hits back, and a ward leaves a troop hit back on the orbs it had", () => {
  const state = position([troop("cowboy-sheriff")], [warded("wizard-skeleton", 1)]);
  assert.deepEqual(attackOutcome(state, 0, 0), {baseDamage: 0, targetLeft: 1, attackerLeft: 2});
  assert.deepEqual(applyAction(state, {type: "attack", slot: 0, target: 0}).state.sides.cowboy.board[0].health, 2);
  // The caster's own warded troop attacks: the 1-orb hit back only breaks its ward.
  const own = position([troop("cowboy-sheriff")], [warded("wizard-skeleton", 3)], "wizard");
  const {state: after, events} = applyAction(own, {type: "attack", slot: 0, target: 0});
  assert.deepEqual([after.sides.wizard.board[0].health, after.sides.wizard.board[0].ward, after.sides.cowboy.board[0].health], [3, undefined, 2]);
  assert.deepEqual(types(events), ["attack", "wardbreak"]);
  assert.equal(presentAttackForecast(viewFor(own, "wizard"), 0, 0).text, "Survives on 2 and hits back: yours stays on 3. Ward on your Skeleton stops 1.");
});

test("a Bear Trap spends the attacker's ward first, then the fight resolves without it", () => {
  const state = position([troop("cowboy-sheriff")], [warded("wizard-skeleton", 2)], "wizard");
  state.sides.cowboy.traps = ["cowboy-bear-trap-1"];
  const {state: after, events} = applyAction(state, {type: "attack", slot: 0, target: 0});
  assert.deepEqual(types(events), ["trap", "wardbreak", "attack"]);
  assert.deepEqual([events[0].left, events[0].stopped], [1, false]);
  // The Sheriff survives on 2 and its full hit back defeats the now unwarded Skeleton.
  assert.deepEqual([after.sides.wizard.board[0], after.sides.cowboy.board[0].health], [null, 2]);
});

test("Last Stand and Sweep each break a ward instead of taking an orb", () => {
  const stand = position([troop("cowboy-dynamiter")], [warded("wizard-wizard")], "wizard");
  const {state: stood, events} = applyAction(stand, {type: "attack", slot: 0, target: 0});
  assert.deepEqual(types(events), ["attack", "laststand", "wardbreak"]);
  assert.deepEqual([stood.sides.wizard.board[0].health, events[1].left], [4, 4]);

  const sweep = position([troop("cowboy-gatling-crew")], [troop("wizard-bone-wall"), warded("wizard-skeleton"), troop("wizard-skeleton")]);
  sweep.sides.wizard.board[2].cardId = "wizard-skeleton-2";
  const swept = applyAction(sweep, {type: "attack", slot: 0, target: 0});
  assert.deepEqual(types(swept.events), ["attack", "sweep", "wardbreak"]);
  assert.deepEqual(swept.state.sides.wizard.board.map((t) => t && t.health), [null, 3, 2]);
});

test("no hit, a stun, a tribute and a Base strike leave wards alone", () => {
  // A troop in cover does not hit back, so the warded attacker keeps its ward.
  const covered = position([troop("cowboy-covered-wagon", 4, {cover: true})], [warded("wizard-wizard")], "wizard");
  assert.equal(applyAction(covered, {type: "attack", slot: 0, target: 0}).state.sides.wizard.board[0].ward, 1);
  // Riding past standing troops strikes the Base only.
  const ride = position([troop("cowboy-mounted-billy")], [warded("wizard-skeleton")]);
  const rode = applyAction(ride, {type: "attack", slot: 0, target: "base"}).state;
  assert.deepEqual([rode.sides.wizard.base, rode.sides.wizard.board[0].ward], [4, 1]);
});

test("an unused ward lasts through the other side's turn and fades as the caster's turn begins; its slot passes nothing on", () => {
  let state = position([troop("cowboy-sheriff")], [troop("wizard-skeleton"), troop("wizard-skeleton")], "wizard");
  state.sides.wizard.board[1].cardId = "wizard-skeleton-2";
  state.sides.wizard.hand = [WARD, "wizard-wizard-1"];
  state = applyAction(state, {type: "spell", cardId: WARD}).state;
  // A tribute takes the slot-0 Skeleton and its ward off the board; the Wizard arrives there unwarded
  // and raises that Skeleton unwarded too.
  const paid = applyAction(state, {type: "summon", cardId: "wizard-wizard-1", tributes: [0]});
  state = paid.state;
  assert.deepEqual(types(paid.events), ["tribute", "summon", "raise"]);
  assert.deepEqual(state.sides.wizard.board.map((t) => [t.cardId, t.ward ?? 0]), [["wizard-wizard-1", 0], ["wizard-skeleton-2", 1], ["wizard-skeleton-1", 0]]);
  state = applyAction(state, {type: "end"}).state;
  assert.equal(state.sides.wizard.board[1].ward, 1, "the ward lasts through the Cowboy turn");
  const turn = applyAction(state, {type: "end"});
  assert.deepEqual(types(turn.events).slice(0, 3), ["turn", "wardfade", "draw"]);
  assert.deepEqual(turn.events[1], {type: "wardfade", side: "wizard", cardId: "wizard-skeleton-2"});
  assert.deepEqual(wards(turn.state.sides.wizard.board), [0, 0, 0]);
  assert.match(presentEvent(turn.events[1]), /^The Wizards' Skeleton's unused ward faded\.$/);
});

test("a forecast counts the ward but never spends it or shows a hidden trap", () => {
  const state = position([troop("cowboy-mounted-billy")], [warded("wizard-skeleton", 2), warded("wizard-skeleton")]);
  state.sides.wizard.board[1].cardId = "wizard-skeleton-2";
  state.sides.wizard.traps = ["wizard-hex-1"];
  const view = viewFor(state, "cowboy");
  const {events, defendingBoard} = forecastAttack(view, 0, 0);
  assert.deepEqual(types(events), ["attack", "wardbreak"]);
  assert.equal(defendingBoard[0], null);
  assert.deepEqual([wards(view.sides.wizard.board), wards(state.sides.wizard.board)], [[1, 1, null], [1, 1, null]]);
  assert.equal(presentAttackForecast(view, 0, 0).text, "Without trap effects: Defeated. Ward on Skeleton stops 1.");
  assert.deepEqual(state.sides.wizard.traps, ["wizard-hex-1"]);
  // Without traps, the forecast board is exactly what the attack does.
  for (const target of [0, 1]) {
    const open = structuredClone(state);
    open.sides.wizard.traps = [];
    assert.deepEqual(forecastAttack(viewFor(open, "cowboy"), 0, target).defendingBoard, applyAction(open, {type: "attack", slot: 0, target}).state.sides.wizard.board);
  }
});

test("states and games without a ward field play as they did before the card", () => {
  const old = position([troop("cowboy-sheriff")], [troop("wizard-wizard")]);
  for (const t of old.sides.wizard.board.concat(old.sides.cowboy.board)) if (t) assert.ok(!("ward" in t));
  assert.deepEqual(attackOutcome(old, 0, 0), {baseDamage: 0, targetLeft: 3, attackerLeft: 1});
  // The default decks hold no Golden Ward, so seeded bot games never ward anything.
  for (const seed of [1, 2, 3]) {
    let state = createShowdown(seed);
    for (let turn = 0; !state.result && turn < 200; turn++) {
      const played = playTurn(state, 2);
      assert.ok(!played.events.some((e) => e.type.startsWith("ward")), `seed ${seed}`);
      state = played.state;
    }
    assert.ok(!JSON.stringify(state).includes('"ward"'), `seed ${seed}`);
  }
});
