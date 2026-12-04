import assert from "node:assert/strict";
import test from "node:test";
import { Box3, Group, OrthographicCamera, Vector3 } from "three";
import { TYPES } from "../../src/game/showdown/cards.js";
import { attackExample, attackPreviews } from "../../src/ui/showdown-3d/attack-preview.js";
import { ATTACK_MOVES, moveForAttackTarget, moveForBattleBeat } from "../../src/ui/showdown-3d/attack-gallery-data.js";
import { viewFor } from "../../src/game/showdown/contract.js";
import { applyAction, createShowdown, legalActions, opponent, random } from "../../src/game/showdown/rules.js";
import { createShowdownSession } from "../../src/match/showdown-session.js";
import { turnDuel } from "../../src/match/showdown-turn.js";
import { BEAR_TRAP_TIMING, BOOT_TRICK_TIMING, BUFFALO_STAMPEDE_TIMING, CANTEEN_SHOOTOUT_TIMING, DEADEYE_TIMING, DRY_BONES_TIMING, GATLING_SWEEP_TIMING, LASSO_TIMING, LAST_CALL_TIMING, POWDER_BLAST_TIMING, SCORPION_STING_TIMING, SHADOW_SKULL_TIMING, TWIN_DRAW_TIMING, orbChangesAtContact, presentationBeats } from "../../src/ui/showdown-3d/event-positions.js";
import { NEW_SPELL_STUDIES, SPELL_STUDIES } from "../../src/ui/showdown-3d/spell-studies.js";
import { createSpellStudyEffects } from "../../src/ui/showdown-3d/spell-study-effects.js";
import { greenPixelCageShot } from "../../src/ui/showdown-3d/green-pixel-cage.js";
import { createCombatEffects } from "../../src/ui/showdown-3d/combat-effects.js";
import { makeBoardCardModel } from "../../src/ui/showdown-3d/card-models.js";
import { createCanteenSaloon } from "../../src/ui/showdown-3d/canteen-saloon.js";
import { createDryBones } from "../../src/ui/showdown-3d/dry-bones.js";
import { zone } from "../../src/ui/showdown-3d/layout.js";

function fixture(cowboy, wizard, side = "cowboy") {
  const state = createShowdown(7, { first: side, opening: { cowboy, wizard } });
  state.turn = 5;
  return state;
}
const actor = (type, health) => ({ type, health });

test("Last Call has one Sheriff hit followed by the Wizard's Rune Cannon counter", () => {
  const example = attackExample("cowboy-sheriff", "last-call");
  const beats = presentationBeats(example.trace);
  assert.deepEqual(beats.map(beat => beat.kind), ["last-call", "blade"]);
  const [shot, counter] = beats;
  assert.deepEqual([shot.duration, shot.contact], [LAST_CALL_TIMING.duration, LAST_CALL_TIMING.contact]);
  assert.equal(shot.pre.sides.wizard.board[0].health, 4);
  assert.equal(shot.hit.sides.wizard.board[0].health, 3);
  assert.equal(shot.hit.sides.cowboy.board[0].health, 3);
  assert.equal(counter.counter, true);
  assert.equal(counter.pre.sides.cowboy.board[0].health, 3);
  assert.equal(counter.hit.sides.cowboy.board[0].health, 1);
  assert.deepEqual(orbChangesAtContact(shot), [{mark: {side: "wizard", slot: 0}, delta: -1}]);
  assert.deepEqual(orbChangesAtContact(counter), [{mark: {side: "cowboy", slot: 0}, delta: -2}]);
  assert.equal(presentationBeats(attackExample("cowboy-sheriff", "attack").trace)[0].kind, "gun");
});

test("Twin Draw presents both shots as one Billy hit and preserves the Wizard's counter", () => {
  const example = attackExample("cowboy-billy", "attack");
  const [shot, counter] = presentationBeats(example.trace);
  assert.equal(shot.kind, "twin-draw");
  assert.equal(shot.contact, TWIN_DRAW_TIMING.contact);
  assert.deepEqual(orbChangesAtContact(shot), [{mark: {side: "wizard", slot: 0}, delta: -2}]);
  assert.equal(counter.counter, true);
  assert.deepEqual(orbChangesAtContact(counter), [{mark: {side: "cowboy", slot: 0}, delta: -2}]);
  assert.equal(moveForAttackTarget(example.before, 0, 0)?.id, "twin-draw");
  const state = fixture([actor("cowboy-billy")], [actor("wizard-wizard")]);
  state.sides.wizard.board[0].cover = true;
  const action = legalActions(state).find(move => move.type === "attack" && move.target === 0);
  const {state: end, events} = applyAction(state, action);
  const [covered] = presentationBeats([{before: viewFor(state, "cowboy"), after: viewFor(end, "cowboy"), events}]);
  assert.equal(covered.kind, "gun");
});

test("Twin Draw clears Billy's second pistol before the next finisher", () => {
  const [shot] = presentationBeats(attackExample("cowboy-billy", "attack").trace);
  const parent = new Group();
  const group = new Group();
  const id = "cowboy-billy";
  const { model } = makeBoardCardModel(id);
  group.position.set(...zone("cowboy", "troop", 0));
  group.add(model);
  parent.add(group);
  const pawn = { id, side: "cowboy", group, model, restY: .146, restScale: model.scale.x };
  const effects = createCombatEffects(parent, mark => mark.side === "cowboy" ? pawn : null, {}, new OrthographicCamera());
  const idleArm = model.getObjectByName("billy-idle-arm");
  const offhand = model.getObjectByName("offhand-draw-arm");
  assert.ok(model.getObjectByName("billy-boot"));
  assert.equal(idleArm.visible, true);
  assert.equal(offhand.visible, false);
  effects.begin(shot);
  effects.frame(shot.contact);
  assert.equal(idleArm.visible, false);
  assert.equal(offhand.visible, true);
  effects.clear();
  assert.equal(idleArm.visible, true);
  assert.equal(offhand.visible, false);
});

test("Deadeye follows the spell's single contact and can fire from the row without Ranger", () => {
  const example = attackExample("cowboy-deadeye", "cast");
  const beats = presentationBeats(example.trace);
  const shot = beats.find(beat => beat.kind === "deadeye");
  assert.deepEqual(beats.map(beat => beat.kind), ["play", "deadeye", "burial"]);
  assert.equal(shot.from.slot, 0);
  assert.equal(shot.contact, DEADEYE_TIMING.contact);
  const damage = [{mark: {side: "wizard", slot: 0}, delta: -1}];
  assert.deepEqual(beats.flatMap(orbChangesAtContact), damage);

  const state = fixture([actor("cowboy-sheriff")], [actor("wizard-wizard")]);
  const cardId = "cowboy-deadeye-71";
  state.sides.cowboy.hand[0] = cardId;
  const action = legalActions(state).find(move => move.type === "spell" && move.cardId === cardId);
  const {state: end, events} = applyAction(state, action);
  const fallback = presentationBeats([{before: viewFor(state, "cowboy"), after: viewFor(end, "cowboy"), events}])
    .find(beat => beat.kind === "deadeye");
  assert.equal(fallback.from.at, "row");
  assert.deepEqual(orbChangesAtContact(fallback), damage);
});

