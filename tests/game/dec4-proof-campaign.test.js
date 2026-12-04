// Exact assertions for the December 4 proof-campaign rows of four Cowboy card checklists
// (.kiro/specs/card-cowboy-billy, -sheriff, -sheriffs-office and -six-shooter, tasks.md) that no
// existing test asserts exactly. Rows whose exact assertion already exists cite
// tests/game/card-ears-catalog-proofs.test.js instead. Each literal title cites only the CARD-*
// clauses its own assertions prove in full, so scripts/trace.mjs can link them. Expected values come
// from the clauses in requirements.md, not from the engine's code.
import test from "node:test";
import assert from "node:assert/strict";
import {TYPES, cardOf} from "../../src/game/showdown/cards.js";
import {applyAction, canAttack, createShowdown, legalActions} from "../../src/game/showdown/rules.js";
import {RIVALS, choose, deckProblems, migrate, newSave, openPack, owned, pool, settle} from "../../src/game/showdown/progress.js";
import {TRAIL} from "../../src/game/showdown/trail.js";
import {saveAt} from "../../prototypes/showdown/trail-sim.mjs";

// A troop that has stood on its board since before this turn, unhurt, so it may act now.
const troop = (cardId, extra = {}) => ({cardId, health: cardOf(cardId).health, attacked: false, stunned: false, cover: false, gear: [], arrived: 0, ...extra});

// Turn 4 with `active` to move and nothing played yet. Hands, graveyards and traps start empty.
function position(cowboy, wizard, active = "cowboy") {
  const state = createShowdown(690);
  Object.assign(state, {turn: 4, active});
  for (const side of ["cowboy", "wizard"]) Object.assign(state.sides[side], {hand: [], discard: [], traps: []});
  state.sides.cowboy.board = [...cowboy, null, null, null].slice(0, 3);
  state.sides.wizard.board = [...wizard, null, null, null].slice(0, 3);
  return state;
}
const act = (state, action) => applyAction(state, action).state;
const listed = (state, type) => legalActions(state).filter((action) => action.type === type);
const win = (save, id) => settle(save, id, true);

// One career played through progress.js: the six Trail wins, each taking the first card offered, then
// the four rivals in order, opening every pack as it is earned. From the Trail's end and from each
// rival win, a side branch of nine even-match wins does the same. Every offer and every pack is
// recorded with the rivals beaten when it was drawn and both pools it can come from.
let walked = null;
function career() {
  if (walked) return walked;
  const saves = [newSave()];
  const seen = [];
  const note = (save, kind, cards) => seen.push({kind, rivals: [...save.rivals], cards, pools: [pool(save), pool(save, {met: true})]});
  const won = (save, id) => {
    const next = win(save, id).save;
    note(next, "offer", next.offer ?? []);
    const kept = next.offer ? choose(next, next.offer[0]) : next;
    saves.push(next, kept);
    return kept;
  };
  const unpack = (save) => {
    while (save.packs > 0) {
      const opened = openPack(save);
      note(save, "pack", opened.cards);
      save = opened.save;
      saves.push(save);
    }
    return save;
  };
  let save = saves[0];
  for (let duel = 0; duel < TRAIL.length; duel++) save = unpack(won(save, "trail"));
  const stops = [save];
  for (const rival of RIVALS) {
    save = unpack(won(save, `rival:${rival.id}`));
    stops.push(save);
  }
  for (const stop of stops) {
    let branch = stop;
    for (let wins = 0; wins < 9; wins++) branch = unpack(won(branch, "open"));
  }
  walked = {saves, seen};
  return walked;
}
const holds = ({cards, pools}, type) => [cards, ...pools].some((list) => list.includes(type));
const label = ({kind, rivals}) => `${kind} with rivals beaten: [${rivals.join(", ")}]`;
// The career's records from before `rival` was beaten. They must include a real offer, a pack with
// cards and a non-empty pool, so an exclusion checked on them is never vacuous.
function before(rival) {
  const records = career().seen.filter(({rivals}) => !rivals.includes(rival));
  assert.ok(records.some(({kind, cards}) => kind === "offer" && cards.length === 2), `an offer before ${rival}`);
  assert.ok(records.some(({kind, cards}) => kind === "pack" && cards.length > 0), `a pack before ${rival}`);
  assert.ok(records[0].pools[0].length > 0, `a non-empty pool before ${rival}`);
  return records;
}

// ---------------------------------------------------------------- Billy

