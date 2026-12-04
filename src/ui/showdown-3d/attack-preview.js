import { TYPES } from "../../game/showdown/cards.js";
import { applyAction, createShowdown, legalActions, opponent } from "../../game/showdown/rules.js";
import { viewFor } from "../../game/showdown/contract.js";
import { presentEvent } from "../../game/showdown/presenter.js";
import { SPELL_STUDIES } from "./spell-studies.js";

export function attackPreviews(id) {
  if (id === "cowboy-bear-trap") return [["survive", "Watch a survivor"], ["defeat", "Watch a defeat"]];
  if (id === "wizard-hex") return [["cancel", "Watch Hex"]];
  if (TYPES[id]?.kind === "location") return [["field", "Watch the field"]];
  if (id === "wizard-hellfire") return [["cast", "Watch Hellfire"]];
  if (id === "wizard-golden-ward") return [["cast", "Watch Golden Ward"]];
  if (id === "cowboy-lasso") return [["cast", "Watch Lasso"]];
  if (id === "cowboy-deadeye") return [["cast", "Watch Deadeye"]];
  if (id === "wizard-bone-armor") return [["equip", "Watch Bone Armor"]];
  if (id === "cowboy-six-shooter") return [["equip", "Watch Six-Shooter"]];
  if (id === "wizard-singularity") {
    return [["sheriffs", "Against three Sheriffs"], ["graveyard", "Against Skeleton and Dragon"], ["targeted", "Watch one target"]];
  }
  if (id === "wizard-wizard") {
    return [["attack", "Rune Cannon"], ["dry-bones", "Dry Bones"], ...Object.entries(SPELL_STUDIES).map(([mode, study]) => [mode, study.label])];
  }
  if (id === "cowboy-sheriff") return [["attack", "Watch attack"], ["last-call", "Last Call"]];
  if (id === "cowboy-billy") return [["attack", "Twin Draw"], ["boot-trick", "Boot Trick"], ["canteen-shootout", "Canteen Shootout"]];
  if (id === "cowboy-ranger") return [["attack", "Ranger Shot"], ["scorpion-sting", "Scorpion Sting"], ["scout", "Watch Scout"]];
  const card = TYPES[id];
  if (card?.kind !== "troop") return [];
  if (card.attack === 0) return [["guard", "Watch Guard"]];
  let label = "Watch attack";
  if (card.keys.includes("sweep")) label = "Watch Sweep";
  else if (id === "cowboy-dynamiter") label = "Watch Dynamite";
  const options = [["attack", label]];
  if (id === "cowboy-gatling-crew") options.push(["buffalo-stampede", "Buffalo Stampede"]);
  if (card.keys.includes("ride")) options.push(["ride", "Watch Ride"]);
  if (card.keys.includes("laststand")) options.push(["laststand", "Watch Last Stand"]);
  if (card.keys.includes("guard")) options.push(["guard", "Watch Guard"]);
  return options;
}

