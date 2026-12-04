import assert from "node:assert/strict";
import test from "node:test";
import {attacksFor, chargeLeft, equippedAttacksFor} from "../../src/game/showdown/attack-moves.js";
import {EVENTS, viewFor} from "../../src/game/showdown/contract.js";
import {presentAttackForecast, presentEvent} from "../../src/game/showdown/presenter.js";
import {applyAction, createShowdown, legalActions} from "../../src/game/showdown/rules.js";
import {ATTACK_CHARGE_SEED, attackChargeDuel, createAttackLoadouts} from "../../src/match/showdown-attack-charge.js";
import {createShowdownSession} from "../../src/match/showdown-session.js";
import {presentationBeats} from "../../src/ui/showdown-3d/event-positions.js";
import {attackPreviews} from "../../src/ui/showdown-3d/attack-preview.js";

const attack = (state, move, slot = 0) => legalActions(state).find(action =>
  action.type === "attack" && action.slot === slot && action.move === move);
const end = state => applyAction(state, {type: "end"}).state;
const further = state => end(end(state));

function wizardDuel(attackCharges = true, attackLoadouts) {
  return createShowdown(0, {first: "wizard", attackCharges, attackLoadouts, opening: {
    wizard: [{type: "wizard-wizard"}, {type: "wizard-wizard"}],
    cowboy: [{type: "cowboy-sheriff", health: 8}],
  }});
}

test("equipped attacks charge on own turns, and only the acting troop spends its charge", () => {
  const first = wizardDuel();
  assert.equal(attack(first, undefined), undefined);
  const turnThree = further(first);
  assert.ok(attack(turnThree, undefined));
  assert.ok(attack(turnThree, "scarlet"));
  assert.equal(attack(turnThree, "astral"), undefined);
  const turnFive = further(turnThree);
  const astral = attack(turnFive, "astral");
  assert.ok(astral);
  const {state: spent} = applyAction(turnFive, astral);
  assert.equal(attack(spent, undefined), undefined);
  assert.ok(attack(spent, "astral", 1));
  const next = further(spent);
  assert.ok(attack(next, undefined));
  assert.ok(attack(next, "scarlet"));
  assert.equal(attack(next, "astral"), undefined);
  assert.equal(chargeLeft(next.turn, next.sides.wizard.board[0], attacksFor("wizard-wizard").find(move => move.id === "astral")), 1);
  assert.ok(attack(further(next), "astral"));
});

test("only three equipped moves are legal and the equipped two-turn moves share their charge", () => {
  const type = "wizard-wizard";
  const loadout = {[type]: ["astral", "tempest", "dry-bones", "tempest", "last-call"]};
  const state = further(further(wizardDuel(true, loadout)));
  assert.deepEqual(equippedAttacksFor(`${type}-0`, state.attackLoadouts).map(move => move.id), ["attack", "astral", "tempest"]);
  loadout[type].length = 0; // A running trial keeps the loadout it started with.
  assert.ok(attack(state, "tempest"));
  assert.equal(attack(state, "scarlet"), undefined);
  assert.throws(() => applyAction(state, {type: "attack", slot: 0, target: 0, move: "scarlet"}), /illegal action/);
  const {state: used} = applyAction(state, attack(state, "astral"));
  const next = further(used);
  assert.equal(attack(next, "tempest"), undefined);
  assert.ok(attack(next, "tempest", 1));
  assert.ok(attack(further(next), "tempest"));
});

test("trial loadouts persist per card and apply to the selected seat", () => {
  const saved = new Map();
  const storage = {getItem: key => saved.get(key) ?? null, setItem: (key, value) => saved.set(key, value)};
  const loadouts = createAttackLoadouts(storage);
  assert.deepEqual(equippedAttacksFor("wizard-wizard", loadouts.get()).map(move => move.id), ["attack", "scarlet", "astral"]);
  loadouts.set("wizard-wizard", ["scarlet", "tempest", "tempest"]);
  loadouts.set("cowboy-billy", []);
  const restored = createAttackLoadouts(storage).get();
  const wizard = attackChargeDuel("wizard", restored).options.attackLoadouts;
  assert.deepEqual(equippedAttacksFor("wizard-wizard", wizard).map(move => move.id), ["attack", "scarlet", "tempest"]);
  assert.deepEqual(equippedAttacksFor("cowboy-billy", wizard).map(move => move.id), ["attack", "boot-trick", "canteen-shootout"]);
  const cowboy = attackChargeDuel("cowboy", restored).options.attackLoadouts;
  assert.deepEqual(equippedAttacksFor("cowboy-billy", cowboy).map(move => move.id), ["attack"]);
});

