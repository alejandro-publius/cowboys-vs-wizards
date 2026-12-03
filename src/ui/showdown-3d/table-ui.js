import { EFFECTS, KEYWORDS, RARITY, cardOf, typeOf, tributes } from "../../game/showdown/cards.js";
import { portrait as cardArtwork } from "./gallery.js";
import {arcPortrait} from "./update-arcs.js";
import { bindAttackForecasts } from "./attack-forecasts.js";
import { handSprite } from "./card-sprites.js";

import { FRAMES } from "../card-frames.js";

export { cardArtwork };

// Only shorten the visual copy. Keyboard target descriptions and the cover tooltip use the public prompt.
export function compactSelectionPrompt(text, evenFight = false) {
  if (!/^(Choose|A Guard|No enemy|This troop)/.test(text)) return "";
  if (text.startsWith("Choose a tribute for ")) {
    return text
      .replace(/^Choose a tribute for (.+?)\./, "$1 tribute")
      .replace(/ Pay ([^:]+): /g, " · $1 → ")
      .replaceAll(" returns with 1 orb.", " (1 orb)")
      .replaceAll("no Undead to return.", "no Undead")
      .replace(" The Wizard fills your last slot, so nothing returns.", " · Last slot · nothing returns");
  }
  return text
    .replace("Choose what to attack.", "Pick attack target")
    .replace("No enemy troops: strike the Base.", "Strike Base")
    .replace("A Guard stands in the way: attack it first.", "Attack a Guard")
    .replace("This troop cannot attack now.", "Cannot attack")
    .replace(" A face-down trap springs before damage.", " · trap before damage")
    .replace(" Or take cover:", " · or take cover:")
    .replace(" Take cover:", " · Take cover:")
    .replace("cover: until your next turn it keeps extra damage off your Base, but it will not hit back.", "cover")
    .replace(" Spells cannot hit a troop in cover.", " (avoids spells)")
    .replace(" You can also select another troop.", " or switch troops")
    .replace(/^Choose an enemy troop for (.+)\.$/, evenFight ? "$1 · Pick an uncovered enemy troop" : "$1 · Pick an enemy troop")
    .replace(/^Choose one of your troops to carry (.+)\.$/, "$1 · Pick your troop")
    .replace(/^Choose (\d+) of your troops to send to the graveyard as payment for (.+)\.$/, "$2 · Pay with $1 of your troops");
}

const el = (tag, cls, word) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (word) node.textContent = word;
  return node;
};

function effectBadge(card) {
  const effect = EFFECTS[card.effect];
  if (card.kind === "gear") return effect.attack ? `◇ +${effect.attack} ⚔︎` : `◇ +${effect.orbs} ●`;
  if (card.kind === "location") return `▰ ${effect.tag} +1`;
  switch (card.effect) {
    case "shot": return "✦ −1 ●";
    case "tie": return "✦ Stun";
    case "hellfire": return "✦ Foes −1 ●";
    case "ward": return "✦ Ward 1";
    case "snare": return "△ −2 ●";
    case "hex": return "△ Cancel";
  }
}

// The printed badge stays short. These rulings accompany the catalog text in the hand inspector.
function handRuling(card, evenFight) {
  if (card.keys?.includes("raise")) return "Pay tributes first. The returned troop needs an open slot.";
  if (card.kind === "gear") return "Choose one of your troops to carry it.";
  if (card.kind === "location") return "Applies to both sides. Replaces the location in play.";
  if (card.kind === "trap") return "Set face down. The oldest trap springs first, one per attack, even against the Base.";
  if (card.effect === "hellfire") return "Hits Ghostly troops because it chooses no target.";
  if (card.effect === "ward") return "Needs one of your troops on the board. Troops that arrive later get no ward.";
  if (EFFECTS[card.effect]?.target) {
    const restriction = evenFight ? "Cannot target Ghostly troops or troops in cover." : "Cannot target Ghostly troops.";
    return card.effect === "tie" ? restriction + " Choose a troop that is not already stunned." : restriction;
  }
  return "";
}

function statBadge(stat, text) {
  const badge = el("span", "table-card-badge", text);
  badge.dataset.stat = stat;
  return badge;
}