export function attackExample(id, mode) {
  if (!attackPreviews(id).some(([key]) => key === mode)) return null;
  if (mode === "buffalo-stampede") return stampedeExample();
  if (TYPES[id].kind === "trap") return trapExample(id, mode);
  if (TYPES[id].kind === "location") return locationExample(id);
  if (id === "wizard-hellfire") return hellfireExample();
  if (id === "wizard-golden-ward") return goldenWardExample();
  if (id === "cowboy-lasso")
    return spellExample(id, { cowboy: [{ type: "cowboy-sheriff" }], wizard: [{ type: "wizard-wizard" }] });
  if (id === "cowboy-deadeye")
    return spellExample(id, { cowboy: [{ type: "cowboy-ranger" }], wizard: [{ type: "wizard-wizard" }] });
  if (mode === "equip" || mode === "scout") return supportExample(id, mode);
  if (id === "wizard-singularity") {
    if (mode === "targeted") return spellExample(id, { wizard: [{ type: "wizard-wizard" }], cowboy: [{ type: "cowboy-sheriff" }] }, 0);
    return singularityExample(mode);
  }
  const card = TYPES[id];
  const side = card.side;
  const enemy = opponent(side);
  const defender = side === "cowboy" ? "wizard-skeleton" : "cowboy-sheriff";
  const returning = mode === "guard" || mode === "laststand";
  const lastCall = id === "cowboy-sheriff" && mode === "last-call";
  const bootTrick = id === "cowboy-billy" && mode === "boot-trick";
  const scorpionSting = id === "cowboy-ranger" && mode === "scorpion-sting";
  const canteenShootout = id === "cowboy-billy" && mode === "canteen-shootout";
  const dryBones = id === "wizard-wizard" && mode === "dry-bones";
  const wizardDuel = ["cowboy-billy", "cowboy-gatling-crew"].includes(id) || lastCall || mode === "guard" && side === "cowboy";
  const opponentId = canteenShootout ? "wizard-skeleton" : wizardDuel || scorpionSting ? "wizard-wizard" : defender;
  const finisher = bootTrick || scorpionSting || canteenShootout || dryBones;
  const other = [{ type: opponentId, ...(finisher ? { health: card.attack } : {}) }];
  if (mode === "guard") other.push({ type: side === "cowboy" ? "wizard-headless-horseman" : "cowboy-billy" });
  if (mode === "attack" && card.keys.includes("sweep"))
    other.push(
      { type: side === "cowboy" ? "wizard-skeleton" : "cowboy-billy" },
      { type: side === "cowboy" ? "wizard-headless-horseman" : "cowboy-dynamiter" },
    );
  const first = returning ? enemy : side;
  const allies = [{ type: id }];
  if (mode === "guard" && side === "cowboy") allies.push({ type: "cowboy-sheriff" });
  const state = createShowdown(7, { first, opening: { [side]: allies, [enemy]: other } });
  state.turn = 5;
  const action = legalActions(state).find(
    (each) => each.type === "attack" && each.slot === 0 && each.target === (mode === "ride" ? "base" : 0),
  );
  const { state: after, events } = applyAction(state, action);
  const before = viewFor(state, side),
    end = viewFor(after, side);
  const summary =
    (mode === "guard" ? `Guard makes enemies attack ${card.name} first. ` : "") +
    events.map((event) => presentEvent(event)).join(" ");
  const step = { before, after: end, events };
  if (id === "wizard-wizard" && SPELL_STUDIES[mode]) step.spellStudy = mode;
  if (lastCall) step.lastCall = true;
  if (bootTrick) step.bootTrick = true;
  if (scorpionSting) step.scorpionSting = true;
  if (canteenShootout) step.canteenShootout = true;
  if (dryBones) step.dryBones = true;
  return { before, end, trace: [step], summary };
}

function resolvedExample(state, action, viewer) {
  const {state: after, events} = applyAction(state, action);
  const before = viewFor(state, viewer), end = viewFor(after, viewer);
  return {before, end, trace: [{before, after: end, events}], summary: events.map(event => presentEvent(event)).join(" ")};
}

function stampedeExample() {
  const state = createShowdown(7, { first: "cowboy", opening: {
    cowboy: [{ type: "cowboy-sheriff" }, { type: "cowboy-mounted-billy" }, { type: "cowboy-gatling-crew" }],
    wizard: [{ type: "wizard-skeleton" }, { type: "wizard-wizard" }, { type: "wizard-headless-horseman" }],
  } });
  state.turn = 5;
  const action = legalActions(state).find(each => each.type === "attack" && each.slot === 2 && each.target === 1);
  const example = resolvedExample(state, action, "cowboy");
  example.trace[0].buffaloStampede = true;
  return example;
}

function supportExample(id, mode) {
  const side = TYPES[id].side;
  const state = createShowdown(7, { first: side, opening: {
    cowboy: [{ type: "cowboy-sheriff" }],
    wizard: [{ type: side === "wizard" ? "wizard-wizard" : "wizard-skeleton" }],
  } });
  state.turn = 5;
  const cardId = id + "-71";
  state.sides[side].hand[0] = cardId;
  const type = mode === "equip" ? "gear" : "summon";
  const action = legalActions(state).find(each => each.type === type && each.cardId === cardId);
  return resolvedExample(state, action, side);
}

function trapExample(id, mode) {
  const owner = TYPES[id].side, attacker = opponent(owner);
  const troop = id === "wizard-hex" ? {type: "cowboy-sheriff"}
    : {type: "wizard-skeleton", health: mode === "defeat" ? 2 : 3};
  const state = createShowdown(7, {first: attacker, opening: {[attacker]: [troop]}});
  state.turn = 5;
  state.sides[owner].traps.push(id + "-71");
  const attack = legalActions(state).find(action => action.type === "attack" && action.target === "base");
  return resolvedExample(state, attack, attacker);
}

