import {cardOf, effectFor, typeOf} from "./cards.js";

const supplies = (id) => ["gear", "trap"].includes(cardOf(id).kind);
const undead = (id) => cardOf(id).tag === "Undead";
const effectInPlay = (state) => state.location && cardOf(state.location.cardId).effect;
const maxOrbs = (troop) => cardOf(troop.cardId).health + troop.gear.reduce((n, id) => n + effectFor(cardOf(id).effect).orbs, 0);
const canMend = (troop) => troop && (troop.scorch || troop.health < maxOrbs(troop));
const note = (events, side, text) => events.push({type: "arc", side, text});
const other = (side) => side === "cowboy" ? "wizard" : "cowboy";

function choiceValues(state, kind) {
  const own = state.sides[state.active];
  switch (kind) {
    // The tutoring player sees eligible types in stable order, never the order of the deck.
    case "outfit": return [...new Set(own.deck.filter(id => cardOf(id).kind === "gear").map(typeOf))].sort();
    case "rewrite": return own.deck.length ? [...own.hand] : [];
    case "salvage": return own.discard.filter(supplies);
    case "bottle": return own.discard.filter(undead);
    case "sound": return [state.active, other(state.active)].filter(side => state.sides[side].deck.length);
    case "mend": return own.board.flatMap((troop, slot) => canMend(troop) ? [slot] : []);
    default: return [];
  }
}

export const choicePrompts = {
  outfit: "Choose Gear from your deck. Reveal it and shuffle the rest.",
  rewrite: "Discard a card to draw two, or keep your hand.",
  salvage: "Return a Gear or Trap from your graveyard.",
  bottle: "Return an Undead from your graveyard.",
  sound: "Choose a deck. Its top two cards go to its owner's graveyard.",
  mend: "Choose a friendly troop to put out Scorch and restore one orb.",
};

export function beginArcChoice(state, kind) {
  if (Object.hasOwn(choicePrompts, kind) && choiceValues(state, kind).length) state.arc.choice = kind;
}

export function arcChoices(state) {
  const kind = state.arc.choice;
  const actions = choiceValues(state, kind).map(pick => ({type: "choose", pick}));
  if (kind !== "bottle") actions.push({type: "choose", pick: null});
  return actions;
}

export function tradeActions(state) {
  const own = state.sides[state.active];
  if (state.attacking || effectInPlay(state) !== "exchange" || state.arc.traded === state.turn || !own.deck.length) return [];
  return own.hand.map(cardId => ({type: "trade", cardId}));
}

function mill(state, side, count, events) {
  const player = state.sides[side];
  const cards = player.deck.splice(0, count);
  player.discard.push(...cards);
  if (cards.length) note(events, side, `Milled ${cards.map(id => cardOf(id).name).join(" and ")}.`);
}

function restore(troop) {
  if (troop.health < maxOrbs(troop)) troop.health += 1;
}

function discardDraw(state, id, count, events, draw) {
  const own = state.sides[state.active];
  own.hand.splice(own.hand.indexOf(id), 1);
  own.discard.push(id);
  note(events, state.active, `Discarded ${cardOf(id).name}.`);
  for (let i = 0; i < count; i++) draw(state, state.active, events);
}

export function resolveArcChoice(state, pick, events, draw, random) {
  const kind = state.arc.choice;
  state.arc.choice = null;
  if (pick === null) return;
  const side = state.active, own = state.sides[side];
  if (kind === "outfit") {
    const index = own.deck.findIndex(id => typeOf(id) === pick);
    const [id] = own.deck.splice(index, 1);
    own.hand.push(id);
    // A fixed deal and action sequence reproduce the same shuffle.
    const next = random(state.seed ^ Math.imul(state.turn, 0x9e3779b1));
    for (let i = own.deck.length - 1; i > 0; i--) {
      const j = Math.floor(next() * (i + 1));
      [own.deck[i], own.deck[j]] = [own.deck[j], own.deck[i]];
    }
    note(events, side, `Found ${cardOf(id).name} and shuffled the deck.`);
  } else if (kind === "rewrite") {
    discardDraw(state, pick, 2, events, draw);
  } else if (kind === "salvage" || kind === "bottle") {
    own.discard.splice(own.discard.indexOf(pick), 1);
    own.hand.push(pick);
    note(events, side, `Returned ${cardOf(pick).name} to hand.`);
  } else if (kind === "sound") {
    mill(state, pick, 2, events);
  } else if (kind === "mend") {
    const troop = own.board[pick];
    delete troop.scorch;
    restore(troop);
    note(events, side, `Treated ${cardOf(troop.cardId).name}. It has ${troop.health} orbs.`);
  }
}

export function makeTrade(state, id, events, draw) {
  state.arc.traded = state.turn;
  discardDraw(state, id, 1, events, draw);
}

export const canBottle = (state) => state.sides[state.active].discard.some(undead);

export function scorch(state, defendingSide, slot, events) {
  const troop = state.sides[defendingSide].board[slot];
  if (!troop) return;
  troop.scorch = 2;
  note(events, defendingSide, `${cardOf(troop.cardId).name} is Scorched for two turns. Cover puts it out.`);
}

export function coveredInArc(state, slot, events) {
  const troop = state.sides[state.active].board[slot];
  if (troop.scorch) {
    delete troop.scorch;
    note(events, state.active, `Cover put out Scorch on ${cardOf(troop.cardId).name}.`);
  }
  if (effectInPlay(state) === "roundhouse" && state.arc.sheltered !== state.turn) {
    state.arc.sheltered = state.turn;
    const before = troop.health;
    restore(troop);
    if (troop.health > before) note(events, state.active, `The roundhouse restored one orb to ${cardOf(troop.cardId).name}.`);
  }
}

export function tickScorch(state, events, hurt, defeat) {
  const side = state.active, player = state.sides[side];
  player.board.forEach((troop, slot) => {
    if (!troop?.scorch) return;
    const broken = hurt(troop, 1, side);
    if (--troop.scorch === 0) delete troop.scorch;
    note(events, side, `Scorch hit ${cardOf(troop.cardId).name}. ${troop.health} orbs remain.`);
    events.push(...broken);
    if (troop.health === 0) defeat(player, slot);
  });
}

export function beforeArcDraw(state, events) {
  if (effectInPlay(state) === "cove") mill(state, state.active, 1, events);
}