test("spell studies retain the Wizard's actual hit and the Sheriff's counter", () => {
  const standard = attackExample("wizard-wizard", "attack");
  for (const [mode, { timing }] of Object.entries(SPELL_STUDIES)) {
    const example = attackExample("wizard-wizard", mode);
    assert.deepEqual(example.trace[0].events, standard.trace[0].events, mode);
    assert.deepEqual(example.before, standard.before, mode);
    assert.deepEqual(example.end, standard.end, mode);
    const [hit, counter] = presentationBeats(example.trace);
    assert.equal(hit.kind, "spell-study");
    assert.equal(hit.spellStudy, mode);
    assert.deepEqual([hit.duration, hit.contact], timing);
    assert.equal(hit.pre.sides.cowboy.board[0].health, 3);
    assert.equal(hit.hit.sides.cowboy.board[0].health, 1);
    assert.equal(counter.counter, true);
    assert.equal(counter.spellStudy, undefined);
    assert.equal(counter.kind, "gun");
    assert.equal(counter.hit.sides.wizard.board[0].health, 3);
  }
  assert.equal(presentationBeats(standard.trace)[0].kind, "blade");
});

test("each new spell produces visible geometry at contact and clears on replay reset", () => {
  const parent = new Group();
  const camera = new OrthographicCamera(-10, 10, 5, -5, 0.1, 100);
  camera.position.set(4, 8, 12);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld(true);
  const feet = (mark) => new Vector3(mark.side === "wizard" ? 3.9 : -3.9, 0.1, -3.55);
  const effects = createSpellStudyEffects(parent, camera, {
    feet,
    at: (mark, key, height) => feet(mark).setY(height),
    movePawn: () => {},
  });
  const visible = () => parent.children[0].children.filter(object => object.visible);
  for (const mode of Object.keys(NEW_SPELL_STUDIES)) {
    const [beat] = presentationBeats(attackExample("wizard-wizard", mode).trace);
    const edge = beat.contact / 1000;
    for (const t of [0, edge - 0.33, edge, edge + 0.2, beat.duration / 1000]) {
      effects.draw(beat, null, null, t);
      const meshes = visible().filter(object => object.isMesh);
      if (t === edge) assert.ok(meshes.length > 4, `${mode} has a visible impact`);
      for (const mesh of meshes) {
        assert.ok([...mesh.position, ...mesh.scale, ...mesh.quaternion].every(Number.isFinite), mode);
      }
    }
    if (mode === "cage") {
      const columns = () => visible().filter(mesh => mesh.isMesh && mesh.scale.x > 2.4 && mesh.scale.y > .26
        && new Vector3(1, 0, 0).applyQuaternion(mesh.quaternion).y > .99);
      effects.draw(beat, null, null, edge - .32);
      const open = columns().map(column => column.position.x);
      assert.equal(open.length, 4);
      effects.draw(beat, null, null, edge);
      const locked = columns().map(column => column.position.x);
      assert.equal(locked.length, 4);
      assert.ok(Math.max(...open) - Math.min(...open) > Math.max(...locked) - Math.min(...locked));
      effects.draw(beat, null, null, edge + .27);
      assert.equal(columns().length, 0);
      assert.ok(visible().some(object => object.isMesh), "the completed strike leaves fragments");
      assert.ok(greenPixelCageShot(beat, 350).focus.x > 0);
      assert.ok(greenPixelCageShot(beat, beat.contact).focus.x < 0);
      assert.equal(greenPixelCageShot(beat, beat.duration), null);
    }
    effects.clear();
    assert.equal(visible().length, 0, mode);
  }
});

test("every troop opens a real rules-engine preview, including no-attack Guard, Ride, and Last Stand", () => {
  for (const [id, card] of Object.entries(TYPES)) {
    const previews = attackPreviews(id);
    const hasCardPreview = ["wizard-singularity", "wizard-hellfire", "wizard-golden-ward", "wizard-bone-armor", "cowboy-lasso", "cowboy-deadeye", "cowboy-six-shooter"].includes(id);
    assert.equal(previews.length > 0, ["troop", "trap", "location"].includes(card.kind) || hasCardPreview, id);
    if (card.kind !== "troop") continue;
    for (const [mode] of previews) {
      const example = attackExample(id, mode);
      const events = example.trace[0].events;
      const beats = presentationBeats(example.trace);
      assert.ok(example.summary && beats.length > 0, id);
      if (mode === "attack") assert.equal(events[0].cardId, id + "-0");
      if (mode === "guard") assert.equal(events[0].target, id + "-0");
      if (mode === "ride") assert.ok(beats.some((beat) => beat.kind === "ride"));
      if (mode === "scout") assert.ok(beats.some((beat) => beat.kind === "draw"));
      if (mode === "laststand")
        assert.ok(beats.some((beat) => beat.kind === "laststand" && beat.cardId === id + "-0"));
      if (mode === "attack" && card.keys.includes("sweep"))
        assert.ok(beats.some((beat) => beat.kind === "sweep"));
    }
  }
  assert.equal(attackExample("wizard-bone-wall", "attack"), null);
});

test("the Hellfire gallery casts one real spell and strikes all three troops together", () => {
  const example = attackExample("wizard-hellfire", "cast");
  const beats = presentationBeats(example.trace);
  assert.deepEqual(beats.map((beat) => beat.kind), ["play", "hellfire", "burial"]);
  assert.equal(beats[1].targets.length, 3);
  const start = example.before.sides.cowboy.board;
  const end = example.end.sides.cowboy.board;
  assert.deepEqual(end.map((troop) => troop.health), start.map((troop) => troop.health - 1));
  assert.deepEqual(beats.flatMap(orbChangesAtContact), [0, 1, 2].map(slot => ({mark: {side: "cowboy", slot}, delta: -1})));
});

