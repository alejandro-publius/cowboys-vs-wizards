import assert from "node:assert/strict";
import test from "node:test";
import {Scene} from "three";
import {arcPreview, arcPreviewFromQuery} from "../../src/match/showdown-arc-preview.js";
import {TYPES, cardOf} from "../../src/game/showdown/cards.js";
import {applyAction, createShowdown, legalActions} from "../../src/game/showdown/rules.js";
import {canonicalAction} from "../../src/game/showdown/wizard-lesson-policy.js";
import {battlefield} from "../../src/ui/showdown-3d/battlefields.js";
import {disposeBoard, makeBoard} from "../../src/ui/showdown-3d/board.js";
import {makeCardModel} from "../../src/ui/showdown-3d/card-models.js";
import {previewStandee} from "../../src/ui/showdown-3d/table-transfers.js";

const id = "frostcrown-divide";
const cards = ["cowboy-switchman", "wizard-whiteout-conductor", "cowboy-boiler-plate"];

test("only the illustrated arc link selects the draft decks, and stock routes take precedence", () => {
  const query = new URLSearchParams({"arc-preview": id, seed: "0"});
  assert.deepEqual(arcPreviewFromQuery(query), arcPreview(id));
  for (const key of ["turn", "outrider", "practice", "wizard", "lesson", "saloon", "replay", "room", "book", "even-fight", "board", "atlas", "gallery"]) {
    const mixed = new URLSearchParams(query);
    mixed.set(key, "1");
    assert.equal(arcPreviewFromQuery(mixed), null, key);
  }
  assert.equal(arcPreviewFromQuery(new URLSearchParams("arc-preview=unknown")), null);
});

test("the provisional switchyard builds and disposes without a final terrain painting or motion", () => {
  const scene = new Scene(), field = battlefield(id);
  const board = makeBoard(scene, field, id);
  assert.ok(board.children.some(child => child.isInstancedMesh));
  disposeBoard(board);
  assert.equal(scene.children.length, 0);
  assert.throws(() => makeBoard(scene, {...field, provisional: false}, id), /Missing Showdown ground illustration: frostcrown-divide/);
});

test("draft card faces belong only to Frostcrown and cannot satisfy production model or lesson checks", () => {
  for (const type of cards) {
    assert.equal(cardOf(type).previewArc, id);
    assert.ok(!Object.hasOwn(TYPES, type));
    assert.equal(previewStandee(type, "boot-hill", 1), null);
    assert.throws(() => makeCardModel(type), {message: "Missing Showdown illustration: " + type});
    const action = cardOf(type).kind === "gear" ? {type: "gear", cardId: type + "-1", slot: 0}
      : {type: "summon", cardId: type + "-1", tributes: []};
    assert.throws(() => canonicalAction(action), /unknown card/);
  }
});

test("Frostcrown standees draw the two approved portrait crops and label the gear with pending art", (t) => {
  const crops = [], labels = [], images = [];
  const ctx = {fillRect() {}, strokeRect() {}, fillText: text => labels.push(text),
    drawImage: (image, x, y, w, h) => crops.push([x, y, w, h])};
  globalThis.document = {documentElement: {}, createElement: () => ({getContext: () => ctx})};
  globalThis.getComputedStyle = () => ({getPropertyValue(key) {
    assert.equal(key, "--ag-arc-art");
    return 'url("mockup.webp")';
  }});
  globalThis.Image = class { constructor() { images.push(this); } };
  t.after(() => { delete globalThis.document; delete globalThis.getComputedStyle; delete globalThis.Image; });

  let redraws = 0;
  for (const type of cards) {
    const standee = previewStandee(type, id, 2, () => redraws++);
    assert.ok(standee.children[0].material.map.isCanvasTexture, type);
    assert.ok(labels.includes(cardOf(type).name));
    assert.throws(() => makeCardModel(type), {message: "Missing Showdown illustration: " + type});
  }
  for (const image of images) {
    assert.equal(image.src, "mockup.webp");
    Object.assign(image, {complete: true, naturalWidth: 1672});
    image.onload();
  }
  assert.deepEqual(crops, [[927, 192, 184, 146], [926, 355, 183, 161]]);
  assert.equal(redraws, 2);
  assert.ok(labels.includes("Troop · Provisional"));
  assert.ok(labels.includes("Gear · Provisional"));
  assert.ok(labels.includes("Art pending"));
});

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
