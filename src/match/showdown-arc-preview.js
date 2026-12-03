import {PLAYTEST_TYPES} from "../game/showdown/cards.js";
import {EVEN_FIGHT_DECKS} from "../game/showdown/rules.js";
import arcs from "../../tasks/showdown-updates/arcs/plan.json" with {type: "json"};

export function arcDecks(cards, stock = EVEN_FIGHT_DECKS, types = PLAYTEST_TYPES) {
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

export function boardPreviewCards(arc) {
  const drafted = arc.cards.filter(({id}) => PLAYTEST_TYPES[id]?.previewArc === arc.id);
  return drafted.length ? drafted : arc.cards;
}

export function arcPreview(id) {
  const arc = arcs.find(entry => entry.id === id);
  if (!arc) return null;
  const cards = boardPreviewCards(arc);
  if (!cards.every(card => Object.hasOwn(PLAYTEST_TYPES, card.id) &&
    (!PLAYTEST_TYPES[card.id].previewArc || PLAYTEST_TYPES[card.id].previewArc === id))) return null;
  const handoffNote = cards.some(card => PLAYTEST_TYPES[card.id].previewArc)
    ? `${arc.name} playtest. Card art and scenery are provisional.` : "";
  return {name: arc.name, battlefield: arc.id, handoffNote, options: {evenFight: true, decks: arcDecks(cards)}};
}

export function arcPreviewFromQuery(query) {
  const otherRoutes = ["turn", "outrider", "practice", "wizard", "lesson", "saloon", "replay", "room", "book", "even-fight", "board", "atlas", "gallery"];
  return otherRoutes.some(key => query.has(key)) ? null : arcPreview(query.get("arc-preview"));
}

export {arcs};
