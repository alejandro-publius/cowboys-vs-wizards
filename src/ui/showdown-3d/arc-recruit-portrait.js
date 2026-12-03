import {typeOf} from "../../game/showdown/cards.js";
import arcs from "../../../tasks/showdown-updates/arcs/plan.json" with {type: "json"};

const recruits = new Map(arcs.flatMap(arc => arc.cards
  .filter(card => card.kind === "troop")
  .map(card => [card.id, card])));
const embedded = typeof __CVW_ARC_PORTRAITS__ === "undefined" ? {} : __CVW_ARC_PORTRAITS__;

export function appendRecruitPortrait(parent, cardId, describe = false) {
  const id = typeOf(cardId);
  const recruit = recruits.get(id);
  if (!recruit) return;
  const img = document.createElement("img");
  img.className = "arc-recruit-portrait";
  img.alt = describe ? recruit.portraitAlt : "";
  img.decoding = "async";
  img.src = embedded[id] ?? `assets/menu/attack-gallery/arcs/${id}.webp`;
  parent.append(img);
}
