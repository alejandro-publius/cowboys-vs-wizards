import spriteRows from "../../../assets/cards/book-sprites.json" with {type: "json"};
import { ATTACK_MOVES } from "./attack-gallery-data.js";

const columns = Math.max(...spriteRows.map(row => row.length));
const troopCells = new Map(spriteRows.flatMap((row, y) => row.map((id, x) => [
  id, `${100 * x / (columns - 1)}% ${100 * y / (spriteRows.length - 1)}%`,
])));
const journalCells = [...ATTACK_MOVES.map(move => move.id), "cowboy-hat", "wizard-hat"];
const cardMoves = new Map(ATTACK_MOVES.filter(move => move.kind === "spell" || move.kind === "trap")
  .map(move => [move.cardId, move.id]));
// The printed Golden Ward also uses the shield from the Wizard's "ward" journal study.
cardMoves.set("wizard-golden-ward", "ward");

export function troopSprite(id) {
  if (!troopCells.has(id)) return null;
  const sprite = document.createElement("span");
  sprite.className = "book-troop-sprite";
  sprite.setAttribute("aria-hidden", "true");
  sprite.style.setProperty("--book-sprite-size", `${columns * 100}% ${spriteRows.length * 100}%`);
  sprite.style.backgroundPosition = troopCells.get(id);
  return sprite;
}

export function attackSprite(id) {
  const index = journalCells.indexOf(id);
  const sprite = document.createElement("span");
  sprite.className = "ag-sprite";
  sprite.setAttribute("aria-hidden", "true");
  sprite.style.setProperty("--ag-x", `${index % 6 * 20}%`);
  sprite.style.setProperty("--ag-y", `${Math.floor(index / 6) * 20}%`);
  return sprite;
}

export function handSprite(type) {
  const move = cardMoves.get(type);
  return move ? attackSprite(move) : troopSprite(type);
}