test("the Cowboy replays use actual attack targets and preserve the Lasso's orbs", () => {
  const dynamite = attackExample("cowboy-dynamiter", "attack");
  const [throwBeat] = presentationBeats(dynamite.trace);
  assert.equal(throwBeat.cardId, "cowboy-dynamiter-0");
  assert.equal(throwBeat.contact, POWDER_BLAST_TIMING.contact);
  assert.equal(throwBeat.duration, POWDER_BLAST_TIMING.duration);
  assert.deepEqual(orbChangesAtContact(throwBeat), [{mark: {side: "wizard", slot: 0}, delta: -3}]);
  const gatling = attackExample("cowboy-gatling-crew", "attack");
  const sweep = presentationBeats(gatling.trace).find((beat) => beat.kind === "sweep");
  assert.deepEqual(sweep.targets.map((target) => target.slot), [1, 2]);
  for (const { slot } of sweep.targets) {
    assert.equal(sweep.hit.sides.wizard.board[slot].health, sweep.pre.sides.wizard.board[slot].health - 1);
  }
  const lasso = attackExample("cowboy-lasso", "cast");
  const beats = presentationBeats(lasso.trace);
  assert.deepEqual(beats.map((beat) => beat.kind), ["play", "lasso", "burial"]);
  assert.deepEqual(beats[1].from, { side: "cowboy", slot: 0 });
  assert.equal(beats[1].contact, LASSO_TIMING.contact);
  assert.equal(beats[1].pre.sides.wizard.board[0].stunned, false);
  assert.equal(beats[1].hit.sides.wizard.board[0].stunned, true);
  const start = lasso.before.sides.wizard.board[0];
  const end = lasso.end.sides.wizard.board[0];
  assert.equal(start.stunned, false);
  assert.equal(end.stunned, true);
  assert.equal(end.health, start.health);
  assert.deepEqual(beats.flatMap(orbChangesAtContact), []);
});

test("Lasso draws the throw and tug, then clears its rope and restores the Wizard", () => {
  const [, beat] = presentationBeats(attackExample("cowboy-lasso", "cast").trace);
  const root = new Group();
  const pawns = new Map([beat.from, beat.targets[0]].map(({side, slot}) => {
    const group = new Group();
    group.position.set(...zone(side, "troop", slot));
    const id = beat.pre.sides[side].board[slot].cardId;
    const {model, rig} = makeBoardCardModel(id);
    group.add(model);
    root.add(group);
    return [side, {side, id, group, model, rig, restY: 0.146, restScale: model.scale.x}];
  }));
  const camera = new OrthographicCamera(-10, 10, 5, -5, 0.1, 100);
  const effectsRoot = new Group();
  root.add(effectsRoot);
  const effects = createCombatEffects(effectsRoot, mark => pawns.get(mark.side), {}, camera);
  const propGroup = effectsRoot.children[0];
  const wizard = pawns.get("wizard");
  effects.begin(beat);
  effects.frame(LASSO_TIMING.release / 2);
  effects.frame(beat.contact + 156);
  assert.ok(wizard.model.position.x < -0.5);
  assert.ok(propGroup.children.filter(part => part.isMesh && part.visible).length > 60);
  effects.frame(beat.duration - 1);
  assert.deepEqual(wizard.model.position.toArray(), [0, wizard.restY, -0.07]);
  effects.clear();
  assert.ok(propGroup.children.every(part => !part.isMesh || !part.visible));
});

test("Bear Trap keeps the step, snap, and attack outcome tied to the same replay", () => {
  const survive = presentationBeats(attackExample("cowboy-bear-trap", "survive").trace);
  const defeat = presentationBeats(attackExample("cowboy-bear-trap", "defeat").trace);
  assert.deepEqual(survive.map(beat => beat.kind), ["trap", "blade", "burial"]);
  assert.deepEqual(defeat.map(beat => beat.kind), ["trap", "burial", "burial"]);
  assert.deepEqual(survive.flatMap(orbChangesAtContact).map(hit => hit.delta), [-2, -1]);
  assert.deepEqual(defeat.flatMap(orbChangesAtContact).map(hit => hit.delta), [-2]);
  const [trap] = survive;
  assert.deepEqual([trap.duration, trap.contact], [BEAR_TRAP_TIMING.duration, BEAR_TRAP_TIMING.contact]);
  assert.equal(trap.hit.sides.wizard.board[0].health, 1);
  assert.equal(defeat[0].hit.sides.wizard.board[0].health, 0);

  const root = new Group();
  const {side, slot} = trap.targets[0];
  const group = new Group();
  const id = trap.pre.sides[side].board[slot].cardId;
  const {model} = makeBoardCardModel(id);
  group.position.set(...zone(side, "troop", slot));
  group.add(model);
  root.add(group);
  const pawn = {id, side, group, model, restY: .146, restScale: model.scale.x};
  const camera = new OrthographicCamera(-10, 10, 5, -5, 0.1, 100);
  const effects = createCombatEffects(root, mark => mark.side === side ? pawn : null, {}, camera);
  effects.begin(trap);
  effects.frame(BEAR_TRAP_TIMING.click - 20);
  const iron = root.getObjectByName("cowboy-bear-trap");
  const jaw = iron.getObjectByName("iron-jaw--1");
  const plate = iron.getObjectByName("pressure-plate");
  assert.ok(jaw.rotation.x < .2, "the jaws wait for the pressure plate");
  effects.frame(trap.contact);
  assert.ok(jaw.rotation.x > 1.4, "the jaws clamp on the damage frame");
  const toe = model.getObjectByName("trap-toe").getWorldPosition(new Vector3());
  const pan = plate.getWorldPosition(new Vector3()).add(new Vector3(0, .058, 0));
  assert.ok(toe.distanceTo(pan) < .001, "the foot meets the pressure plate");
  effects.frame(trap.duration - 1);
  assert.deepEqual(model.position.toArray(), [0, pawn.restY, -0.07]);
  effects.clear();
  assert.equal(root.getObjectByName("cowboy-bear-trap"), undefined);
});

test("Shadow Skull wraps one dark Wraith in runes and bites on the rules contact", () => {
  const gallery = ATTACK_MOVES.filter(move => move.cardId.endsWith("-wraith"));
  assert.deepEqual(gallery.map(move => move.label), ["Shadow Skull Aura"]);
  for (const id of ["wizard-lantern-wraith", "cowboy-captured-wraith"]) {
    const [strike, counter] = presentationBeats(attackExample(id, "attack").trace);
    const {side, slot} = strike.from;
    assert.equal(strike.kind, "blade");
    assert.equal(moveForBattleBeat(strike), gallery[0]);
    assert.deepEqual([strike.duration, strike.contact], [SHADOW_SKULL_TIMING.duration, SHADOW_SKULL_TIMING.contact]);
    assert.deepEqual(orbChangesAtContact(strike), [{mark: strike.targets[0], delta: -2}]);
    assert.equal(counter.counter, true);
    assert.deepEqual(orbChangesAtContact(counter), [{mark: strike.from, delta: -1}]);

    const root = new Group();
    const group = new Group();
    const {model} = makeBoardCardModel(strike.cardId);
    group.position.set(...zone(side, "troop", slot));
    group.add(model);
    root.add(group);
    const chain = model.getObjectByName("lantern-chain");
    assert.ok(chain.getObjectByName("lantern-flame"));
    assert.equal(model.getObjectByProperty("isMesh", true).material.color.getHex(), 0x473054);
    const pawn = {id: strike.cardId, side, group, model, restY: .146, restScale: model.scale.x};
    const camera = new OrthographicCamera(-10, 10, 5, -5, .1, 100);
    const effects = createCombatEffects(root, mark => mark.side === side ? pawn : null, {}, camera);
    const seal = root.getObjectByName("shadow-skull-seal");
    const coil = root.getObjectByName("shadow-skull-rune-coil");
    const skull = root.getObjectByName("shadow-skull");
    const jaw = root.getObjectByName("shadow-skull-jaw");

    effects.begin(strike);
    effects.frame(1200);
    assert.equal(seal.visible, true);
    assert.ok(seal.children.every(stroke => stroke.visible && stroke.geometry.drawRange.count > 0));
    assert.equal(coil.visible, true);
    const [stem, ...runes] = coil.children;
    assert.equal(stem.geometry.drawRange.count, stem.geometry.index.count);
    assert.ok(runes.every(rune => rune.visible));
    assert.ok(runes.some(rune => rune.position.y > 2) && runes.some(rune => rune.position.y < 1));
    assert.ok(runes.some(rune => rune.position.z < -.5) && runes.some(rune => rune.position.z > .5));
    assert.equal(skull.visible, true);
    assert.ok(skull.position.y > 2);
    const launch = skull.position.clone();
    effects.frame(strike.contact - 157);
    assert.equal(coil.visible, false);
    assert.ok(jaw.rotation.x > .5);
    assert.ok(skull.position.distanceTo(launch) > 6);
    assert.equal(strike.pre.sides[strike.targets[0].side].board[0].health, 3);
    effects.frame(strike.contact);
    assert.equal(jaw.rotation.x, 0);
    assert.equal(strike.hit.sides[strike.targets[0].side].board[0].health, 1);
    effects.frame(strike.duration - 1);
    assert.equal(seal.visible, false);
    assert.equal(skull.visible, false);
    effects.clear();
    assert.equal(coil.visible, false);
    assert.deepEqual(chain.rotation.toArray().slice(0, 3), [0, 0, 0]);
  }
});

