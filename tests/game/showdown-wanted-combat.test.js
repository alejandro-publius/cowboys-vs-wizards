import test from "node:test";
import assert from "node:assert/strict";
import {applyAction, canAttack, createShowdown, legalActions} from "../../src/game/showdown/rules.js";
import {HUNTS, RIVALS, choose, deckProblems, migrate, newSave, pool, settle, trailDone} from "../../src/game/showdown/progress.js";
import {TRAIL} from "../../src/game/showdown/trail.js";

function firstWizardTurn(cowboys, ...wizards) {
  const start = createShowdown(62, {first: "cowboy", opening: {cowboy: cowboys, wizard: wizards}});
  return applyAction(start, {type: "end"}).state;
}

test("CARD-WIZARD-DRAGON-14: the Wagon's lethal hit-back still lets Sweep bury the Sheriff before the Dragon", (t) => {
  const game = firstWizardTurn([{type: "cowboy-covered-wagon"}, {type: "cowboy-sheriff", health: 1}], {type: "wizard-dragon", health: 1});
  let cowboyGraveAtDragonBurial;
  // The event stream has no burial event. Observe one insertion in the engine's working copy.
  const clone = globalThis.structuredClone;
  t.mock.method(globalThis, "structuredClone", (input) => {
    const next = clone(input);
    next.sides.wizard.discard = new Proxy(next.sides.wizard.discard, {
      set(grave, key, card) {
        if (card === "wizard-dragon-0") cowboyGraveAtDragonBurial = [...next.sides.cowboy.discard];
        return Reflect.set(grave, key, card);
      },
    });
    return next;
  }, {times: 1});

  const {events, state: after} = applyAction(game, {type: "attack", slot: 0, target: 0});
  assert.deepEqual(events, [
    {type: "attack", side: "wizard", cardId: "wizard-dragon-0", target: "cowboy-covered-wagon-0",
      covered: false, hitBack: 1, baseDamage: 0, targetLeft: 1, attackerLeft: 0},
    {type: "sweep", side: "wizard", cardId: "wizard-dragon-0", count: 1},
  ]);
  assert.deepEqual(after.sides.cowboy.board.map((troop) => troop && troop.health), [1, null, null]);
  assert.equal(after.sides.wizard.board[0], null);
  assert.deepEqual(after.sides.cowboy.discard, ["cowboy-sheriff-0"]);
  assert.deepEqual(after.sides.wizard.discard, ["wizard-dragon-0"]);
  assert.deepEqual(cowboyGraveAtDragonBurial, ["cowboy-sheriff-0"]);
});

test("CARD-WIZARD-LANTERN-WRAITH-15: Bear Trap leaves two Wraith orbs for the Sheriff's hit-back", () => {
  const game = firstWizardTurn([{type: "cowboy-sheriff"}], {type: "wizard-lantern-wraith"});
  game.sides.cowboy.traps = ["cowboy-bear-trap-1"];
  const {events, state: after} = applyAction(game, {type: "attack", slot: 0, target: 0});
  assert.equal(game.sides.wizard.board[0].health, 4);
  assert.deepEqual(events, [
    {type: "trap", side: "cowboy", cardId: "cowboy-bear-trap-1", target: "wizard-lantern-wraith-0", left: 2, stopped: false},
    {type: "attack", side: "wizard", cardId: "wizard-lantern-wraith-0", target: "cowboy-sheriff-0",
      covered: false, hitBack: 1, baseDamage: 0, targetLeft: 1, attackerLeft: 1},
  ]);
  assert.equal(after.sides.wizard.board[0].health, 1);
  assert.equal(after.sides.cowboy.board[0].health, 1);
});

// The captured bounty cards. The Cowboys' second turn (game turn 3): opening troops stand ready and the Wizards have only passed.
const cowboyTurn = (cowboys, ...wizards) => applyAction(firstWizardTurn(cowboys, ...wizards), {type: "end"}).state;
const summonsOf = (game) => legalActions(game).filter((action) => action.type === "summon");
const troopIn = (game, cardId) => game.sides.cowboy.board.find((troop) => troop?.cardId === cardId);

