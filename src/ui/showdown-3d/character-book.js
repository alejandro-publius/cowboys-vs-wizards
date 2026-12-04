import { EFFECTS, KEYWORDS, TYPES, tributes } from "../../game/showdown/cards.js";
import { BOUNTIES } from "../../game/showdown/progress.js";
import { ATTACK_LOADOUT_SIZE, attacksFor, equippedAttacksFor } from "../../game/showdown/attack-moves.js";
import { attackPreviews } from "./attack-preview.js";
import { attackSprite } from "./card-sprites.js";
import { attackGlyph } from "./attack-badges.js";

const shelves = [
  ["all", "All cards"], ["cowboy", "Cowboys", "cowboy-hat"], ["wizard", "Wizards", "wizard-hat"], ["bounties", "Bounties", "lantern"],
];
const kinds = [
  ["troop", "Troops", "cowboy-sheriff"], ["spell", "Spells", "wizard-hellfire"], ["trap", "Traps", "cowboy-bear-trap"],
  ["gear", "Gear", "cowboy-six-shooter"], ["location", "Locations", "wizard-boneyard"],
];
const bounties = new Set(BOUNTIES.flatMap(bill => [bill.boss, bill.reward]));
const entries = Object.entries(TYPES);
const roster = [...entries.filter(([, card]) => card.kind === "troop"), ...entries.filter(([, card]) => card.kind !== "troop")];

function onShelf([id, card], side) {
  return side === "all" || card.side === side || (side === "bounties" && bounties.has(id));
}

export function bookSpread(side, page, id, kind, compact = false) {
  const cards = roster.filter(entry => onShelf(entry, side) && (!kind || entry[1].kind === kind));
  const size = compact ? 6 : 12;
  const leaves = Math.ceil(cards.length / size);
  const index = id ? cards.findIndex(([type]) => type === id) : -1;
  page = index >= 0 ? Math.floor(index / size) : Math.max(0, Math.min(page, leaves - 1));
  return {page, leaves, visible: cards.slice(page * size, (page + 1) * size)};
}