function present(before, action, options) {
  assert.ok(legalActions(before).some((a) => JSON.stringify(a) === JSON.stringify(action)));
  const { state: after, events } = applyAction(before, action);
  return presentationBeats([
    { before: viewFor(before, before.active), after: viewFor(after, before.active), events },
  ], options);
}

test("Gatling Sweep links the primary and splash visuals without combining their damage or hiding a counter", () => {
  const [primary, sweep] = presentationBeats(attackExample("cowboy-gatling-crew", "attack").trace);
  assert.equal(primary.gatlingSweep, sweep.gatlingSweep);
  assert.deepEqual(primary.gatlingSweep.lanes.map(mark => mark.slot), [0, 1, 2]);
  assert.equal(primary.contact, GATLING_SWEEP_TIMING.primaryContact);
  assert.equal(sweep.contact, GATLING_SWEEP_TIMING.sweepContact);
  assert.deepEqual(orbChangesAtContact(primary), [{mark: {side: "wizard", slot: 0}, delta: -4}]);
  assert.deepEqual(orbChangesAtContact(sweep), [1, 2].map(slot => ({mark: {side: "wizard", slot}, delta: -1})));

  const defended = fixture([actor("cowboy-gatling-crew")], [actor("wizard-dragon"), actor("wizard-skeleton")]);
  const beats = present(defended, {type: "attack", slot: 0, target: 0});
  assert.equal(beats[1].counter, true);
  assert.ok(beats.some(beat => beat.kind === "sweep"));
  assert.ok(beats.every(beat => !beat.gatlingSweep));
});

test("live Wizard attacks cycle through Rune Cannon and all spell studies with identical orb changes", () => {
  const action = { type: "attack", slot: 0, target: 0 };
  const casts = [undefined, ...Object.keys(SPELL_STUDIES)];
  for (const [round, cast] of casts.entries()) {
    const state = fixture([actor("cowboy-sheriff", 3)], [actor("wizard-wizard", 4)], "wizard");
    state.first = "cowboy";
    state.turn = 2 * round + 2;
    const standard = present(state, action);
    const live = present(state, action, { match: true });
    assert.equal(live[0].kind, cast ? "spell-study" : "blade");
    assert.equal(live[0].spellStudy, cast);
    assert.equal(moveForAttackTarget(viewFor(state, state.active), action.slot, action.target)?.id, cast ?? "rune-cannon");
    assert.deepEqual(live.map(beat => beat.hit), standard.map(beat => beat.hit));
    assert.equal(live[1].kind, "gun");
    assert.equal(live[1].counter, true);
  }
  const covered = fixture([actor("cowboy-sheriff", 3)], [actor("wizard-wizard", 4)], "wizard");
  covered.sides.cowboy.board[0].cover = true;
  assert.deepEqual(present(covered, action, { match: true }).map(beat => beat.kind), ["blade"]);
  const open = fixture([], [actor("wizard-wizard", 4)], "wizard");
  const [base] = present(open, { ...action, target: "base" }, { match: true });
  assert.equal(base.kind, "blade");
  assert.equal(base.hit.sides.cowboy.base, open.sides.cowboy.base - 2);
});

test("live Last Call tracks an uncovered Wizard and keeps ordinary Sheriff attacks and Wizard counters", () => {
  const action = { type: "attack", slot: 0, target: 0 };
  const duel = fixture([actor("cowboy-sheriff", 3)], [actor("wizard-wizard", 4)]);
  const [shot, counter] = present(duel, action, { match: true });
  assert.equal(shot.kind, "last-call");
  assert.equal(moveForAttackTarget(viewFor(duel, duel.active), action.slot, action.target)?.id, "last-call");
  assert.equal(shot.hit.sides.wizard.board[0].health, 3);
  assert.equal(counter.kind, "blade");
  assert.equal(counter.hit.sides.cowboy.board[0].health, 1);
  duel.sides.wizard.board[0].cover = true;
  assert.deepEqual(present(duel, action, { match: true }).map(beat => beat.kind), ["gun"]);
  assert.equal(moveForAttackTarget(viewFor(duel, duel.active), action.slot, action.target), undefined);
  const skeleton = fixture([actor("cowboy-sheriff", 3)], [actor("wizard-skeleton", 3)]);
  assert.equal(present(skeleton, action, { match: true })[0].kind, "gun");
  const lethal = fixture([actor("cowboy-sheriff", 3)], [actor("wizard-wizard", 1)]);
  const beats = present(lethal, action, { match: true });
  assert.deepEqual(beats.map(beat => beat.kind), ["last-call", "burial"]);
  assert.equal(beats[0].hit.sides.wizard.board[0].health, 0);
});

