import {cardOf, typeOf} from "../../game/showdown/cards.js";
import {choicePrompts} from "../../game/showdown/arc-cardplay-rules.js";
import {applyAction, attackOf, legalActions, opponent, playTurn, viewFor} from "../../game/showdown/rules.js";
import {presentEvent} from "../../game/showdown/presenter.js";
import {actionLabel, ARC_PLANS, cardText, createArcDuel, factions, printed} from "../../match/showdown-arc-cardplay.js";
import {appendRecruitPortrait} from "./arc-recruit-portrait.js";

const make = (tag, text = "", cls = "") => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  node.textContent = text;
  return node;
};
function button(text, click, cls) {
  const el = make("button", text, cls);
  el.type = "button";
  el.addEventListener("click", click);
  return el;
}
const name = id => cardOf(id).name;
const eventText = event => event.type === "arc" ? `${factions[event.side]} · ${event.text}` : presentEvent(event);
const art = {"sundown-mesa": [248, 534, 316, 170], "veiled-coast": [590, 534, 313, 170], "frostcrown-divide": [928, 534, 321, 170]};

function landscape(arc) {
  const [x, y, w, h] = art[arc.id];
  const scene = make("div", "", "acp-scene");
  scene.style.backgroundSize = `${1672 / w * 100}% ${941 / h * 100}%`;
  scene.style.backgroundPosition = `${x / (1672 - w) * 100}% ${y / (941 - h) * 100}%`;
  scene.setAttribute("role", "img");
  scene.setAttribute("aria-label", arc.battlefield.split(".")[0]);
  return scene;
}