test("CARD-COWBOY-BILLY-02: with 0, 1 and 3 own troops a Billy in hand gives 0, 1 and 3 summons, each paying one troop", () => {
  const billy = "cowboy-billy-1";
  const summons = (cowboy) => {
    const state = position(cowboy, []);
    state.sides.cowboy.hand = [billy];
    return listed(state, "summon");
  };
  const none = summons([]);
  const one = summons([null, troop("cowboy-sheriff-1"), null]);
  const three = summons([troop("cowboy-sheriff-1"), troop("cowboy-sheriff-2"), troop("cowboy-sheriff-3")]);
  assert.deepEqual([none.length, one.length, three.length], [0, 1, 3]);
  assert.deepEqual(one, [{type: "summon", cardId: billy, tributes: [1]}]);
  assert.deepEqual(three, [0, 1, 2].map((slot) => ({type: "summon", cardId: billy, tributes: [slot]})));
});

test("CARD-COWBOY-BILLY-12: Billy is owned in any number, and no pool, offer or pack card in a whole career is Billy", () => {
  const {saves, seen} = career();
  for (const save of saves) assert.equal(owned(save, "cowboy-billy"), Infinity);
  assert.deepEqual(deckProblems(newSave(), {"cowboy-billy": 16}, {"cowboy-billy": 4}), []);
  assert.ok(seen.some(({kind, cards}) => kind === "offer" && cards.length === 2) && seen.some(({kind, cards}) => kind === "pack" && cards.length > 0));
  for (const record of seen) assert.equal(holds(record, "cowboy-billy"), false, label(record));
});

// ---------------------------------------------------------------- Sheriff

test("CARD-COWBOY-SHERIFF-02: a Sheriff in hand with a free slot gives exactly one summon, paying no tribute", () => {
  for (const cowboy of [[], [troop("cowboy-billy-1")], [troop("cowboy-billy-1"), troop("cowboy-sheriff-1")]]) {
    const state = position(cowboy, []);
    state.sides.cowboy.hand = ["cowboy-sheriff-2"];
    assert.deepEqual(legalActions(state).filter((a) => a.type === "summon"), [{type: "summon", cardId: "cowboy-sheriff-2", tributes: []}]);
  }
});

test("CARD-COWBOY-SHERIFF-04: a Sheriff summoned from the hand cannot attack on its arrival turn and can from the next turn", () => {
  const state = position([troop("cowboy-sheriff-1")], [troop("wizard-skeleton-1")]);
  state.sides.cowboy.hand = ["cowboy-sheriff-2"];
  const arrived = act(state, {type: "summon", cardId: "cowboy-sheriff-2", tributes: []});
  const sheriff = (at) => at.sides.cowboy.board[1];
  assert.deepEqual([sheriff(arrived).cardId, sheriff(arrived).arrived], ["cowboy-sheriff-2", 4]);
  assert.equal(canAttack(arrived, sheriff(arrived)), false);
  assert.ok(!legalActions(arrived).some((a) => a.type === "attack" && a.slot === 1));
  const wizardTurn = act(arrived, {type: "end"});
  assert.equal(wizardTurn.turn, 5);
  assert.equal(canAttack(wizardTurn, sheriff(wizardTurn)), true);
  const ownTurn = act(wizardTurn, {type: "end"});
  assert.equal(ownTurn.turn, 6);
  assert.equal(canAttack(ownTurn, sheriff(ownTurn)), true);
  assert.ok(legalActions(ownTurn).some((a) => a.type === "attack" && a.slot === 1 && a.target === 0));
});

test("CARD-COWBOY-SHERIFF-08: a Sheriff paid for any one-tribute Cowboy troop goes to the discard in a tribute event before that troop arrives", () => {
  const oneTribute = Object.keys(TYPES).filter((type) => TYPES[type].side === "cowboy" && TYPES[type].kind === "troop" && [5, 6].includes(TYPES[type].stars));
  // Every 5-star or 6-star Cowboy troop has 5 stars: no Cowboy troop has 6.
  assert.deepEqual(oneTribute.map((type) => [type, TYPES[type].stars]), [["cowboy-billy", 5], ["cowboy-captured-dragon", 5], ["cowboy-ranger", 5]]);
  for (const type of oneTribute) {
    const cardId = `${type}-1`;
    const state = position([troop("cowboy-sheriff-1"), troop("cowboy-sheriff-2"), troop("cowboy-sheriff-3")], []);
    state.sides.cowboy.hand = [cardId];
    const {state: after, events} = applyAction(state, {type: "summon", cardId, tributes: [0]});
    assert.deepEqual(after.sides.cowboy.discard, ["cowboy-sheriff-1"], type);
    assert.deepEqual(events.slice(0, 2), [{type: "tribute", side: "cowboy", cardId: "cowboy-sheriff-1"}, {type: "summon", side: "cowboy", cardId}], type);
    // The board was full, so the new troop can only stand in the slot the Sheriff already left.
    assert.deepEqual(after.sides.cowboy.board.map((t) => t.cardId), [cardId, "cowboy-sheriff-2", "cowboy-sheriff-3"], type);
  }
});

