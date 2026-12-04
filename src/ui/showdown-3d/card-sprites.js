import { ATTACK_MOVES } from "./attack-gallery-data.js";

const drawnSprites = new Set(["boot-trick", "scorpion-sting", "canteen-shootout", "buffalo-stampede", "dry-bones"]);
const journalCells = [...ATTACK_MOVES.filter(move => !drawnSprites.has(move.id)).map(move => move.id), "cowboy-hat", "wizard-hat"];

export function attackSprite(id) {
  const index = journalCells.indexOf(id);
  const sprite = document.createElement("span");
  sprite.className = "ag-sprite";
  sprite.setAttribute("aria-hidden", "true");
  if (drawnSprites.has(id)) {
    sprite.classList.add("ag-" + id);
    return sprite;
  }
  sprite.style.setProperty("--ag-x", `${index % 6 * 20}%`);
  sprite.style.setProperty("--ag-y", `${Math.floor(index / 6) * 20}%`);
  return sprite;
}