export function arcCardplay({standalone = false} = {}) {
  const dialog = make("dialog", "", "acp");
  dialog.setAttribute("aria-labelledby", "acp-title");
  document.body.append(dialog);
  let arc, state, seat, selected, log, opener, prepared = true;

  function open(plan, source) {
    arc = plan ?? ARC_PLANS[0];
    opener = source;
    state = null;
    if (!dialog.open) dialog.showModal();
    render();
  }
  function menu() {
    state = null;
    selected = null;
    render();
    dialog.querySelector('[aria-current="page"]')?.focus();
  }
  function start(side) {
    seat = side;
    const seed = prepared ? 7 : crypto.getRandomValues(new Uint32Array(1))[0];
    state = createArcDuel(arc.id, seed, {first: prepared || seed % 2 === 0 ? side : opponent(side), prepared});
    selected = null;
    log = [prepared ? "Practice opening. Both sides have a prepared hand." : "Both decks were shuffled."];
    advanceBot();
    render(true);
  }
  function advanceBot() {
    if (state.result || state.active === seat) return;
    const move = playTurn(state);
    state = move.state;
    log.push(...move.events.map(eventText));
  }
  function play(action) {
    const applied = applyAction(state, action);
    state = applied.state;
    log.push(...applied.events.map(eventText));
    selected = null;
    advanceBot();
    render(true);
  }

  function heading(parent) {
    const head = make("header", "", "acp-head");
    const title = make("h1", arc.name);
    title.id = "acp-title";
    const group = make("div");
    group.append(make("small", `Showdown / Arc ${arc.numeral}`), title);
    head.append(group);
    if (state) head.append(button("Card guide", menu));
    if (standalone) {
      const nav = make("nav", "", "acp-project-links");
      nav.setAttribute("aria-label", "Project links");
      for (const [label, href] of [["Play Showdown", "https://alejandro-publius.github.io/cowboys-vs-wizards/"], ["Source", "https://github.com/alejandro-publius/cowboys-vs-wizards"]]) {
        const link = make("a", label);
        link.href = href;
        nav.append(link);
      }
      head.append(nav);
    } else {
      head.append(button("Close", () => dialog.close()));
    }
    parent.append(head);
  }
  function duelOptions() {
    const details = make("details", "", "acp-duel-options");
    details.append(make("summary", "Play a duel"));
    const settings = make("label", "Deal ", "acp-deal");
    const select = make("select");
    for (const [value, text] of [["practice","Practice opening"],["shuffle","Shuffled opening"]]) {
      const option = make("option", text); option.value = value; select.append(option);
    }
    select.value = prepared ? "practice" : "shuffle";
    select.onchange = () => { prepared = select.value === "practice"; };
    settings.append(select);
    const controls = make("div", "", "acp-buttons");
    controls.append(button("Play as Cowboys", () => start("cowboy"), "acp-primary"), button("Play as Wizards", () => start("wizard")));
    details.append(settings, controls);
    return details;
  }

  function guide(parent) {
    const nav = make("nav", "", "acp-nav");
    nav.setAttribute("aria-label", "Expansion arcs");
    for (const plan of ARC_PLANS) {
      const tab = button(`${plan.numeral} · ${plan.name}`, () => { arc = plan; render(); dialog.querySelector('[aria-current="page"]').focus(); });
      if (plan === arc) tab.setAttribute("aria-current", "page");
      nav.append(tab);
    }
    const columns = make("div", "", "acp-guide");
    const intro = make("section", "", "acp-intro");
    intro.append(landscape(arc), make("h2", arc.theme), make("p", arc.decision));
    const supplies = make("details", "", "acp-supplies");
    supplies.append(make("summary", "Lands and utilities"));
    const supplyList = make("dl");
    for (const entry of arc.cards.filter(card => card.kind !== "troop")) {
      supplyList.append(make("dt", entry.name), make("dd", cardText(entry.id)));
    }
    supplies.append(supplyList);
    intro.append(supplies, duelOptions());

    const roster = make("section", "", "acp-roster");
    roster.setAttribute("aria-label", `${arc.name} recruits`);
    const list = make("ul", "", "acp-recruits");
    for (const entry of arc.cards.filter(card => card.kind === "troop")) {
      const card = cardOf(entry.id);
      const item = make("li", "", "acp-recruit");
      appendRecruitPortrait(item, entry.id, true);
      item.append(make("small", `${factions[card.side]} · ${printed(entry.id)}`),
        make("h3", entry.name), make("p", entry.profile), make("p", cardText(entry.id), "acp-rule"));
      list.append(item);
    }
    roster.append(list);
    columns.append(intro, roster);
    parent.append(nav, columns);
  }

  function board(parent, view, side) {
    const player = view.sides[side], yours = side === seat;
    const zone = make("section", "", "acp-zone");
    zone.append(make("h3", `${factions[side]} · ${player.base} Base orbs`));
    zone.append(make("small", `${player.deckCount} in deck · ${player.handCount} in hand · ${player.trapCount} set`));
    const slots = make("div", "", "acp-slots");
    player.board.forEach((troop, slot) => {
      if (!troop) { slots.append(make("span", `Empty slot ${slot + 1}`, "acp-empty")); return; }
      const choose = () => { selected = {zone: yours ? "troop" : "enemy", slot}; render(true); };
      const tile = button(name(troop.cardId), choose, "acp-card");
      appendRecruitPortrait(tile, troop.cardId);
      tile.append(make("small", `${attackOf(view, troop)} attack · ${troop.health} orbs`));
      if (troop.scorch) tile.append(make("strong", `Scorch · ${troop.scorch} turn${troop.scorch === 1 ? "" : "s"}`, "acp-burn"));
      if (troop.cover) tile.append(make("small", "In cover"));
      if (troop.stunned) tile.append(make("small", "Stunned"));
      if (selected?.zone === (yours ? "troop" : "enemy") && selected.slot === slot) tile.setAttribute("aria-pressed","true");
      slots.append(tile);
    });
    zone.append(slots); parent.append(zone);
  }

  function actionPanel(parent, view, actions) {
    const panel = make("section", "", "acp-action");
    panel.tabIndex = -1;
    panel.setAttribute("aria-label","Current decision");
    const kind = state.arc.choice;
    let moves = [], title, text;
    if (state.result) {
      title = state.result.winner ? `${factions[state.result.winner]} win` : "Draw";
      text = `Duel finished on turn ${state.turn}.`;
    } else if (kind) {
      title = choicePrompts[kind];
      moves = actions;
    } else if (selected) {
      const own = view.sides[seat];
      const {zone, slot, id} = selected;
      const cardId = zone === "hand" ? id : view.sides[zone === "enemy" ? opponent(seat) : seat].board[slot].cardId;
      title = name(cardId); text = cardText(cardId);
      moves = actions.filter(a => zone === "hand" ? a.cardId === id : zone === "troop" && ["attack", "cover"].includes(a.type) && a.slot === slot);
      if (zone === "troop" && own.board[slot].attacked) text += " This troop has acted.";
      if (zone === "hand" && !moves.length) text += " No legal play for this card now.";
    } else {
      title = `Your turn · ${state.turn}`;
      text = "Choose a card from your hand or a troop on the board.";
    }
    panel.append(make("h3",title));
    if (text) panel.append(make("p",text));
    const controls = make("div", "", "acp-buttons");
    for (const action of moves) {
      const el = button(actionLabel(state, action), () => play(action), "acp-primary");
      el.dataset.action = action.type;
      controls.append(el);
    }
    if (!kind && !state.result) {
      const end = actions.find(a => a.type === "end");
      controls.append(button("End turn", () => play(end)));
    }
    if (state.result) controls.append(button("Play another duel", menu));
    panel.append(controls);
    parent.append(panel);
  }

  function duel(parent) {
    const view = viewFor(state, seat), own = view.sides[seat];
    const game = make("div", "", "acp-game");
    const field = make("div", "", "acp-field");
    const panorama = make("div", "", "acp-panorama");
    panorama.append(landscape(arc));
    field.append(panorama);
    board(field, view, opponent(seat));
    if (view.location) field.append(make("p", `${name(view.location.cardId)} · ${cardText(view.location.cardId)}`, "acp-location"));
    board(field, view, seat);
    const hand = make("section", "", "acp-hand");
    hand.append(make("h3", "Your hand"));
    const cards = make("div", "", "acp-hand-row");
    // Core legal actions name the first copy of each card type. Map duplicate hand cards onto that play.
    for (const id of own.hand) {
      const canonical = own.hand.find(each => typeOf(each) === typeOf(id));
      const tile = button(name(id), () => { selected = {zone: "hand", id: canonical}; render(true); }, "acp-card");
      appendRecruitPortrait(tile, id);
      tile.dataset.card = typeOf(id);
      tile.append(make("small", printed(id)));
      if (selected?.zone === "hand" && selected.id === canonical) tile.setAttribute("aria-pressed","true");
      cards.append(tile);
    }
    hand.append(cards); field.append(hand);
    const side = make("div", "", "acp-side");
    const actions = state.result ? [] : legalActions(state);
    actionPanel(side, view, actions);
    const history = make("section", "", "acp-history");
    history.append(make("h3","Duel log"));
    const lines = make("ol");
    for (const line of log.slice(-8).reverse()) lines.append(make("li", line));
    history.append(lines); side.append(history);
    for (const faction of [seat, opponent(seat)]) {
      const grave = make("details");
      const discard = view.sides[faction].discard;
      grave.append(make("summary", `${factions[faction]} graveyard · ${discard.length}`), make("p", discard.map(name).join(", ") || "Empty"));
      side.append(grave);
    }
    game.append(field, side);
    parent.append(game);
  }
  function render(focusDecision = false) {
    const shell = make("div", "", "acp-shell");
    heading(shell);
    if (state) duel(shell); else guide(shell);
    dialog.replaceChildren(shell);
    if (focusDecision) {
      const decision = dialog.querySelector(".acp-action");
      decision?.focus({preventScroll: true});
      if (matchMedia("(max-width:680px)").matches) decision?.scrollIntoView({block: "nearest"});
    }
  }
  dialog.addEventListener("close", () => opener?.focus({preventScroll:true}));
  if (standalone) dialog.addEventListener("cancel", e => { e.preventDefault(); if (state) menu(); });
  return open;
}
