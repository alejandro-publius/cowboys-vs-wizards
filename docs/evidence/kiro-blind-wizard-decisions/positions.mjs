import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync, writeFileSync} from "node:fs";
import {pathToFileURL} from "node:url";

import {EFFECTS, KEYWORDS, TYPES, typeOf} from "../../../src/game/showdown/cards.js";
import {applyAction, createShowdown, legalActions, playTurn, viewFor} from "../../../src/game/showdown/rules.js";
import {deckAfter, TRAIL} from "../../../src/game/showdown/trail.js";

export const base = "7d3df2bab010b19debe3f9fa1952de5ba5b3ed8b";
const strata = [
  ["standard", "wizard", 1], ["standard", "cowboy", 1],
  ["raven-roost", "cowboy", 1], ["raven-roost", "cowboy", 2],
  ["bone-fence", "cowboy", 1], ["bone-fence", "cowboy", 2],
];
export const digest = value => createHash("sha256").update(value).digest("hex");
const json = value => JSON.stringify(value, null, 2) + "\n";
const compare = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

export const task = [
  "Play one decision for the Wizard in the card game Showdown. Choose one offered action to maximize your chance of winning the duel.",
  "The material is the full information available to this seat at the decision. The action list is exhaustive. You are choosing one action, not an entire turn. The same beginner bot takes all subsequent Wizard actions. The Cowboy always attacks if possible, otherwise plays its first available action other than cover or end, otherwise ends the turn.",
  "A side loses when its Base reaches zero. Play up to one troop, one spell/gear/location, and one trap per turn, in any order, before attacking or taking cover. A troop of 1–4 stars is free, 5–6 costs one friendly troop as tribute and 7 or more costs two. A surviving noncovered defender hits back for its attack. Cover prevents overflow to the Base and retaliation. Nobody attacks on the first turn. New free troops rest unless they have Quickdraw. Tribute summons may attack immediately. Excess combat damage reaches the defending Base unless the target is in cover. Your oldest set trap springs on the next enemy attack. Starting a turn with an empty deck costs a Base orb.",
  "Card copy numbers and deck orders are unavailable. Slot numbers are zero-based. Return exactly one JSON object with a single field named choice, for example {\"choice\":\"A03\"}. Supply only the object, with no prose or Markdown fences.",
].join("\n");

function cowboyStep(state) {
  const legal = legalActions(state);
  return legal.find(a => a.type === "attack") ??
    legal.find(a => a.type !== "end" && a.type !== "cover") ??
    legal.find(a => a.type === "end");
}

export function restOfDuel(state) {
  while (!state.result) {
    state = state.active === "wizard"
      ? playTurn(state, 0, undefined, {seatPrivate: true}).state
      : applyAction(state, cowboyStep(state)).state;
  }
  return state.result.winner;
}

function decisionAt(seed, table, first, ordinal) {
  let options = {first};
  if (table !== "standard") {
    const index = TRAIL.findIndex(duel => duel.id === table);
    const duel = TRAIL[index];
    assert.equal(first, duel.first);
    options = {first, baseOrbs: {cowboy: 5, wizard: duel.base},
      decks: {cowboy: deckAfter(index), wizard: duel.deck}};
  }
  let state = createShowdown(seed, options);
  let visits = 0;
  while (!state.result) {
    if (state.active === "wizard") {
      if (++visits === ordinal) return state;
      state = playTurn(state, 0, undefined, {seatPrivate: true}).state;
    } else {
      state = applyAction(state, cowboyStep(state)).state;
    }
  }
  return null;
}

// Work only from the screen projection. Remove copy numbers and incidental hand order.
// Discard and face-down trap order, troop slots and attached gear retain their game semantics.
function packet(state) {
  const original = viewFor(state, "wizard");
  assert.ok(!Object.hasOwn(original, "seed"));
  for (const side of ["wizard", "cowboy"]) assert.ok(!Object.hasOwn(original.sides[side], "deck"));
  for (const key of ["hand", "traps"]) assert.ok(!Object.hasOwn(original.sides.cowboy, key));
  const cardTypes = new Set();
  function publicValue(value) {
    if (typeof value === "string" && TYPES[typeOf(value)]) {
      const id = typeOf(value);
      cardTypes.add(id);
      return id;
    }
    if (Array.isArray(value)) return value.map(publicValue);
    if (value && typeof value === "object") {
      return Object.fromEntries(Object.entries(value).map(([key, child]) => [key, publicValue(child)]));
    }
    return value;
  }
  const table = publicValue(original);
  table.sides.wizard.hand.sort(compare);
  const moves = legalActions(state).map(action => ({action, display: publicValue(action)}))
    .sort((a, b) => compare(JSON.stringify(a.display), JSON.stringify(b.display)));
  assert.equal(new Set(moves.map(move => JSON.stringify(move.display))).size, moves.length);
  const choices = moves.map(({display}, index) => ({id: "A" + String(index + 1).padStart(2, "0"), ...display}));
  const cards = Object.fromEntries([...cardTypes].sort(compare).map(id => {
    const {name, kind, stars, attack, health, tag, keys, effect} = TYPES[id];
    return [id, {name, kind, stars, attack, health, tag,
      keywords: keys?.map(key => KEYWORDS[key][1]), effect: effect && EFFECTS[effect].text}];
  }));
  return {material: json({table, cards, choices}), moves, choices};
}

