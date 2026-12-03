import {TYPES} from "../game/showdown/cards.js";
import {EVEN_FIGHT_DECKS} from "../game/showdown/rules.js";
import arcs from "../../tasks/showdown-updates/arcs/plan.json" with {type: "json"};

export function arcDecks(cards, stock = EVEN_FIGHT_DECKS, types = TYPES) {
  const decks = structuredClone(stock);
  for (const {id, replaces, kind} of cards) {
    if (!Object.hasOwn(types, id)) throw new Error(`card ${id} is absent from the catalog`);
    const card = types[id], deck = decks[card.side];
    if (card.kind !== kind || !deck || !Object.hasOwn(deck, replaces) || deck[replaces] < 1 || Object.hasOwn(deck, id)) {
      throw new Error(`${id} must be a new ${kind} replacing one ${replaces} in its faction's deck`);
    }
    // deckIds flattens these groups in order. Keep every other card at its original shuffle position.
    decks[card.side] = Object.fromEntries(Object.entries(deck).flatMap(([type, copies]) => {
      if (type !== replaces) return [[type, copies]];
      return copies > 1 ? [[type, copies - 1], [id, 1]] : [[id, 1]];
    }));
  }
  return decks;
}

// Preview uses the same fixed decks that the release review simulates.
export function arcPreview(id) {
  const arc = arcs.find(entry => entry.id === id);
  if (!arc || !arc.cards.every(card => Object.hasOwn(TYPES, card.id))) return null;
  return {name: arc.name, battlefield: arc.id, options: {evenFight: true, decks: arcDecks(arc.cards)}};
}

export {arcs};