test("Boot Trick uses Billy's legal finishing hit in the gallery and in a match", () => {
  const { attack } = TYPES["cowboy-billy"];
  const replay = attackExample("cowboy-billy", "boot-trick");
  const action = { type: "attack", slot: 0, target: 0 };
  const duel = fixture([actor("cowboy-billy", 3)], [actor("wizard-wizard", attack)]);
  for (const beats of [presentationBeats(replay.trace), present(duel, action, { match: true })]) {
    assert.deepEqual(beats.map(beat => beat.kind), ["boot-trick", "burial"]);
    const [bite] = beats;
    assert.equal(bite.duration, BOOT_TRICK_TIMING.duration);
    assert.equal(bite.contact, BOOT_TRICK_TIMING.contact);
    assert.equal(bite.hit.sides.wizard.board[0].health, 0);
    assert.deepEqual(orbChangesAtContact(bite), [{ mark: { side: "wizard", slot: 0 }, delta: -attack }]);
  }
  assert.equal(moveForAttackTarget(viewFor(duel, duel.active), 0, 0)?.id, "boot-trick");
  assert.equal(replay.end.sides.wizard.board[0], null);

  duel.sides.wizard.board[0].cover = true;
  assert.equal(present(duel, action, { match: true })[0].kind, "gun");
  duel.sides.wizard.board[0].cover = false;
  duel.sides.wizard.board[0].health = attack + 1;
  assert.equal(present(duel, action, { match: true })[0].kind, "twin-draw");
  assert.equal(moveForAttackTarget(viewFor(duel, duel.active), 0, 0)?.id, "twin-draw");
  assert.equal(presentationBeats(attackExample("cowboy-billy", "attack").trace)[0].kind, "twin-draw");
});

test("Scorpion Sting presents the Ranger's finishing hit at tail contact", () => {
  const { attack } = TYPES["cowboy-ranger"];
  const example = attackExample("cowboy-ranger", "scorpion-sting");
  const duel = fixture([actor("cowboy-ranger", 3)], [actor("wizard-wizard", attack)]);
  const action = { type: "attack", slot: 0, target: 0 };
  for (const beats of [presentationBeats(example.trace), present(duel, action, { match: true })]) {
    assert.deepEqual(beats.map(beat => beat.kind), ["scorpion-sting", "burial"]);
    const [sting] = beats;
    assert.equal(sting.contact, SCORPION_STING_TIMING.contact);
    assert.equal(sting.hit.sides.wizard.board[0].health, 0);
    assert.deepEqual(orbChangesAtContact(sting), [{ mark: { side: "wizard", slot: 0 }, delta: -attack }]);
  }
  assert.equal(moveForAttackTarget(viewFor(duel, duel.active), 0, 0)?.id, "scorpion-sting");

  duel.sides.wizard.board[0].cover = true;
  assert.equal(present(duel, action, { match: true })[0].kind, "gun");
  duel.sides.wizard.board[0].cover = false;
  duel.sides.wizard.board[0].health = attack + 1;
  assert.equal(moveForAttackTarget(viewFor(duel, duel.active), 0, 0)?.id, "ranger");
  assert.equal(presentationBeats(attackExample("cowboy-ranger", "attack").trace)[0].kind, "gun");
  assert.ok(presentationBeats(attackExample("cowboy-ranger", "scout").trace).some(beat => beat.kind === "draw"));
});

test("Canteen Shootout uses one Billy finishing hit after both visual shots", () => {
  const { attack } = TYPES["cowboy-billy"];
  const preview = attackExample("cowboy-billy", "canteen-shootout");
  const duel = fixture([actor("cowboy-billy", 3)], [actor("wizard-skeleton", attack)]);
  const action = { type: "attack", slot: 0, target: 0 };
  for (const beats of [presentationBeats(preview.trace), present(duel, action, { match: true })]) {
    assert.deepEqual(beats.map(beat => beat.kind), ["canteen-shootout", "burial"]);
    const [strike] = beats;
    assert.deepEqual([strike.contact, strike.duration], [CANTEEN_SHOOTOUT_TIMING.contact, CANTEEN_SHOOTOUT_TIMING.duration]);
    assert.deepEqual(beats.flatMap(orbChangesAtContact), [{ mark: { side: "wizard", slot: 0 }, delta: -attack }]);
    assert.equal(strike.hit.sides.wizard.board[0].health, 0);
  }
  assert.ok(CANTEEN_SHOOTOUT_TIMING.shots.every(shot => shot > CANTEEN_SHOOTOUT_TIMING.kick && shot < CANTEEN_SHOOTOUT_TIMING.contact));
  assert.equal(moveForAttackTarget(viewFor(duel, duel.active), 0, 0)?.id, "canteen-shootout");
  duel.sides.wizard.board[0].cover = true;
  assert.equal(present(duel, action, { match: true })[0].kind, "gun");
  duel.sides.wizard.board[0].cover = false;
  duel.sides.wizard.board[0].health = attack + 1;
  assert.equal(moveForAttackTarget(viewFor(duel, duel.active), 0, 0)?.id, "twin-draw");
  assert.equal(presentationBeats(attackExample("cowboy-billy", "boot-trick").trace)[0].kind, "boot-trick");
});

test("Canteen smoke reveals a full saloon and two cowboys flank its doors", () => {
  const set = new Group();
  const room = new Group();
  set.add(room);
  const draw = createCanteenSaloon(set, room);
  const { smoke, reveal, kick, duration } = CANTEEN_SHOOTOUT_TIMING;
  draw(smoke + 110, 0);
  assert.equal(room.visible, false);
  assert.ok(set.children.some(piece => piece.isSprite && piece.visible));
  draw(reveal, 0);
  assert.equal(room.visible, true);
  assert.equal(Math.abs(room.position.y), 0);
  assert.ok(new Box3().setFromObject(room).getSize(new Vector3()).x > 5);
  draw(kick + 1070, 0);
  const sheriff = set.getObjectByName("cowboy-sheriff");
  const ranger = set.getObjectByName("cowboy-ranger");
  assert.ok(sheriff.visible && ranger.visible);
  assert.ok(sheriff.position.z > 1 && ranger.position.z > 1);
  assert.ok(sheriff.position.x > 1 && ranger.position.x < -1);
  draw(duration, 1);
  assert.equal(room.visible || sheriff.visible || ranger.visible, false);
});

test("Buffalo Stampede presents Gatling Crew's legal Sweep in one contact with Mounted Billy leading", () => {
  const { attack } = TYPES["cowboy-gatling-crew"];
  const preview = attackExample("cowboy-gatling-crew", "buffalo-stampede");
  const duel = fixture(
    [actor("cowboy-sheriff", 3), actor("cowboy-mounted-billy", 3), actor("cowboy-gatling-crew", 4)],
    [actor("wizard-skeleton", 3), actor("wizard-wizard", attack), actor("wizard-headless-horseman", 3)],
  );
  const action = { type: "attack", slot: 2, target: 1 };
  for (const beats of [presentationBeats(preview.trace), present(duel, action, { match: true })]) {
    assert.deepEqual(beats.map(beat => beat.kind), ["buffalo-stampede", "burial"]);
    const [stampede] = beats;
    assert.equal(stampede.contact, BUFFALO_STAMPEDE_TIMING.contact);
    assert.deepEqual(stampede.from, { side: "cowboy", slot: 1 });
    assert.deepEqual(orbChangesAtContact(stampede).map(({ mark, delta }) => [mark.slot, delta]), [[0, -1], [1, -attack], [2, -1]]);
  }
  assert.equal(moveForAttackTarget(viewFor(duel, duel.active), 2, 1)?.id, "buffalo-stampede");

  duel.sides.wizard.board[0].ward = 1;
  const [warded] = present(duel, action, { match: true });
  assert.deepEqual(orbChangesAtContact(warded).map(({ mark }) => mark.slot), [1, 2]);
  assert.deepEqual(warded.wardbreaks, [{ side: "wizard", slot: 0 }]);

  duel.sides.cowboy.board[1] = null;
  assert.equal(present(duel, action, { match: true })[0].kind, "gun");
  assert.equal(moveForAttackTarget(viewFor(duel, duel.active), 2, 1)?.id, "gatling");
});