test("CARD-COWBOY-SHERIFF-15: no pool, offer or pack card in a whole career is the Sheriff", () => {
  const {seen} = career();
  assert.ok(seen.some(({kind, cards}) => kind === "offer" && cards.length === 2) && seen.some(({kind, cards}) => kind === "pack" && cards.length > 0));
  for (const record of seen) assert.equal(holds(record, "cowboy-sheriff"), false, label(record));
});

test("CARD-COWBOY-SHERIFF-16: a save whose collection lists the Sheriff migrates to a new save", () => {
  const save = win(saveAt({rivals: 2, hunts: {"lantern-wraith": 3}}), "open").save;
  assert.deepEqual(migrate(save), save, "the save without the Sheriff entry is kept");
  assert.notDeepEqual(save, newSave());
  assert.deepEqual(migrate({...save, collection: {...save.collection, "cowboy-sheriff": 1}}), newSave());
  assert.deepEqual(migrate({...save, collection: {...save.collection, "cowboy-sheriff": 0}}), newSave());
});

// ---------------------------------------------------------------- Sheriff's Office

test("CARD-COWBOY-SHERIFFS-OFFICE-11: the first win over The Imp pays one Sheriff's Office and one pack", () => {
  assert.deepEqual(win(saveAt({rivals: 1}), "rival:imp").earned, {cards: [["cowboy-sheriffs-office", 1]], packs: 1, captured: null});
  const {save} = win(saveAt({rivals: 1}), "rival:imp");
  assert.equal(owned(save, "cowboy-sheriffs-office"), 1);
  assert.deepEqual(win(save, "rival:imp").earned, {cards: [], packs: 0, captured: null}, "a rematch pays nothing more");
});

test("CARD-COWBOY-SHERIFFS-OFFICE-12: until The Imp is beaten, no pool, offer or pack card is the Sheriff's Office", () => {
  for (const record of before("imp")) assert.equal(holds(record, "cowboy-sheriffs-office"), false, label(record));
  const beaten = career().seen.find(({rivals}) => rivals.includes("imp"));
  assert.ok(beaten.pools[0].includes("cowboy-sheriffs-office"), "the pool holds it once The Imp is beaten");
});

// ---------------------------------------------------------------- Six-Shooter

test("CARD-COWBOY-SIX-SHOOTER-02: a Six-Shooter in hand gives one gear action per occupied own slot and none on an empty board", () => {
  const gear = (cowboy) => {
    const state = position(cowboy, [troop("wizard-skeleton-1")]);
    state.sides.cowboy.hand = ["cowboy-six-shooter-1"];
    return listed(state, "gear");
  };
  assert.deepEqual(gear([troop("cowboy-sheriff-1"), null, troop("cowboy-billy-1")]), [0, 2].map((slot) => ({type: "gear", cardId: "cowboy-six-shooter-1", slot})));
  assert.deepEqual(gear([]), []);
  assert.deepEqual(gear([troop("cowboy-sheriff-1"), troop("cowboy-sheriff-2"), troop("cowboy-billy-1")]).map((a) => a.slot), [0, 1, 2]);
});

test("CARD-COWBOY-SIX-SHOOTER-08: a full Skeleton attacking a full Sheriff that carries a Six-Shooter ends on 1 orb, hit back for 2", () => {
  const armed = troop("cowboy-sheriff-1", {gear: ["cowboy-six-shooter-1"]});
  const {state, events} = applyAction(position([armed], [troop("wizard-skeleton-1")], "wizard"), {type: "attack", slot: 0, target: 0});
  assert.equal(state.sides.wizard.board[0].health, 1);
  assert.equal(state.sides.cowboy.board[0].health, 2);
  assert.equal(events.find((e) => e.type === "attack").hitBack, 2);
  // Without the gear the same exchange leaves the Skeleton on 2.
  const plain = act(position([troop("cowboy-sheriff-1")], [troop("wizard-skeleton-1")], "wizard"), {type: "attack", slot: 0, target: 0});
  assert.deepEqual([plain.sides.wizard.board[0].health, plain.sides.cowboy.board[0].health], [2, 2]);
});

test("CARD-COWBOY-SIX-SHOOTER-12: until The Stargazer is beaten, no pool, offer or pack card is the Six-Shooter", () => {
  for (const record of before("stargazer")) assert.equal(holds(record, "cowboy-six-shooter"), false, label(record));
  const beaten = career().seen.find(({rivals}) => rivals.includes("stargazer"));
  assert.ok(beaten.pools[0].includes("cowboy-six-shooter"), "the pool holds it once The Stargazer is beaten");
});