// All eight ways to fill or empty the three Cowboy slots on that turn, with only `cardId` in hand.
function everyBoard(cardId) {
  const start = cowboyTurn([{type: "cowboy-sheriff"}, {type: "cowboy-billy"}, {type: "cowboy-covered-wagon"}], {type: "wizard-skeleton"});
  return Array.from({length: 8}, (_, mask) => {
    const game = structuredClone(start);
    game.sides.cowboy.board = game.sides.cowboy.board.map((troop, slot) => (mask & (1 << slot) ? troop : null));
    game.sides.cowboy.hand = [cardId];
    return game;
  });
}

test("CARD-COWBOY-CAPTURED-DRAGON-02 CARD-COWBOY-CAPTURED-DRAGON-03: the Captured Dragon is offered once per troop that can pay for it, and strikes on the turn it is paid for", () => {
  for (const game of everyBoard("cowboy-captured-dragon-1")) {
    const occupied = [0, 1, 2].filter((slot) => game.sides.cowboy.board[slot]);
    assert.deepEqual(summonsOf(game), occupied.map((slot) => ({type: "summon", cardId: "cowboy-captured-dragon-1", tributes: [slot]})));
    for (const summon of summonsOf(game)) {
      const arrived = applyAction(game, summon).state;
      assert.deepEqual(arrived.sides.cowboy.discard, [...game.sides.cowboy.discard, game.sides.cowboy.board[summon.tributes[0]].cardId]);
      assert.equal(canAttack(arrived, troopIn(arrived, "cowboy-captured-dragon-1")), true);
    }
  }
});

test("CARD-COWBOY-CAPTURED-DRAGON-05: the Captured Dragon's Sweep lands although the Wizard Dragon's hit-back defeats it", () => {
  const game = cowboyTurn([{type: "cowboy-captured-dragon", health: 2}], {type: "wizard-dragon", health: 5}, {type: "wizard-skeleton"});
  const {events, state: after} = applyAction(game, {type: "attack", slot: 0, target: 0});
  assert.deepEqual(events, [
    {type: "attack", side: "cowboy", cardId: "cowboy-captured-dragon-0", target: "wizard-dragon-0",
      covered: false, hitBack: 3, baseDamage: 0, targetLeft: 1, attackerLeft: 0},
    {type: "sweep", side: "cowboy", cardId: "cowboy-captured-dragon-0", count: 1},
  ]);
  assert.deepEqual(after.sides.wizard.board.map((troop) => troop && troop.health), [1, game.sides.wizard.board[1].health - 1, null]);
  assert.deepEqual(after.sides.cowboy.board, [null, null, null]);
  assert.deepEqual(after.sides.cowboy.discard, [...game.sides.cowboy.discard, "cowboy-captured-dragon-0"]);
});

test("CARD-COWBOY-CAPTURED-WRAITH-02 CARD-COWBOY-CAPTURED-WRAITH-03: the Captured Wraith comes down free into any open slot and rests until the Cowboys' next turn", () => {
  for (const game of everyBoard("cowboy-captured-wraith-1")) {
    const open = game.sides.cowboy.board.includes(null);
    assert.deepEqual(summonsOf(game), open ? [{type: "summon", cardId: "cowboy-captured-wraith-1", tributes: []}] : []);
    if (!open) continue;
    let state = applyAction(game, summonsOf(game)[0]).state;
    assert.equal(canAttack(state, troopIn(state, "cowboy-captured-wraith-1")), false, "it rests on arrival");
    for (let i = 0; i < 2; i++) state = applyAction(state, {type: "end"}).state;
    assert.equal(canAttack(state, troopIn(state, "cowboy-captured-wraith-1")), true, "and attacks on the Cowboys' next turn");
  }
});

