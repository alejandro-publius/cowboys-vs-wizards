import { ATTACK_MOVES } from "./attack-gallery-data.js";

const journalCells = [...ATTACK_MOVES.filter(move => !move.icon).map(move => move.id), "cowboy-hat", "wizard-hat"];

export function attackSprite(id) {
  const index = journalCells.indexOf(ATTACK_MOVES.find(move => move.id === id)?.icon ?? id);
  const sprite = document.createElement("span");
  sprite.className = "ag-sprite";
  sprite.setAttribute("aria-hidden", "true");
  sprite.style.setProperty("--ag-x", `${index % 6 * 20}%`);
  sprite.style.setProperty("--ag-y", `${Math.floor(index / 6) * 20}%`);
  return sprite;
}
