import assert from "node:assert/strict";
import test from "node:test";
import {migrate, newSave, settle, SIEGE_REWARD} from "../../src/game/showdown/progress.js";
import {PROLOGUE_SEED, saloonSiege} from "../../src/match/showdown-prologue.js";
import {createShowdownSession} from "../../src/match/showdown-session.js";

test("Boot Hill prologue plays the Wizard's last spells and wins with two legal cowboy attacks", () => {
  const game = createShowdownSession({seed: PROLOGUE_SEED, duel: saloonSiege()});
  const [spell, cannon] = game.opening;
  assert.equal(spell.cardId, "wizard-singularity-1");
  assert.equal(cannon.cardId, "wizard-wizard-0");
  assert.equal(cannon.targetLeft, 2);
  assert.deepEqual(game.openingTrace.map(step => step.events[0].type), ["spell", "attack", "turn"]);
  assert.throws(() => game.act({type: "end"}), /highlighted move/);
  const [stampede] = game.legal();
  assert.equal(stampede.move, "buffalo-stampede");
  assert.deepEqual(game.act(stampede).filter(event => event.type === "sweep").map(event => event.count), [2]);
  const [posse] = game.legal();
  assert.equal(posse.move, "canteen-shootout");
  assert.equal(game.act(posse)[0].baseDamage, 2);
  assert.deepEqual(game.view().result, {winner: "cowboy", reason: "base"});
});

test("the siege awards the collection card once and leaves the opening Trail deck intact", () => {
  const before = newSave();
  assert.equal(migrate(before).prologueCleared, undefined);
  const first = settle(before, "prologue", true);
  assert.deepEqual(first.earned.cards, [[SIEGE_REWARD, 1]]);
  const restored = migrate(JSON.parse(JSON.stringify(first.save)));
  assert.equal(restored.prologueCleared, true);
  assert.equal(restored.collection[SIEGE_REWARD], 1);
  assert.equal(restored.wins, 0);
  assert.equal(restored.offer, null);
  assert.deepEqual(restored.deck, before.deck);
  assert.deepEqual(settle(restored, "prologue", true).earned.cards, []);
});