export function paintedFace(type, details = false, inHand = false, battlefield) {
  const card = cardOf(type);
  if (card.previewArc && card.previewArc !== battlefield) throw new Error("Missing Showdown illustration: " + type);
  const face = el("span", "table-card-face");
  face.dataset.cardType = type;
  face.setAttribute("aria-hidden", "true");
  const title = el("span", "table-card-title", card.name);
  const artwork = card.previewArc ? arcPortrait(type) : cardArtwork(type);
  if (inHand && artwork && !card.previewArc) {
    const sprite = handSprite(type);
    if (sprite) {
      artwork.dataset.handArt = card.kind;
      artwork.append(sprite);
    }
  }
  const notes = el("span", "table-card-copy");
  if (card.previewArc) {
    artwork?.classList.add("sd-card-art");
    notes.append(el("span", "table-card-rule", artwork ? "Provisional portrait" : "Art pending"));
  }
  if (card.kind === "troop") {
    const tags = artwork ?? notes;
    tags.append(el("span", "table-card-kind", card.tag));
    const cost = tributes(type);
    if (cost) tags.append(statBadge("tribute", `★${cost}`));
    const stats = el("span", "table-card-stats");
    stats.append(statBadge("attack", `⚔︎${card.attack}`), statBadge("health", `●${card.health}`));
    notes.append(stats);
    if (card.keys.length) notes.append(el("span", "table-card-rule", card.keys.map(key => KEYWORDS[key][0]).join(" · ")));
  } else {
    notes.append(el("span", "table-card-rule", effectBadge(card)));
  }
  if (details) {
    const frame = FRAMES[card.kind];
    const seal = el("span", "hand-type-seal", frame.mark);
    seal.append(el("span", "hand-frame-name", " " + frame.line));
    (artwork ?? notes).append(seal);
    notes.append(el("span", "hand-rarity", RARITY[card.rarity][0]));
  }
  face.append(title);
  if (artwork) face.append(artwork);
  face.append(notes);
  return face;
}

export function paintCardFaces(root, selector, evenFight = false, battlefield) {
  for (const card of root.querySelectorAll(selector)) {
    if (card.querySelector(".table-card-face")) continue;
    const type = card.dataset.face ?? card.dataset.choose ?? card.dataset.opened ?? typeOf(card.dataset.card);
    const spec = cardOf(type);
    const inHand = card.dataset.card !== undefined;
    const original = el("span", "table-card-original");
    for (const part of [...card.childNodes]) original.append(part, " ");
    if (inHand) {
      for (const key of original.querySelectorAll(".sd-key[title]")) key.append(". " + key.title);
      const ruling = handRuling(spec, evenFight);
      if (ruling) original.append(el("span", "sd-note", ruling));
      original.id = "table-rule-" + card.dataset.card;
      card.setAttribute("aria-label", "Play " + spec.name);
      card.setAttribute("aria-describedby", original.id);
    } else {
      card.title = original.textContent.replace(/\s+/g, " ").trim();
    }
    const painted = paintedFace(type, true, inHand, battlefield);
    card.append(original, painted);
    card.classList.add("table-card-painted", spec.rarity);
    card.classList.toggle("table-captured", type.startsWith("cowboy-captured-"));
  }
}

function bindHandRules(table, hand) {
  const details = el("details", "table-hand-rules");
  const summary = el("summary", "", "Hand rules");
  const list = el("div", "table-hand-rule-list");
  list.tabIndex = 0;
  list.setAttribute("role", "region");
  list.setAttribute("aria-label", "Rules for cards in your hand");
  const close = el("button", "", "Close hand rules");
  close.type = "button";
  close.dataset.closeHandRules = "";
  details.append(summary, list);
  details.hidden = true;
  table.after(details);

  const preview = el("div", "table-hand-preview");
  preview.id = "table-hand-preview";
  preview.setAttribute("role", "tooltip");
  preview.hidden = true;
  let previewCard = null;
  function showPreview(card) {
    if (details.open || details.hidden) card = null;
    if (card === previewCard) return;
    if (previewCard) previewCard.setAttribute("aria-describedby", "table-rule-" + previewCard.dataset.card);
    previewCard = card;
    preview.hidden = !card;
    preview.replaceChildren();
    if (!card) return;
    preview.append(...card.querySelector(".table-card-original").cloneNode(true).childNodes);
    card.setAttribute("aria-describedby", preview.id);
    const box = card.getBoundingClientRect();
    preview.style.setProperty("--card-center", box.left + box.width / 2 - hand.getBoundingClientRect().left + "px");
  }
  hand.addEventListener("pointerover", (event) => {
    const card = event.target.closest("[data-card]");
    if (event.pointerType !== "touch" && card && !card.contains(event.relatedTarget)) showPreview(card);
  });
  hand.addEventListener("pointerleave", () => showPreview(hand.querySelector("[data-card]:focus-visible")));
  hand.addEventListener("focusin", (event) => {
    if (event.target.matches("[data-card]:focus-visible")) showPreview(event.target);
  });
  hand.addEventListener("focusout", () => showPreview(hand.querySelector("[data-card]:hover")));
  details.addEventListener("toggle", () => { if (details.open) showPreview(null); });
  function closeList() {
    details.open = false;
    summary.focus();
  }
  close.onclick = (event) => {
    event.stopPropagation();
    closeList();
  };
  // Escape dismisses inspection before the duel gets a chance to cancel a pending attack.
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || (!details.open && !previewCard) || event.target.closest?.("dialog[open]")) return;
    event.preventDefault();
    event.stopPropagation();
    if (details.open) closeList();
    else showPreview(null);
  }, true);
  document.addEventListener("pointerdown", (event) => {
    if (details.open && !details.contains(event.target)) details.open = false;
  });
  details.addEventListener("focusout", (event) => {
    if (event.relatedTarget && !details.contains(event.relatedTarget)) details.open = false;
  });

  return (cards) => {
    showPreview(null);
    list.replaceChildren();
    details.hidden = cards.length === 0;
    if (details.hidden) {
      details.open = false;
      preview.remove();
      return;
    }
    hand.append(preview);
    list.append(close);
    for (const card of cards) {
      const rule = el("p");
      rule.append(...card.querySelector(".table-card-original").cloneNode(true).childNodes);
      list.append(rule);
    }
  };
}

