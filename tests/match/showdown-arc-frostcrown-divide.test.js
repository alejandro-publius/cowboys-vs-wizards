import assert from "node:assert/strict";
import test from "node:test";
import {arcPreview} from "../../src/match/showdown-arc-preview.js";
import {applyAction, createShowdown, legalActions} from "../../src/game/showdown/rules.js";
import {battlefield} from "../../src/ui/showdown-3d/battlefields.js";

const id = "frostcrown-divide";

test("Frostcrown has its own field and both seats use the arc deck", () => {
  const preview = arcPreview(id);
  assert.equal(preview.name, "Frostcrown Divide");
  assert.ok(battlefield(preview.battlefield).terrain.length);
  for (const first of ["cowboy", "wizard"]) {
    const state = createShowdown(0, {...preview.options, first});
    const cowboy = state.sides.cowboy, wizard = state.sides.wizard;
    assert.equal(cowboy.board.length, wizard.board.length);
    assert.ok([...cowboy.hand, ...cowboy.deck].includes("cowboy-switchman-1"));
    assert.ok([...cowboy.hand, ...cowboy.deck].includes("cowboy-boiler-plate-1"));
    assert.ok([...wizard.hand, ...wizard.deck].includes("wizard-whiteout-conductor-1"));
  }
});

test("Switchman can attack on arrival and Boiler Plate adds two orbs", () => {
  const state = createShowdown(0, {first: "cowboy"});
  state.turn = 2;
  state.sides.cowboy.hand = ["cowboy-switchman-1", "cowboy-boiler-plate-1"];
  const summon = applyAction(state, {type: "summon", cardId: "cowboy-switchman-1", tributes: []}).state;
  const gear = applyAction(summon, {type: "gear", cardId: "cowboy-boiler-plate-1", slot: 0}).state;
  assert.equal(gear.sides.cowboy.board[0].health, 4);
  assert.ok(legalActions(gear).some(action => action.type === "attack" && action.slot === 0));
});

test("Whiteout Conductor raises the newest Undead with one orb", () => {
  const state = createShowdown(0, {first: "wizard"});
  const wizard = state.sides.wizard;
  wizard.hand = ["wizard-whiteout-conductor-1"];
  wizard.discard = ["wizard-skeleton-8", "wizard-skeleton-9"];
  const raised = applyAction(state, {type: "summon", cardId: "wizard-whiteout-conductor-1", tributes: []});
  assert.deepEqual(raised.events.map(event => [event.type, event.cardId]),
    [["summon", "wizard-whiteout-conductor-1"], ["raise", "wizard-skeleton-9"]]);
  assert.equal(raised.state.sides.wizard.board[1].health, 1);
});
