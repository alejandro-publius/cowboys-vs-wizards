import {attacksFor, chargeLeft} from "../../game/showdown/attack-moves.js";
import {cardOf, TYPES} from "../../game/showdown/cards.js";
import {attackOf} from "../../game/showdown/rules.js";
import {attackSprite} from "./card-sprites.js";

function element(tag, className, text) {
  const node = document.createElement(tag);
  node.className = className;
  if (text) node.textContent = text;
  return node;
}

export function attackGlyph(move) {
  if (move.icon) return attackSprite(move.icon);
  const mark = element("span", "attack-glyph", "✦");
  mark.setAttribute("aria-hidden", "true");
  return mark;
}

export function attackTargetHint(move) {
  if (move.stampede) return "Needs Mounted Billy and an exact finishing hit on one of three enemy troops.";
  if (move.foe) return `Needs ${move.finisher ? "a finishing hit on " : ""}an exposed ${TYPES[move.foe].name}.`;
  return "Needs an exposed enemy troop.";
}

function badgeState(view, troop, move, legal) {
  if (legal) return {kind: "ready", mark: "✓", label: "Ready"};
  const basic = move.id === "attack";
  const remaining = basic ? 0 : chargeLeft(view.turn, troop, move);
  if (remaining) return {kind: "charging", mark: remaining, label: `${remaining} ${remaining === 1 ? "turn" : "turns"} to charge`};
  if (troop.attacked) return {kind: "spent", mark: "–", label: "Already acted this turn"};
  if (troop.stunned) return {kind: "blocked", mark: "–", label: "Stunned"};
  if (attackOf(view, troop) <= 0) return {kind: "blocked", mark: "–", label: "No attack power"};
  if (view.turn === 1 || (!troop.ready && troop.arrived === view.turn)) {
    return {kind: "charging", mark: 1, label: "Ready next turn"};
  }
  return {kind: "blocked", mark: "–", label: basic ? "No legal target" : attackTargetHint(move)};
}

export function bindAttackBadges(choices) {
  const tray = element("div", "attack-badges");
  const readout = element("p", "attack-badges-readout");
  readout.setAttribute("aria-hidden", "true");
  const rail = element("div", "attack-badges-rail");
  rail.setAttribute("role", "group");
  const scroller = element("div", "attack-badges-scroll");
  const scrollButton = (direction, label) => {
    const button = element("button", "attack-badges-page", direction < 0 ? "‹" : "›");
    button.type = "button";
    button.setAttribute("aria-label", label);
    button.onclick = () => rail.scrollBy({left: direction * rail.clientWidth});
    return button;
  };
  const previous = scrollButton(-1, "Previous attack badges");
  const next = scrollButton(1, "More attack badges");
  scroller.append(previous, rail, next);
  tray.hidden = true;
  tray.append(readout, scroller);
  choices.append(tray);
  let seen, selected;

  const describe = button => { readout.textContent = button?.title ?? ""; };
  for (const event of ["pointerover", "focusin"]) {
    rail.addEventListener(event, e => describe(e.target.closest("button") ?? selected));
  }
  for (const event of ["pointerleave", "focusout"]) rail.addEventListener(event, () => describe(selected));
  function scrollState() {
    previous.disabled = rail.scrollLeft < 1;
    next.disabled = rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 1;
  }
  rail.addEventListener("scroll", scrollState, {passive: true});
  new ResizeObserver(scrollState).observe(rail);

  function clear() {
    tray.hidden = true;
    rail.replaceChildren();
    seen = selected = null;
  }

  function paint(view, {slot, move, options} = {}) {
    const troop = view.attackCharges && !view.result && view.active === view.viewer && view.sides[view.viewer].board[slot];
    if (!troop) return clear();
    const same = seen === troop.cardId;
    const scroll = same ? rail.scrollLeft : 0;
    seen = troop.cardId;
    tray.hidden = false;
    rail.setAttribute("aria-label", `${cardOf(troop.cardId).name}'s attacks`);
    const available = new Set(options.filter(action => action.type === "attack" && action.slot === slot).map(action => action.move ?? "attack"));
    const attacks = attacksFor(troop.cardId);
    previous.hidden = next.hidden = attacks.length <= 3;
    rail.replaceChildren(...attacks.map(attack => {
      const state = badgeState(view, troop, attack, available.has(attack.id));
      const button = element("button", "attack-badge");
      const current = attack.id === (move ?? "attack");
      button.type = "button";
      button.dataset.attackMove = attack.id;
      button.dataset.chargeState = state.kind;
      button.disabled = state.kind !== "ready";
      button.setAttribute("aria-pressed", String(current && !button.disabled));
      button.title = `${attack.label} · ${state.label}${attack.bonus ? ` · +${attack.bonus} attack` : ""}`;
      button.setAttribute("aria-label", button.title);
      const mark = element("span", "attack-badge-status", state.mark);
      mark.setAttribute("aria-hidden", "true");
      button.append(attackGlyph(attack), mark);
      if (current) selected = button;
      return button;
    }));
    rail.scrollLeft = scroll;
    scrollState();
    describe(selected);
  }
  return {paint, clear};
}