test("Dry Bones shows the Wizard's finishing hit in one contact and preserves the opening Rune Cannon", () => {
  const { attack } = TYPES["wizard-wizard"];
  const example = attackExample("wizard-wizard", "dry-bones");
  const duel = fixture([actor("cowboy-sheriff", attack)], [actor("wizard-wizard", 4)], "wizard");
  const action = { type: "attack", slot: 0, target: 0 };
  for (const beats of [presentationBeats(example.trace), present(duel, action, { match: true })]) {
    assert.deepEqual(beats.map(beat => beat.kind), ["dry-bones", "burial"]);
    const [strike] = beats;
    assert.equal(strike.contact, DRY_BONES_TIMING.contact);
    assert.deepEqual(orbChangesAtContact(strike), [{ mark: { side: "cowboy", slot: 0 }, delta: -attack }]);
    assert.equal(strike.hit.sides.cowboy.board[0].health, 0);
  }
  assert.equal(moveForAttackTarget(viewFor(duel, "wizard"), 0, 0)?.id, "dry-bones");
  duel.first = "cowboy";
  duel.turn = 2;
  assert.equal(present(duel, action, { match: true })[0].kind, "blade");
  assert.equal(moveForAttackTarget(viewFor(duel, "wizard"), 0, 0)?.id, "rune-cannon");
});

test("Dry Bones reveals its skeleton, scatters the skull, and restores the Sheriff's original mesh", () => {
  const parent = new Group();
  const wizard = makeBoardCardModel("wizard-wizard");
  const sheriff = makeBoardCardModel("cowboy-sheriff");
  const head = sheriff.model.getObjectByName("hat").children.find(node => node.isMesh);
  const paint = head.material;
  const motion = createDryBones(parent, { movePawn() {}, poseCannonWizard() {}, bar() {}, dot() {} });
  const ground = new Vector3(-5.13, 0, -3.35);
  motion.draw(wizard, sheriff, ground, DRY_BONES_TIMING.contact);
  const bones = parent.getObjectByName("dry-bones-remains");
  const skull = bones.getObjectByName("skull");
  assert.ok(bones.visible && skull.visible);
  assert.equal(sheriff.model.visible, false);
  assert.notEqual(head.material, paint);
  const upright = skull.position.y;
  motion.draw(wizard, sheriff, ground, DRY_BONES_TIMING.crumble + 695);
  assert.ok(skull.position.y < upright / 2);
  motion.clear();
  assert.equal(sheriff.model.visible, true);
  assert.equal(head.material, paint);
  assert.equal(bones.parent.visible, false);
});

test("Ranger, Dragon counter, and a cancelled Dragon attack use their own contact snapshots", () => {
  const s = createShowdownSession(turnDuel("dragon-c5"));
  assert.equal(moveForAttackTarget(s.view(), 0, 0)?.id, "ranger");
  const hit = [];
  s.act({ type: "attack", slot: 0, target: 0 }, (step) => hit.push(step));
  const [shot, bite] = presentationBeats(hit);
  assert.equal(shot.kind, "gun");
  assert.equal(shot.pre.sides.wizard.board[0].health, 4);
  assert.equal(shot.hit.sides.wizard.board[0].health, 2);
  assert.equal(shot.hit.sides.cowboy.board[0].health, 4);
  assert.equal(bite.kind, "breath");
  assert.equal(bite.counter, true);
  assert.equal(bite.hit.sides.cowboy.board[0].health, 1);
  const reply = [];
  s.act({ type: "end" }, (step) => reply.push(step));
  const response = presentationBeats(reply);
  const trap = response.find((step) => step.kind === "trap");
  assert.equal(trap.stopped, true);
  assert.equal(trap.hit.sides.wizard.board[0].health, 0);
  assert.ok(response.every((step) => step.kind !== "sweep" && step.kind !== "breath"));
  assert.ok(reply.every((frame) => !Object.hasOwn(frame.after.sides.wizard, "traps")));
});

test("covered Last Stand, Ride, and lethal Sweep retain distinct contact outcomes", () => {
  const block = fixture([actor("cowboy-billy", 4)], [actor("wizard-jack-o-lantern", 1)]);
  block.sides.wizard.board[0].cover = true;
  const guard = present(block, { type: "attack", slot: 0, target: 0 });
  assert.deepEqual(
    guard.map((s) => s.kind),
    ["gun", "laststand", "burial"],
  );
  assert.equal(guard[0].blocked, 1);
  assert.equal(guard[1].hit.sides.cowboy.board[0].health, 3);
  assert.deepEqual(guard[2].from, { side: "wizard", slot: 0 });
  assert.equal(guard[2].hit.sides.wizard.discard.at(-1), guard[2].cardId);
  const ride = fixture([actor("cowboy-mounted-billy", 4)], [actor("wizard-skeleton", 3)]);
  const [bypass] = present(ride, { type: "attack", slot: 0, target: "base" });
  assert.equal(bypass.kind, "ride");
  assert.equal(bypass.hit.sides.wizard.base, 4);
  assert.equal(bypass.hit.sides.wizard.board[0].health, 3);
  const dragon = fixture(
    [actor("cowboy-billy", 1), actor("cowboy-sheriff", 4)],
    [actor("wizard-dragon", 5)],
    "wizard",
  );
  const fan = present(dragon, { type: "attack", slot: 0, target: 1 }).find((step) => step.kind === "sweep");
  assert.deepEqual(fan.targets, [{ side: "cowboy", slot: 0 }]);
  assert.equal(fan.hit.sides.cowboy.board[0].health, 0);
});

