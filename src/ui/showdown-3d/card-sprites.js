import { ATTACK_MOVES } from "./attack-gallery-data.js";

const journalCells = [...ATTACK_MOVES.filter(move => move.id !== "boot-trick").map(move => move.id), "cowboy-hat", "wizard-hat"];

export function attackSprite(id) {
  const index = journalCells.indexOf(id);
  const sprite = document.createElement("span");
  sprite.className = "ag-sprite";
  sprite.setAttribute("aria-hidden", "true");
  if (id === "boot-trick") {
    sprite.classList.add("ag-boot-trick");
    return sprite;
  }
  sprite.style.setProperty("--ag-x", `${index % 6 * 20}%`);
  sprite.style.setProperty("--ag-y", `${Math.floor(index / 6) * 20}%`);
  return sprite;
}