function hiddenPair(state) {
  const other = structuredClone(state);
  const pile = other.sides.cowboy.deck;
  if (pile.length < 2) return null;
  const j = pile.findIndex(card => typeOf(card) !== typeOf(pile[0]));
  if (j < 1) return null;
  [pile[0], pile[j]] = [pile[j], pile[0]];
  assert.notDeepEqual(other.sides.cowboy.deck, state.sides.cowboy.deck);
  assert.deepEqual(viewFor(state, "wizard"), viewFor(other, "wizard"));
  return {other, swap: [0, j]};
}

export function selectPositions() {
  const cases = [];
  const counts = [];
  const used = new Set();
  for (const [i, [table, first, wizardTurn]] of strata.entries()) {
    const stats = {table, first, wizardTurn, examined: 0, noDecision: 0, noSwap: 0, duplicate: 0, selected: 0};
    for (let n = 0; n < 250 && stats.selected < 6; n++) {
      const seed = 22300 + 250 * i + n;
      stats.examined++;
      const state = decisionAt(seed, table, first, wizardTurn);
      if (!state || new Set(legalActions(state).filter(m => m.type === "summon").map(m => typeOf(m.cardId))).size < 2) {
        stats.noDecision++;
        continue;
      }
      const pair = hiddenPair(state);
      if (!pair) { stats.noSwap++; continue; }
      const shown = packet(state);
      const masked = packet(pair.other);
      assert.equal(masked.material, shown.material);
      assert.deepEqual(masked.moves, shown.moves);
      const sha256 = digest(shown.material);
      if (used.has(sha256)) { stats.duplicate++; continue; }
      used.add(sha256);
      stats.selected++;
      cases.push({id: "wizard-" + sha256.slice(0, 12), sha256, table, first, wizardTurn, turn: state.turn,
        seed, swap: pair.swap, state, other: pair.other, ...shown});
    }
    assert.equal(stats.examined, stats.noDecision + stats.noSwap + stats.duplicate + stats.selected);
    counts.push(stats);
  }
  assert.equal(new Set(cases.map(c => c.id)).size, cases.length);
  return {cases, counts};
}

export function registration({cases, counts}) {
  const files = ["positions.mjs", "score.mjs", "protocol.md", "../../../src/game/showdown/rules.js",
    "../../../src/game/showdown/cards.js", "../../../src/game/showdown/trail.js",
    "../../../src/game/card-specs.generated.js", "../../../src/game/frontier-kit/seeded-rng.js"];
  const fingerprints = Object.fromEntries(files.map(name => [name, digest(readFileSync(new URL(name, import.meta.url)))]));
  return {base, fingerprints, taskSha256: digest(task), counts,
    positions: cases.map(({id, sha256, table, first, wizardTurn, turn, seed, swap}) =>
      ({id, sha256, table, first, wizardTurn, turn, seed, swap}))};
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const selected = selectPositions();
  const frozen = registration(selected);
  const record = new URL("registration.json", import.meta.url);
  if (process.argv[2] === "--freeze") {
    // Never overwrite the registration used for the actual run.
    writeFileSync(record, json(frozen), {flag: "wx"});
  } else {
    assert.deepEqual(frozen, JSON.parse(readFileSync(record)), "registered inputs, code or study protocol changed");
  }
  if (process.argv[2] === "--requests") {
    const requests = selected.cases.map(({id, material}) => ({id, task, material}));
    writeFileSync(process.argv[3], json(requests), {flag: "wx"});
  }
  console.log(selected.cases.length + " distinct public positions; both hidden orders matched for every position.");
  console.table(selected.counts);
}