function locationExample(id) {
  const side = TYPES[id].side;
  const state = createShowdown(7, {first: side, opening: {
    cowboy: [{type: "cowboy-captured-wraith"}, {type: "cowboy-sheriff"}],
    wizard: [{type: "wizard-bone-wall"}, {type: "wizard-wizard"}],
  }});
  state.turn = 5;
  const cardId = id + "-71";
  state.sides[side].hand[0] = cardId;
  const action = legalActions(state).find(action => action.type === "location" && action.cardId === cardId);
  return resolvedExample(state, action, side);
}

function hellfireExample() {
  return spellExample("wizard-hellfire", {
    wizard: [{ type: "wizard-wizard" }],
    cowboy: [{ type: "cowboy-sheriff" }, { type: "cowboy-mounted-billy" }, { type: "cowboy-gatling-crew" }],
  });
}

// Golden Ward on two Wizard troops, then the Sheriff's real attack into the Raven Familiar: its ward stops the
// one damage that would have defeated it, and the Wizard keeps its own ward. The end-turn step is left out.
function goldenWardExample() {
  const state = createShowdown(7, { first: "wizard", opening: {
    wizard: [{ type: "wizard-wizard" }, { type: "wizard-raven-familiar" }],
    cowboy: [{ type: "cowboy-sheriff" }],
  } });
  state.turn = 5;
  const cardId = "wizard-golden-ward-71";
  state.sides.wizard.hand[0] = cardId;
  const cast = applyAction(state, { type: "spell", cardId });
  const reply = applyAction(cast.state, { type: "end" }).state;
  const attack = legalActions(reply).find((each) => each.type === "attack" && each.slot === 0 && each.target === 1);
  const hit = applyAction(reply, attack);
  const view = (s) => viewFor(s, "wizard");
  const trace = [
    { before: view(state), after: view(cast.state), events: cast.events },
    { before: view(reply), after: view(hit.state), events: hit.events },
  ];
  return { before: trace[0].before, end: trace[1].after, trace,
    summary: [...cast.events, ...hit.events].map((event) => presentEvent(event)).join(" ") };
}

function spellExample(id, opening, target) {
  const { side } = TYPES[id];
  const state = createShowdown(7, { first: side, opening });
  state.turn = 5;
  const cardId = id + "-71";
  state.sides[side].hand[0] = cardId;
  const action = legalActions(state).find((each) => each.type === "spell" && each.cardId === cardId && (target === undefined || each.target === target));
  const { state: after, events } = applyAction(state, action);
  const before = viewFor(state, side), end = viewFor(after, side);
  return { before, end, trace: [{ before, after: end, events }], summary: events.map((event) => presentEvent(event)).join(" ") };
}

// Use the existing lawful area attack to drive the proposed spell's gallery replay.
function singularityExample(mode) {
  const sheriffs = mode === "sheriffs";
  const side = sheriffs ? "wizard" : "cowboy";
  const enemy = opponent(side);
  const targets = sheriffs
    ? Array.from({length: 3}, () => ({type: "cowboy-sheriff"}))
    : [{type: "wizard-skeleton", health: 1}, {type: "wizard-dragon"}];
  const start = createShowdown(7, {
    first: side,
    opening: {[side]: [{type: "wizard-wizard"}], [enemy]: targets},
  });
  start.turn = 5;
  // Opening fixtures normally contain one boss. This replay needs three distinct copies.
  start.sides[enemy].board.forEach((troop, slot) => {
    if (troop) troop.cardId = `${targets[slot].type}-${31 + slot}`;
  });
  const caster = start.sides[side].board[0].cardId;
  const effect = "wizard-hellfire-71";
  const spell = "wizard-singularity-71";
  start.sides[side].hand[0] = effect;
  const attack = legalActions(start).find((action) => action.type === "spell" && action.cardId === effect);
  const {state: after, events} = applyAction(start, attack);
  start.sides[side].hand[0] = spell;
  after.sides[side].discard[0] = spell;
  const before = viewFor(start, side);
  const end = viewFor(after, side);
  return {
    before, end,
    trace: [{before, after: end, events: events.map((event) => ({...event, cardId: spell, caster, areaVortex: true}))}],
    summary: sheriffs ? "Each Sheriff loses one orb."
      : "Skeleton is defeated. The Graveyard Dragon loses one orb and holds its ground.",
  };
}