test("Hex stops an attack, Lasso shows a stun, and Hellfire groups public targets", () => {
  const trap = fixture([actor("cowboy-sheriff", 3)], [actor("wizard-skeleton", 2)]);
  trap.sides.wizard.traps = ["wizard-hex-1"];
  const stopped = present(trap, { type: "attack", slot: 0, target: 0 });
  assert.deepEqual(
    stopped.map((s) => s.kind),
    ["trap", "burial"],
  );
  assert.equal(stopped[0].stopped, true);
  assert.equal(stopped[0].hit.sides.cowboy.board[0].health, 3);
  const spell = fixture(
    [actor("cowboy-sheriff", 2), actor("cowboy-billy", 2)],
    [actor("wizard-skeleton", 2)],
    "wizard",
  );
  spell.sides.wizard.hand = ["wizard-hellfire-1"];
  const flame = present(spell, { type: "spell", cardId: "wizard-hellfire-1" });
  assert.deepEqual(
    flame.map((step) => step.kind),
    ["play", "hellfire", "burial"],
  );
  assert.equal(flame[1].targets.length, 2);
  const rope = fixture([], [actor("wizard-skeleton", 2)]);
  rope.sides.cowboy.hand = ["cowboy-lasso-1"];
  const [, tie] = present(rope, { type: "spell", cardId: "cowboy-lasso-1", target: 0 });
  assert.equal(tie.kind, "lasso");
  assert.equal(tie.from.at, "row");
  assert.equal(tie.hit.sides.wizard.board[0].stunned, true);
  assert.equal(tie.hit.sides.wizard.board[0].health, 2);
});

test("the visible draw comes from the deck without revealing the opposing hand", () => {
  const before = fixture([], []);
  const { state: after, events } = applyAction(before, { type: "end" });
  const drawFor = (seat) =>
    presentationBeats([{ before: viewFor(before, seat), after: viewFor(after, seat), events }]).find(
      (step) => step.kind === "draw",
    );
  const hidden = drawFor("cowboy");
  const visible = drawFor("wizard");
  assert.equal(hidden.from.at, "deck");
  assert.equal(hidden.targets[0].at, "hand");
  assert.equal(hidden.cardId, undefined);
  assert.equal(visible.cardId, after.sides.wizard.hand.at(-1));
  assert.equal(visible.hit.sides.wizard.deckCount, visible.pre.sides.wizard.deckCount - 1);
});

// --- Area Singularity gallery: generated properties -------------------------------------------

const count = (list, id) => list.filter((each) => each === id).length;

// Checks one area Singularity trace against its public before/after views.
function checkAreaSingularity(trace) {
  const { before, after, events } = trace[0];
  const side = events[0].side;
  const enemy = opponent(side);
  const spell = events[0].cardId;
  const beats = presentationBeats(trace);
  const contacts = beats.filter((beat) => beat.kind === "area-vortex");
  assert.equal(contacts.length, 1, "one contact snapshot");
  const [hit] = contacts;
  const foes = before.sides[enemy].board;
  const occupied = foes.flatMap((troop, slot) => (troop ? [slot] : []));
  assert.deepEqual(
    hit.targets.map(({ side: s, slot }) => [s, slot]),
    occupied.map((slot) => [enemy, slot]),
    "every occupied enemy slot is a target",
  );
  assert.deepEqual(hit.pre.sides, before.sides, "contact starts from the public before view");
  assert.deepEqual(
    hit.receiver.map((r) => r.hp),
    occupied.map((slot) => foes[slot].health),
  );
  foes.forEach((troop, slot) => {
    const shown = hit.hit.sides[enemy].board[slot];
    if (!troop) assert.equal(shown, null);
    else assert.equal(shown.health, troop.health - 1, `${troop.cardId} loses exactly one orb`);
  });
  assert.deepEqual(hit.hit.sides[side].board, before.sides[side].board, "no friendly troop changes");
  for (const s of [side, enemy]) assert.equal(hit.hit.sides[s].base, before.sides[s].base, `${s} base unchanged`);

  const lethal = occupied.filter((slot) => foes[slot].health === 1).map((slot) => foes[slot].cardId);
  const survivors = occupied.filter((slot) => foes[slot].health > 1).map((slot) => foes[slot].cardId);
  const final = beats.at(-1).hit.sides;
  const burials = beats.filter((beat) => beat.kind === "burial");
  assert.equal(burials.length, lethal.length + 1, "spell plus each lethal card buried once");
  assert.equal(burials.filter((b) => b.cardId === spell && b.targets[0].side === side).length, 1);
  for (const id of lethal) {
    assert.ok(final[enemy].board.every((t) => t?.cardId !== id), `${id} leaves the board`);
    const moves = burials.filter((b) => b.cardId === id);
    assert.equal(moves.length, 1, `${id} transfers once`);
    assert.deepEqual([moves[0].targets[0].side, moves[0].targets[0].at], [enemy, "discard"]);
    assert.equal(count(final[enemy].discard, id), 1);
    assert.equal(count(after.sides[enemy].discard, id), 1);
    assert.equal(count(final[side].discard, id), 0);
  }
  for (const id of survivors) assert.equal(count(burials.map((b) => b.cardId), id), 0, `${id} stays`);
  assert.ok(
    final[enemy].board.every((t) => !t || t.health >= 1),
    "no target remains on the board at zero orbs",
  );
  assert.deepEqual(
    final[enemy].board.map((t) => t && [t.cardId, t.health]),
    after.sides[enemy].board.map((t) => t && [t.cardId, t.health]),
    "replay ends on the rules engine's after view",
  );
  return { lethal: lethal.length, targets: occupied.length };
}

// Mirrors singularityExample in src/ui/showdown-3d/attack-preview.js for any layout:
// the lawful Hellfire action drives the replay, relabelled as the area Singularity.
function areaTrace(side, layout) {
  const enemy = opponent(side);
  const opening = { [side]: layout[side].filter(Boolean), [enemy]: layout[enemy].filter(Boolean) };
  const start = createShowdown(7, { first: side, opening });
  start.turn = 5;
  for (const [s, base] of [[enemy, 31], [side, 41]]) {
    const placed = start.sides[s].board.filter(Boolean);
    start.sides[s].board = layout[s].map((spot, slot) => {
      if (!spot) return null;
      const troop = placed.shift();
      troop.cardId = `${spot.type}-${base + slot}`;
      return troop;
    });
  }
  const ids = [side, enemy].flatMap((s) => start.sides[s].board.filter(Boolean).map((t) => t.cardId));
  assert.equal(new Set(ids).size, ids.length, "distinct card IDs");
  const caster = start.sides[side].board.find((t) => t?.cardId.startsWith("wizard-wizard-")).cardId;
  const effect = "wizard-hellfire-71";
  const spell = "wizard-singularity-71";
  start.sides[side].hand[0] = effect;
  const action = legalActions(start).find((a) => a.type === "spell" && a.cardId === effect);
  assert.ok(action, "Hellfire is legal");
  const { state: next, events } = applyAction(start, action);
  start.sides[side].hand[0] = spell;
  next.sides[side].discard[0] = spell;
  const before = viewFor(start, side);
  const after = viewFor(next, side);
  return [{ before, after, events: events.map((e) => ({ ...e, cardId: spell, caster, areaVortex: true })) }];
}

const TROOPS = Object.keys(TYPES).filter((id) => TYPES[id].kind === "troop");
const SEED = 172890;
const CASES = 240;