export function setBookMove(button, selected, openReplay) {
  const [move] = attackPreviews(selected);
  button.hidden = !move;
  if (!move) {
    button.onclick = null;
    return;
  }
  const card = TYPES[selected];
  let verb = "Attack";
  if (card.kind !== "troop") verb = "Cast";
  else if (move[0] === "guard") verb = "Guard";
  else if (card.keys.includes("sweep")) verb = "Sweep";
  button.textContent = verb;
  button.setAttribute("aria-label", `${verb} with ${card.name}`);
  button.onclick = () => {
    button.focus({preventScroll: true});
    openReplay(selected);
  };
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function mountCharacterBook(title, duel, {ownedBySide, attackLoadouts, openReplay, portrait, handFace}) {
  const book = element("dialog", "character-book");
  book.setAttribute("aria-labelledby", "field-guide-title");
  book.innerHTML = `
    <div class="ag-shell book-cover">
      <header class="ag-heading book-heading">
        <span class="ag-brand" aria-hidden="true"></span>
        <h2 class="ag-title" id="field-guide-title">Character book</h2>
        <span class="ag-mesa" aria-hidden="true"></span>
        <button class="ag-close book-close" type="button" aria-label="Close character book">×</button>
      </header>
      <div class="ag-body book-body">
        <nav class="ag-filters book-tabs" aria-label="Card collections">
          <span class="ag-lantern" aria-hidden="true"></span>
        </nav>
        <section class="ag-grid book-grid" aria-label="Card index"></section>
        <section class="ag-inspector book-entry" aria-labelledby="book-character-name">
          <h3 id="book-character-name" aria-live="polite"></h3>
          <figure class="book-hero"></figure>
          <div class="book-info">
            <p class="ag-kind book-faction"></p>
            <p class="book-description"></p>
            <div class="book-inspectors">
              <details class="book-attacks">
                <summary>Attacks</summary>
                <div class="book-notes book-attack-notes">
                  <p class="book-attack-count" role="status"></p>
                  <ul class="book-attack-list" aria-label="Attack Charge trial moves"></ul>
                </div>
              </details>
              <details class="book-details">
                <summary>Card details</summary>
                <div class="book-notes">
                  <dl class="book-stats" aria-label="Troop stats"></dl>
                  <div class="book-rule"></div>
                  <p class="book-ownership"></p>
                  <button class="book-models" type="button">3D models</button>
                </div>
              </details>
            </div>
          </div>
          <div class="book-moves">
            <button class="ag-replay book-practice" type="button" hidden>Play card</button>
            <button class="book-watch" type="button" hidden></button>
          </div>
        </section>
      </div>
      <footer class="ag-footer book-footer">
        <span class="ag-reel-tag">Card types</span>
        <div class="book-kinds" role="group" aria-label="Filter by card type"></div>
        <nav class="book-pages" aria-label="Card index pages">
          <button type="button" aria-label="Previous page">‹</button><span aria-live="polite"></span><button type="button" aria-label="Next page">›</button>
        </nav>
      </footer>
    </div>`;
  document.body.append(book);
  const find = selector => book.querySelector(selector);
  const grid = find(".book-grid");
  const watch = find(".book-watch");
  const practice = find(".book-practice");
  let goPractice, canPractice, reopenOrigin;
  const ownership = find(".book-ownership");
  const details = find(".book-details");
  const attacks = find(".book-attacks");
  for (const [panel, other] of [[attacks, details], [details, attacks]]) {
    panel.addEventListener("toggle", () => { if (panel.open) other.open = false; });
  }
  const models = find(".book-models");
  models.addEventListener("click", () => openReplay.model(selected, models));
  const build = element("button", "book-build");
  build.type = "button";
  const [back, next] = book.querySelectorAll(".book-pages button");
  let side = "all";
  let kind;
  let page = 0;
  let selected;
  let onBuild;

  function showAttacks(id) {
    const list = find(".book-attack-list");
    if (attacks.hidden) return list.replaceChildren();
    const count = find(".book-attack-count");
    const equipped = new Set(equippedAttacksFor(id, attackLoadouts.get()).map(move => move.id));
    const choices = new Map();
    function sync() {
      count.textContent = `${equipped.size}/${ATTACK_LOADOUT_SIZE} equipped for the next trial`;
      for (const [move, input] of choices) {
        input.checked = equipped.has(move);
        input.disabled = !input.checked && equipped.size >= ATTACK_LOADOUT_SIZE;
      }
    }
    list.replaceChildren(...attacksFor(id).map(move => {
      const basic = move.id === "attack";
      const row = element("li");
      const label = element(basic ? "span" : "label", "book-attack");
      const entry = element("span", "book-attack-label");
      const charge = `${move.turns} ${move.turns === 1 ? "turn" : "turns"}`;
      const detail = basic ? `Standard attack · ${charge}` : `${charge}${move.bonus ? " · +1 attack" : ""}`;
      entry.append(element("strong", "", move.label), element("small", "", detail));
      label.append(attackGlyph(move), entry);
      if (!basic) {
        const input = element("input", "book-attack-equip");
        input.type = "checkbox";
        input.setAttribute("aria-label", `Equip ${move.label}`);
        input.onchange = () => {
          if (!input.checked) equipped.delete(move.id);
          else if (equipped.size < ATTACK_LOADOUT_SIZE) equipped.add(move.id);
          attackLoadouts.set(id, [...equipped].filter(move => move !== "attack"));
          sync();
        };
        choices.set(move.id, input);
        label.append(input);
      }
      row.append(label);
      return row;
    }));
    sync();
  }

  function select(id) {
    selected = id;
    const card = TYPES[id];
    details.open = attacks.open = false;
    const frame = element("span", `sd-card table-card-painted ${card.side} ${card.rarity}`);
    frame.dataset.frame = card.kind;
    frame.dataset.face = id;
    if (id.startsWith("cowboy-captured-")) frame.classList.add("table-captured");
    frame.append(handFace(id, frame));
    find(".book-hero").replaceChildren(frame);
    practice.hidden = !goPractice || !canPractice();
    find(".book-entry").dataset.side = card.side;
    find(".book-entry h3").textContent = card.name;
    find(".book-faction").textContent = (card.side === "cowboy" ? "Cowboy " : "Wizard ") + card.kind;
    const description = find(".book-description");
    description.textContent = card.kind === "troop" ? (card.keys.length ? KEYWORDS[card.keys[0]][1] : "") : EFFECTS[card.effect].text;
    description.hidden = !description.textContent;
    const troop = card.kind === "troop";
    attacks.hidden = !troop || card.attack === 0;
    showAttacks(id);
    const stats = troop ? [["Attack", card.attack], ["Orbs", card.health], ["Stars", card.stars], ["Tribute", tributes(id)]] : [];
    find(".book-stats").replaceChildren(...stats.map(([label, value]) => {
      const stat = element("div");
      stat.append(element("dt", "", label), element("dd", "", value));
      return stat;
    }));
    const rules = find(".book-rule");
    rules.replaceChildren(...(troop ? card.keys.map(key => {
      const [name, rule] = KEYWORDS[key];
      const detail = element("details");
      detail.append(element("summary", "", name), element("p", "", rule));
      return detail;
    }) : [element("p", "", EFFECTS[card.effect].text)]));
    rules.hidden = !rules.childElementCount;

    setBookMove(watch, id, openReplay);
    const copies = ownedBySide[card.side](id);
    ownership.textContent = card.side === "wizard" ? `In Wizard deck · ${copies}`
      : copies === Infinity ? "Unlimited copies" : copies === 0 ? "Uncollected" : `Owned · ${copies}`;
    if (onBuild && card.side === "cowboy" && copies > 0) {
      build.dataset.buildBookCard = id;
      build.textContent = `Build with ${card.name}`;
      find(".book-moves").append(build);
    } else build.remove();
    for (const button of grid.children) button.setAttribute("aria-pressed", String(button.dataset.id === id));
  }

  build.onclick = () => {
    if (!book.open || !onBuild || TYPES[selected].side !== "cowboy" || !ownedBySide.cowboy(selected)) return;
    book.close();
    onBuild(selected);
  };
  practice.onclick = () => {
    if (!goPractice || !canPractice()) return;
    const id = selected;
    const docked = book.hasAttribute("data-docked");
    const resume = () => {
      if (!docked) reopenOrigin();
      practice.focus({preventScroll: true});
    };
    if (!docked) book.close();
    goPractice(id, resume);
  };
  function turn(id) {
    const spread = bookSpread(side, page, id, kind, book.hasAttribute("data-docked"));
    const {leaves, visible} = spread;
    page = spread.page;
    for (const tab of book.querySelectorAll(".book-tabs button")) tab.setAttribute("aria-pressed", String(tab.dataset.side === side));
    for (const filter of find(".book-kinds").children) {
      filter.setAttribute("aria-pressed", String(filter.dataset.kind === kind));
      filter.disabled = !roster.some(entry => onShelf(entry, side) && entry[1].kind === filter.dataset.kind);
    }
    grid.replaceChildren(...visible.map(([id, card]) => {
      const stamp = element("button", "ag-tile book-portrait");
      stamp.dataset.tone = card.side === "wizard" ? "violet" : "gold";
      stamp.type = "button";
      stamp.dataset.id = id;
      stamp.setAttribute("aria-label", card.name);
      stamp.title = card.name;
      const image = portrait(id) ?? element("span", "book-missing", card.name);
      stamp.style.setProperty("--ag-longest-word", Math.max(...card.name.split(" ").map(word => word.length)));
      stamp.append(image, element("span", "ag-tile-name book-caption", card.name));
      stamp.onclick = () => select(id);
      return stamp;
    }));
    find(".book-pages span").textContent = (page + 1) + " / " + leaves;
    back.disabled = page === 0;
    next.disabled = page === leaves - 1;
    select(visible.some(([card]) => card === id) ? id : visible[0][0]);
    grid.scrollTop = 0;
  }

  const tabs = find(".book-tabs");
  for (const [id, name, sprite] of shelves) {
    const tab = element("button", "ag-filter");
    tab.type = "button";
    tab.dataset.side = id;
    if (sprite) tab.append(attackSprite(sprite));
    tab.append(element("span", "", name));
    tab.onclick = () => { side = id; kind = undefined; page = 0; turn(); };
    tabs.insertBefore(tab, tabs.lastElementChild);
  }
  for (const [type, name, sample] of kinds) {
    const filter = element("button", "ag-reel-tile");
    filter.type = "button";
    filter.dataset.kind = type;
    const art = portrait(sample);
    if (art) filter.append(art);
    filter.append(element("span", "", name));
    filter.onclick = () => { kind = kind === type ? undefined : type; page = 0; turn(); };
    find(".book-kinds").append(filter);
  }
  back.onclick = () => { page--; turn(); if (back.disabled) next.focus(); };
  next.onclick = () => { page++; turn(); if (next.disabled) back.focus(); };
  find(".book-close").onclick = () => book.close();
  book.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !book.hasAttribute("data-docked")) event.stopPropagation();
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if ((event.key === "PageUp" || event.key === "PageDown") && event.target.closest(".book-notes")) return;
    const previous = event.key === "ArrowLeft" || event.key === "PageUp";
    const forward = event.key === "ArrowRight" || event.key === "PageDown";
    if (!previous && !forward) return;
    event.preventDefault();
    event.stopPropagation();
    const control = previous ? back : next;
    if (control.disabled) return;
    control.click();
    grid.querySelector('[aria-pressed="true"]').focus({preventScroll: true});
  });
  function revealSelected() {
    const tile = grid.querySelector('[aria-pressed="true"]').getBoundingClientRect();
    const box = grid.getBoundingClientRect();
    if (tile.top < box.top) grid.scrollTop += tile.top - box.top;
    else if (tile.bottom > box.bottom) grid.scrollTop += tile.bottom - box.bottom;
  }
  function open(id, source = document.activeElement, buildDeck, restoreShelf = false) {
    if (id !== undefined && !Object.hasOwn(TYPES, id)) return;
    open.undock();
    const show = (focus) => {
      // The native dialog returns focus to this control, including inside the Wanted room.
      source?.focus({preventScroll: true});
      book.showModal();
      revealSelected();
      focus.focus({preventScroll: true});
    };
    reopenOrigin = () => open(selected, source, buildDeck, true);
    onBuild = buildDeck && (type => buildDeck(type, () => show(build)));
    if (id && !restoreShelf) { side = TYPES[id].side; kind = undefined; }
    turn(id ?? selected);
    show(watch.hidden ? find('.book-portrait[aria-pressed="true"]') : watch);
  }
  for (const gallery of [title, duel].map(screen => screen.querySelector(".sd-open-gallery")).filter(Boolean)) {
    gallery.classList.add("book-launch");
    gallery.onclick = () => open(undefined, gallery);
    gallery.title = "Character book";
    const icon = '<svg width="24" height="18" viewBox="0 0 24 18" aria-hidden="true" shape-rendering="crispEdges"><path fill="#80512f" d="M0 2h9v1h6V2h9v15H14v1h-4v-1H0z"/><path fill="#f2d49b" d="M2 0h7v1h2v13H9v-1H2zm11 1h2V0h7v13h-7v1h-2z"/><path fill="#987043" d="M4 4h4v1H4zm12 0h4v1h-4zM4 7h5v1H4zm11 0h5v1h-5z"/></svg>';
    gallery.insertAdjacentHTML("afterbegin", icon + " ");
    if (title.contains(gallery)) {
      const shelf = element("div", "book-shelf");
      gallery.before(shelf);
      shelf.append(gallery);
    }
  }
  open.dock = host => {
    if (book.parentElement !== host) {
      if (book.open) book.close();
      host.append(book);
      book.dataset.docked = "";
    }
    onBuild = null;
    const id = selected ?? "cowboy-billy";
    if (!selected) side = TYPES[id].side;
    turn(id);
    if (!book.open) book.show();
    revealSelected();
  };
  open.undock = () => {
    if (!book.hasAttribute("data-docked")) return;
    if (book.open) book.close();
    book.removeAttribute("data-docked");
    document.body.append(book);
  };
  open.setPractice = (run, available) => {
    goPractice = run;
    canPractice = available;
    if (selected) practice.hidden = !available();
  };
  const route = new URLSearchParams(location.search);
  if (route.get("book") === "1" || route.get("gallery") === "1") open(undefined, title.querySelector(".book-launch"));
  return open;
}