test("CARD-COWBOY-CAPTURED-WRAITH-04: Singularity can target the troops beside the Captured Wraith, never its slot", () => {
  for (const slot of [0, 1, 2]) {
    const cowboys = [{type: "cowboy-sheriff"}, {type: "cowboy-billy"}];
    cowboys.splice(slot, 0, {type: "cowboy-captured-wraith"});
    const game = firstWizardTurn(cowboys, {type: "wizard-skeleton"});
    game.sides.wizard.hand = ["wizard-singularity-1"];
    assert.deepEqual(legalActions(game).filter((action) => action.type === "spell").map((action) => action.target), [0, 1, 2].filter((at) => at !== slot));
  }
});

test("CARD-COWBOY-CAPTURED-WRAITH-07: a Wizard Hex cancels the Captured Wraith's attack on a troop", () => {
  const game = cowboyTurn([{type: "cowboy-captured-wraith"}], {type: "wizard-skeleton"});
  game.sides.wizard.traps = ["wizard-hex-1"];
  const {events, state: after} = applyAction(game, {type: "attack", slot: 0, target: 0});
  assert.deepEqual(events, [{type: "trap", side: "wizard", cardId: "wizard-hex-1", target: "cowboy-captured-wraith-0", left: 2, stopped: true}]);
  const orbs = (state) => [state.sides.cowboy.board[0].health, state.sides.wizard.board[0].health, state.sides.wizard.base];
  assert.deepEqual(orbs(after), orbs(game));
  assert.deepEqual([after.sides.wizard.traps, after.sides.wizard.discard], [[], [...game.sides.wizard.discard, "wizard-hex-1"]]);
});

test("CARD-COWBOY-CAPTURED-DRAGON-07 CARD-COWBOY-CAPTURED-WRAITH-09: a second captured copy is refused however the deck and side deck split it", () => {
  for (const type of ["cowboy-captured-dragon", "cowboy-captured-wraith"]) {
    for (const copies of [1, 2]) {
      const save = {...newSave(), collection: {[type]: copies}};
      assert.deepEqual(deckProblems(save, {"cowboy-sheriff": 15, [type]: 1}), [], `one ${type}`);
      for (const [main, side] of [[2, 0], [1, 1], [0, 2]]) {
        assert.ok(deckProblems(save, {"cowboy-sheriff": 16 - main, [type]: main}, {[type]: side}).length > 0, `${type}: ${copies} owned, ${main} + ${side}`);
      }
    }
  }
});

test("CARD-COWBOY-CAPTURED-DRAGON-08 CARD-COWBOY-CAPTURED-WRAITH-10: no pack or offer pool holds a captured card, owned or not, before or after the rivals", () => {
  for (const type of ["cowboy-captured-dragon", "cowboy-captured-wraith"]) {
    for (const rivals of [[], RIVALS.map((rival) => rival.id)]) {
      for (const copies of [0, 1]) {
        const save = {...newSave(), rivals, collection: {...newSave().collection, [type]: copies}};
        assert.ok(pool(save).length > 0, "the pool still has cards to give");
        // Packs and post-Trail offers draw from pool(save); Trail offers from pool(save, {met: true}).
        for (const met of [false, true]) assert.ok(!pool(save, {met}).includes(type), `${type}: ${rivals.length} rivals, ${copies} owned, met ${met}`);
      }
    }
  }
});

test("CARD-COWBOY-CAPTURED-DRAGON-09: a save holding the Captured Dragon starts fresh until the Graveyard Dragon bounty is won", () => {
  const card = "cowboy-captured-dragon";
  const hunt = "hunt:graveyard-dragon";
  function win(save, duel) {
    const next = settle(save, duel, true).save;
    return next.offer ? choose(next, next.offer[0]) : next;
  }

  let save = newSave();
  for (let stop = 0; stop < TRAIL.length; stop++) save = win(save, "trail");
  assert.ok(trailDone(save));
  assert.equal(HUNTS, 5);
  for (let cleared = 0; cleared < HUNTS; cleared++) {
    const forged = {...save, collection: {...save.collection, [card]: 1}};
    assert.deepEqual(migrate(forged), newSave(), `Capture claimed after ${cleared} hunts`);
    save = win(save, hunt);
  }
  assert.equal(migrate(save).collection[card], 1);
});
