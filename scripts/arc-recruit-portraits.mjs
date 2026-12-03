import {readFile} from "node:fs/promises";
import arcs from "../tasks/showdown-updates/arcs/plan.json" with {type: "json"};

// Embed each existing portrait once so local and hosted builds can open the cast offline.
export async function loadRecruitPortraits() {
  const recruits = arcs.flatMap(arc => arc.cards.filter(card => card.kind === "troop"));
  const entries = await Promise.all(recruits.map(async ({id}) => {
    const source = new URL(`../assets/menu/attack-gallery/arcs/${id}.webp`, import.meta.url);
    return [id, `data:image/webp;base64,${await readFile(source, "base64")}`];
  }));
  return Object.fromEntries(entries);
}