function generatedLayout(next, side) {
  const pick = (list) => list[Math.floor(next() * list.length)];
  const troop = (type) => ({ type, health: 1 + Math.floor(next() * TYPES[type].health) });
  const enemyMask = 1 + Math.floor(next() * 7);
  // Bias toward repeated types so duplicate openings are common.
  const pool = [pick(TROOPS), pick(TROOPS)];
  const foes = [0, 1, 2].map((slot) => (enemyMask & (1 << slot) ? troop(pick(pool)) : null));
  const casterSlot = Math.floor(next() * 3);
  const friends = [0, 1, 2].map((slot) =>
    slot === casterSlot ? troop("wizard-wizard") : next() < 0.5 ? troop(pick(TROOPS)) : null,
  );
  return { [side]: friends, [opponent(side)]: foes };
}

test("both authored area Singularity gallery replays satisfy the area contact properties", () => {
  const sheriffs = attackExample("wizard-singularity", "sheriffs");
  assert.deepEqual(checkAreaSingularity(sheriffs.trace), { lethal: 0, targets: 3 });
  const graveyard = attackExample("wizard-singularity", "graveyard");
  assert.deepEqual(checkAreaSingularity(graveyard.trace), { lethal: 1, targets: 2 });
  assert.equal(graveyard.trace[0].events[0].side, "cowboy");
  assert.ok(sheriffs.summary && graveyard.summary);
});

test("generated area Singularity layouts hit each enemy troop once in one contact", () => {
  const next = random(SEED);
  const seen = { cowboy: 0, wizard: 0, lethal: 0, allLethal: 0, holes: 0, duplicates: 0 };
  for (let n = 0; n < CASES; n++) {
    const side = n % 2 ? "cowboy" : "wizard";
    const layout = generatedLayout(next, side);
    const foes = layout[opponent(side)];
    const label = `seed ${SEED} case ${n}: ${JSON.stringify(layout)}`;
    let result;
    try {
      result = checkAreaSingularity(areaTrace(side, layout));
    } catch (error) {
      error.message = `${label}\n${error.message}`;
      throw error;
    }
    seen[side]++;
    if (result.lethal) seen.lethal++;
    if (result.lethal === result.targets) seen.allLethal++;
    if (foes.some((f) => !f)) seen.holes++;
    const types = foes.filter(Boolean).map((f) => f.type);
    if (new Set(types).size < types.length) seen.duplicates++;
  }
  // The generator must actually reach the interesting shapes.
  for (const key of Object.keys(seen)) assert.ok(seen[key] >= 10, `${key} reached ${seen[key]} cases`);
});

test("a dropped hit or a split contact in a real gallery trace fails the area properties", () => {
  const [frame] = attackExample("wizard-singularity", "sheriffs").trace;
  assert.equal(frame.events.length, 3);
  const dropped = [{ ...frame, events: frame.events.slice(0, 2) }];
  assert.throws(() => checkAreaSingularity(dropped), /every occupied enemy slot is a target/);
  const split = [
    { ...frame, events: frame.events.slice(0, 1) },
    { ...frame, events: frame.events.slice(1) },
  ];
  assert.throws(() => checkAreaSingularity(split), /one contact snapshot/);
  assert.doesNotThrow(() => checkAreaSingularity([frame]));
});

test("ordinary Singularity still shows one targeted vortex", () => {
  const state = fixture([actor("cowboy-sheriff", 3), actor("cowboy-billy", 2)], [actor("wizard-wizard", 3)], "wizard");
  state.sides.wizard.hand = ["wizard-singularity-1"];
  const beats = present(state, { type: "spell", cardId: "wizard-singularity-1", target: 0 });
  assert.deepEqual(
    beats.map((b) => b.kind),
    ["play", "vortex", "burial"],
  );
  const [, vortex] = beats;
  assert.deepEqual(vortex.targets, [{ side: "cowboy", slot: 0 }]);
  assert.equal(vortex.hit.sides.cowboy.board[0].health, 2);
  assert.equal(vortex.hit.sides.cowboy.board[1].health, 2);
  assert.equal(beats[2].cardId, "wizard-singularity-1");
});

test("a lethal Singularity buries the targeted troop, its attached gear, then the spell", () => {
  const state = fixture([actor("cowboy-billy", 3), actor("cowboy-sheriff", 1)], [], "wizard");
  const target = state.sides.cowboy.board[1];
  const gear = "cowboy-six-shooter-1";
  const spell = "wizard-singularity-1";
  target.gear.push(gear);
  state.sides.wizard.hand = [spell];

  const action = { type: "spell", cardId: spell, target: 1 };
  const beats = present(state, action);
  assert.deepEqual(beats.map((beat) => beat.kind), ["play", "vortex", "burial", "burial", "burial"]);
  assert.deepEqual(beats[1].targets, [{ side: "cowboy", slot: 1 }]);
  assert.deepEqual(
    beats.slice(2).map(({ cardId, from, targets }) => [cardId, from.side, from.slot ?? from.at, targets[0].side, targets[0].at]),
    [
      [target.cardId, "cowboy", 1, "cowboy", "discard"],
      [gear, "cowboy", 1, "cowboy", "discard"],
      [spell, "wizard", "row", "wizard", "discard"],
    ],
  );
  const after = applyAction(state, action).state;
  for (const side of ["cowboy", "wizard"]) {
    assert.deepEqual(beats.at(-1).hit.sides[side].discard, after.sides[side].discard);
  }
});

test("Singularity braces the Sheriff, pulls along the ground before lifting, and returns him to his slot", () => {
  const example = attackExample("wizard-singularity", "targeted");
  const beat = presentationBeats(example.trace).find(({kind}) => kind === "vortex");
  const {side, slot} = beat.targets[0];
  const root = new Group();
  const group = new Group();
  group.position.set(...zone(side, "troop", slot));
  const id = beat.pre.sides[side].board[slot].cardId;
  const {model, rig} = makeBoardCardModel(id);
  group.add(model);
  root.add(group);
  const restY = 0.146;
  const pawn = {id, side, group, model, rig, restY, restScale: model.scale.x};
  const camera = new OrthographicCamera(-10, 10, 5, -5, 0.1, 100);
  const wizard = {model: new Group(), restY: 0.146};
  const effects = createCombatEffects(root, (mark) => mark.side === side ? pawn : wizard, {}, camera);
  const hips = rig.root.getObjectByName("hips");

  effects.begin(beat);
  effects.frame(beat.contact * 0.24);
  assert.equal(model.position.y, restY);
  assert.ok(hips.position.y < 0.9, "the Sheriff braces before moving");
  effects.frame(beat.contact * 0.46);
  assert.ok(model.position.x > 0.3, "the Sheriff is pulled toward the vortex");
  assert.equal(model.position.y, restY, "the drag starts on the ground");
  assert.ok(hips.position.x > 0, "the hips lead the drag");
  effects.frame(beat.contact);
  assert.ok(model.position.y > restY + 0.25 && model.position.y < restY + 0.35);
  effects.frame(beat.duration);
  assert.deepEqual(model.position.toArray(), [0, restY, -0.07]);
  assert.equal(hips.position.x, 0);
});
