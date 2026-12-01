import arcs from "../../tasks/showdown-updates/arcs/plan.json" with {type: "json"};
import {cardOf, effectFor, KEYWORDS, typeOf} from "../game/showdown/cards.js";
import {createShowdown, EVEN_FIGHT_DECKS, opponent} from "../game/showdown/rules.js";

export const ARC_PLANS = arcs;
const plans = new Map(arcs.map(arc => [arc.id, arc]));
const entries = new Map(arcs.flatMap(arc => arc.cards.map(card => [card.id, card])));
export const factions = {cowboy: "Cowboys", wizard: "Wizards"};

const supplies = {
  "sundown-mesa": [["cowboy-sheriff", "cowboy-six-shooter"], ["wizard-skeleton", "wizard-bone-armor"]],
  "veiled-coast": [["cowboy-outrider", "cowboy-six-shooter"], ["wizard-imp", "wizard-boneyard"]],
  "frostcrown-divide": [["wizard-imp", "wizard-boneyard"]],
};
const practice = {
  "sundown-mesa": {
    cowboy: ["cowboy-express-quartermaster", "cowboy-mesa-scout", "cowboy-canyon-hideout", "cowboy-lasso"],
    wizard: ["wizard-mirage-scribe", "wizard-last-chance-exchange", "wizard-hex", "wizard-skeleton"],
  },
  "veiled-coast": {
    cowboy: ["cowboy-shipbreak-cove", "cowboy-lantern-smuggler", "cowboy-wreck-diver", "cowboy-lasso"],
    wizard: ["wizard-drowned-bellkeeper", "wizard-message-in-a-bottle", "wizard-wizard", "wizard-skeleton"],
  },
  "frostcrown-divide": {
    cowboy: ["cowboy-cinder-stoker", "cowboy-switchman", "cowboy-boiler-plate", "cowboy-switch-nine-roundhouse"],
    wizard: ["wizard-witchfire-ticket", "wizard-rime-apothecary", "wizard-whiteout-conductor", "wizard-skeleton"],
  },
};

export function trialDecks(arc) {
  const decks = structuredClone(EVEN_FIGHT_DECKS);
  const swaps = [...arc.cards.map(({replaces, id}) => [replaces, id]), ...supplies[arc.id]];
  for (const [old, id] of swaps) {
    const deck = decks[cardOf(id).side];
    if (!deck[old] || Object.hasOwn(deck, id)) throw new Error(`Invalid ${arc.name} swap: ${old} / ${id}`);
    decks[cardOf(id).side] = Object.fromEntries(Object.entries(deck).flatMap(([key, n]) =>
      key !== old ? [[key, n]] : [...(n > 1 ? [[key, n - 1]] : []), [id, 1]]));
  }
  return decks;
}

function preparedOpening(state, plan) {
  for (const side of ["cowboy", "wizard"]) {
    const player = state.sides[side];
    const pool = [...player.hand, ...player.deck];
    const size = player.hand.length;
    const take = (type) => {
      const at = pool.findIndex(id => typeOf(id) === type);
      if (at < 0) throw new Error(`Missing practice card ${type}`);
      return pool.splice(at, 1)[0];
    };
    const hand = practice[plan.id][side].map(take);
    const top = [];
    if (plan.id === "veiled-coast") {
      top.push(...(side === "wizard" ? ["wizard-headless-horseman", "wizard-imp"] : ["cowboy-foghorn", "cowboy-six-shooter"]).map(take));
    }
    // Both outfit choices stay in the Cowboy deck, even when the practice seat starts with five cards.
    const reserveGear = plan.id === "sundown-mesa" && side === "cowboy";
    while (hand.length < size) {
      const at = pool.findIndex(id => !reserveGear || cardOf(id).kind !== "gear");
      hand.push(pool.splice(at, 1)[0]);
    }
    player.hand = hand;
    player.deck = [...top, ...pool];
  }
}

export function createArcDuel(id, seed, {first = "cowboy", prepared = false} = {}) {
  const arc = plans.get(id);
  if (!arc) throw new Error(`Unknown arc ${id}`);
  const opening = prepared && id === "frostcrown-divide"
    ? {cowboy: [{type: "cowboy-sheriff"}], wizard: [{type: "wizard-skeleton"}]} : {};
  const state = createShowdown(seed, {first, evenFight: true, decks: trialDecks(arc), opening});
  state.arc = {id, choice: null, traded: 0, sheltered: 0};
  if (prepared) preparedOpening(state, arc);
  return state;
}

const nameOf = id => cardOf(id).name;
export function cardText(id) {
  const type = typeOf(id), card = cardOf(id);
  const entry = entries.get(type);
  if (card.kind !== "troop") return effectFor(card.effect).text;
  return card.ability ? entry.idea : card.keys.map(key => KEYWORDS[key][1]).join(" ") || card.tag;
}

export function actionLabel(state, action) {
  const own = state.sides[state.active], enemy = state.sides[opponent(state.active)];
  const slotName = (who, slot) => `${nameOf(who.board[slot].cardId)} · slot ${slot + 1}`;
  switch (action.type) {
    case "choose":
      if (action.pick === null) return "Pass";
      if (state.arc.choice === "sound") return action.pick === state.active ? "Mill my deck" : "Mill their deck";
      if (state.arc.choice === "mend") return `Treat ${slotName(own, action.pick)}`;
      return nameOf(action.pick);
    case "trade": return `Trade ${nameOf(action.cardId)} for a draw`;
    case "summon": return action.tributes.length ? `Tribute ${action.tributes.map(n => slotName(own, n)).join(" + ")}` : "Summon";
    case "gear": return `Equip ${slotName(own, action.slot)}`;
    case "spell": return action.target === undefined ? "Cast" : `Cast on ${slotName(enemy, action.target)}`;
    case "location": return "Play location";
    case "set": return "Set trap";
    case "cover": return "Take cover";
    case "attack": return action.target === "base" ? "Attack Base" : `Attack ${slotName(enemy, action.target)}`;
    case "end": return "End turn";
    default: throw new Error(`Unknown action ${action.type}`);
  }
}

export function printed(id) {
  const card = cardOf(id);
  return card.kind === "troop" ? `${card.stars}★ · ${card.attack} attack · ${card.health} orbs` : card.kind;
}