test("a charged forecast matches bonus damage and the chosen named animation", () => {
  const before = further(further(wizardDuel()));
  const view = viewFor(before, "wizard");
  const standard = presentAttackForecast(view, 0, 0);
  const power = presentAttackForecast(view, 0, 0, "astral");
  assert.match(standard.text, /Survives on 6/);
  assert.match(power.text, /Survives on 5/);
  const {state: after, events} = applyAction(before, attack(before, "astral"));
  assert.equal(after.sides.cowboy.board[0].health, 5);
  assert.equal(after.sides.wizard.board[0].health, 3);
  assert.deepEqual(Object.keys(events[0]).sort(), ["type", ...EVENTS.attack.fields, ...EVENTS.attack.optionalFields].sort());
  assert.match(presentEvent(events[0]), /Astral Verdict/);
  const [beat] = presentationBeats([{before: view, after: viewFor(after, "wizard"), events}], {match: true});
  assert.equal(beat.kind, "spell-study");
  assert.equal(beat.spellStudy, "astral");
});

test("one-turn charges start on arrival and status or protection can block charged moves", () => {
  const state = further(further(wizardDuel()));
  const caster = state.sides.wizard.board[0];
  caster.arrived = state.turn;
  caster.ready = true;
  assert.ok(attack(state, undefined));
  assert.equal(attack(state, "scarlet"), undefined);
  const charged = further(state);
  assert.ok(attack(charged, "scarlet"));
  charged.sides.cowboy.board[0].cover = true;
  assert.ok(attack(charged, undefined));
  assert.equal(attack(charged, "scarlet"), undefined);
  charged.sides.wizard.board[0].stunned = true;
  assert.equal(attack(charged, undefined), undefined);
  assert.ok(legalActions(charged).some(action => action.type === "cover" && action.slot === 0));
});

test("a trap cancels a charged attack after spending its charge and action", () => {
  const deal = createShowdown(0, {first: "cowboy", attackCharges: true, opening: {
    cowboy: [{type: "cowboy-billy"}], wizard: [{type: "wizard-skeleton"}],
  }});
  const state = further(further(deal));
  state.sides.wizard.traps = ["wizard-hex-1"];
  const {state: next, events} = applyAction(state, attack(state, "canteen-shootout"));
  assert.deepEqual(events.map(event => event.type), ["trap"]);
  assert.equal(next.sides.wizard.board[0].health, 3);
  assert.equal(next.sides.cowboy.board[0].attacked, true);
  assert.equal(attack(further(next), "canteen-shootout"), undefined);
  assert.ok(attack(further(further(next)), "canteen-shootout"));
});

test("Buffalo Stampede needs its rider and a clean Sweep across a full line", () => {
  const deal = createShowdown(0, {first: "cowboy", attackCharges: true, opening: {
    cowboy: [{type: "cowboy-gatling-crew"}, {type: "cowboy-mounted-billy"}],
    wizard: [{type: "wizard-wizard", health: 5}, {type: "wizard-skeleton"}, {type: "wizard-headless-horseman"}],
  }});
  const before = further(further(deal));
  const {state: after, events} = applyAction(before, attack(before, "buffalo-stampede"));
  const beats = presentationBeats([{before: viewFor(before, "cowboy"), after: viewFor(after, "cowboy"), events}], {match: true});
  assert.equal(beats[0].kind, "buffalo-stampede");
  assert.equal(beats[0].targets.length, 3);
  before.sides.cowboy.board[1] = null;
  assert.equal(attack(before, "buffalo-stampede"), undefined);
});

test("normal Showdown retains its single attack, and both trial seats open on a legal standard attack", () => {
  const state = further(further(wizardDuel(false)));
  assert.equal(state.attackCharges, undefined);
  assert.equal(legalActions(state).filter(action => action.type === "attack").length, 2);
  const {events} = applyAction(state, attack(state, undefined));
  assert.equal(Object.hasOwn(events[0], "move"), false);
  for (const seat of ["cowboy", "wizard"]) {
    const duel = attackChargeDuel(seat);
    const session = createShowdownSession({duel, seat, seed: ATTACK_CHARGE_SEED});
    assert.equal(session.view().turn, 2);
    assert.equal(session.view().viewer, seat);
    assert.ok(session.legal().some(action => action.type === "attack" && action.move === undefined));
    assert.ok(!session.legal().some(action => action.move));
    session.act({type: "end"});
    assert.ok(session.legal().some(action => action.move === (seat === "cowboy" ? "last-call" : "scarlet")));
    session.act({type: "end"});
    assert.ok(session.legal().some(action => action.move === (seat === "cowboy" ? "canteen-shootout" : "astral")));
  }
});

test("every named charge has an existing Character Book replay", () => {
  for (const id of ["cowboy-sheriff", "cowboy-billy", "cowboy-ranger", "cowboy-gatling-crew", "wizard-wizard"]) {
    const previews = new Map(attackPreviews(id));
    for (const move of attacksFor(id).slice(1)) assert.equal(previews.get(move.id), move.label, move.id);
  }
});