export function bindTableUI(root) {
  const table = root.querySelector("#sd-table");
  const field = root.querySelector("#sd-field");
  const prompt = el("p", "table-selection");
  const choices = el("div", "table-pick");
  choices.append(prompt);
  const forecasts = bindAttackForecasts(root, choices);
  const turn = el("p", "table-turn");
  const turnVenue = el("span", "table-turn-venue");
  const turnNumber = el("span");
  turn.append(turnVenue, turnNumber);
  // A best of three's game and tally, copied from the status line, which screen readers already hear.
  const series = el("p", "table-series");
  const headline = el("p", "table-award");
  for (const node of [prompt, turn, series, headline]) node.setAttribute("aria-hidden", "true");
  field.append(turn, series, choices, headline);
  const nav = root.querySelector("header");
  const goHome = nav.querySelector("#sd-home");
  const status = root.querySelector("#sd-status");
  const originalPrompt = root.querySelector("#sd-prompt");
  const cover = root.querySelector("#sd-cover");
  const hand = root.querySelector("#sd-hand");
  const result = root.querySelector("#sd-result");
  const showHandRules = bindHandRules(table, hand);

  function finish() {
    headline.hidden = !root.classList.contains("table-resolved");
    hand.inert = !headline.hidden;
  }

  function restoreBoard() {
    forecasts.clear();
    hand.inert = false;
    table.classList.remove("table-resolved");
    root.classList.remove("table-resolved");
    if (!goHome.matches("[data-return-wanted], [data-return-book], [data-return-title]")) goHome.textContent = "Back to camp";
    prompt.textContent = "";
    cover.removeAttribute("title");
    prompt.hidden = turn.hidden = series.hidden = headline.hidden = true;
  }

  return {
    paint(view, battlefield) {
      const ended = Boolean(view.result);
      paintCardFaces(root, "#sd-hand [data-card], #sd-result [data-choose], #sd-result [data-face]", view.evenFight, battlefield);
      const handCards = [...hand.querySelectorAll("[data-card]")];
      showHandRules(ended ? [] : handCards);
      if (!root.classList.contains("sd-diorama")) return;
      table.classList.toggle("table-resolved", ended);
      root.classList.toggle("table-resolved", ended);
      handCards.forEach((button, i) => {
        const fan = i - (handCards.length - 1) / 2;
        button.style.setProperty("--fan", fan * 2.1 + "deg");
        button.style.setProperty("--lift", Math.abs(fan) * 3 + "px");
      });
      const added = [...result.querySelectorAll(".sd-good")].find((line) =>
        line.textContent.startsWith("Added "),
      );
      const location = field.dataset.battlefield !== "boot-hill" ? status.textContent.split(" · ")[0] : "";
      turnVenue.textContent = location ? `${location} · ` : "";
      turnNumber.textContent = `Turn ${view.turn}`;
      turn.hidden = ended;
      series.textContent = status.querySelector("[data-series]")?.textContent ?? "";
      series.hidden = !series.textContent;
      forecasts.paint(view);
      headline.textContent = result.querySelector("[data-capture-title]")?.textContent ?? (result.querySelector("[data-choose]")
        ? "Choose a card"
        : (added?.textContent.split(":")[0] ?? status.textContent.split(" · ")[0]));
      if (!goHome.matches("[data-return-wanted], [data-return-book], [data-return-title]")) goHome.textContent = "Camp";
      prompt.textContent = ended || root.hasAttribute("data-ride-choice") ? "" : compactSelectionPrompt(originalPrompt.textContent, view.evenFight);
      prompt.hidden = !prompt.textContent;
      cover.title = cover.hidden || ended ? "" : originalPrompt.textContent;
      finish();
    },
    restoreBoard,
    clear() {
      restoreBoard();
      showHandRules([]);
    },
  };
}
