import { ATTACK_MOVES } from "./attack-gallery-data.js";
import { mountUpdateArcs } from "./update-arcs.js";

const movesById = new Map(ATTACK_MOVES.map(move => [move.id, move]));
const defaultReel = ["rune-cannon", "hellfire", "tempest", "prism", "chains", "void"].map(id => movesById.get(id));
const spriteKeys = [...ATTACK_MOVES.map(move => move.id), "cowboy-hat", "wizard-hat"];
const filters = [
  ["all", "All moves"],
  ["cowboy", "Cowboys", "cowboy-hat"],
  ["wizard", "Wizards", "wizard-hat"],
  ["trap", "Traps", "bear-trap"],
  ["new", "New spells", "cage"],
  ["arcs", "Update Arcs"],
];

export function attackSprite(id) {
  const index = spriteKeys.indexOf(id);
  const picture = document.createElement("span");
  picture.className = "ag-sprite";
  picture.setAttribute("aria-hidden", "true");
  picture.style.setProperty("--ag-x", `${index % 6 * 20}%`);
  picture.style.setProperty("--ag-y", `${Math.floor(index / 6) * 20}%`);
  return picture;
}

function control(style, label, artwork) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = style;
  const title = document.createElement("span");
  title.textContent = label;
  if (artwork) button.append(attackSprite(artwork));
  button.append(title);
  return button;
}

export function mountAttackGallery(play) {
  const dialog = document.createElement("dialog");
  dialog.className = "sd-attack-gallery";
  dialog.setAttribute("aria-labelledby", "ag-heading");
  dialog.innerHTML = `
    <div class="ag-shell">
      <header class="ag-heading">
        <span class="ag-brand" aria-hidden="true"></span>
        <h2 class="ag-title" id="ag-heading">Attacks</h2>
        <span class="ag-mesa" aria-hidden="true"></span>
        <button type="button" class="ag-close" aria-label="Close attacks">×</button>
      </header>
      <div class="ag-body">
        <nav class="ag-filters" aria-label="Gallery views"><span class="ag-lantern" aria-hidden="true"></span></nav>
        <section class="ag-grid" aria-label="Moves"></section>
        <aside class="ag-inspector" aria-label="Selected attack">
          <div class="ag-inspector-info">
            <div class="ag-art"></div>
            <h3 class="ag-name"></h3>
            <p class="ag-kind"></p>
            <p class="ag-description"></p>
            <dl class="ag-stats">
              <div><dt>Target</dt><dd class="ag-target"></dd></div>
              <div><dt>Effect</dt><dd class="ag-effect"></dd></div>
            </dl>
          </div>
          <button type="button" class="ag-replay">Replay attack</button>
        </aside>
      </div>
      <footer class="ag-footer">
        <span class="ag-reel-tag">Attack reel</span>
        <div class="ag-reel-track" role="group" aria-label="Reel moves"></div>
        <button type="button" class="ag-play-reel">Play reel</button>
      </footer>
    </div>`;
  document.body.append(dialog);

  const rail = dialog.querySelector(".ag-filters");
  const grid = dialog.querySelector(".ag-grid");
  const reel = dialog.querySelector(".ag-reel-track");
  const art = dialog.querySelector(".ag-art");
  const name = dialog.querySelector(".ag-name");
  const kind = dialog.querySelector(".ag-kind");
  const description = dialog.querySelector(".ag-description");
  const target = dialog.querySelector(".ag-target");
  const effect = dialog.querySelector(".ag-effect");
  const replay = dialog.querySelector(".ag-replay");
  const playReel = dialog.querySelector(".ag-play-reel");
  const heading = dialog.querySelector(".ag-title");
  const attackInspector = dialog.querySelector(".ag-inspector");
  const attackFooter = dialog.querySelector(".ag-footer");
  const showArcs = mountUpdateArcs(dialog);
  let activeFilter = "all";
  let selected = movesById.get("rune-cannon");
  let reelMoves = defaultReel;
  let opener;

  function select(move) {
    selected = move;
    for (const button of dialog.querySelectorAll("[data-move]")) {
      button.setAttribute("aria-pressed", String(button.dataset.move === move.id));
    }
    art.replaceChildren(attackSprite(move.id));
    art.dataset.feature = move.id;
    art.dataset.tone = move.tone;
    name.textContent = move.label;
    kind.textContent = `${move.side === "wizard" ? "Wizard" : "Cowboy"} ${move.kind === "trap" ? "trap" : "attack"}`;
    description.textContent = move.description;
    target.textContent = move.target;
    effect.textContent = move.effect;
  }

  function tile(move, inReel = false) {
    const button = control(inReel ? "ag-reel-tile" : "ag-tile", move.label, move.id);
    button.lastElementChild.className = "ag-tile-name";
    button.dataset.move = move.id;
    button.dataset.tone = move.tone;
    button.style.setProperty("--ag-longest-word", Math.max(...move.label.split(" ").map(word => word.length)));
    button.onclick = () => {
      select(move);
      if (inReel) grid.querySelector(`[data-move="${move.id}"]`)?.scrollIntoView({block: "nearest", inline: "nearest"});
    };
    return button;
  }

  function showFilter(filter, preferred = selected) {
    activeFilter = filter;
    const arcsOpen = filter === "arcs";
    dialog.dataset.panel = arcsOpen ? "arcs" : "attacks";
    heading.textContent = arcsOpen ? "Update Arcs" : "Attacks";
    grid.hidden = attackInspector.hidden = attackFooter.hidden = arcsOpen;
    showArcs(arcsOpen);
    for (const button of rail.querySelectorAll("button")) {
      button.setAttribute("aria-pressed", String(button.dataset.filter === filter));
    }
    if (arcsOpen) return;
    const moves = ATTACK_MOVES.filter(move => {
      if (filter === "all") return true;
      if (filter === "new") return move.fresh;
      if (filter === "trap") return move.kind === "trap";
      return move.side === filter;
    });
    reelMoves = filter === "all" ? defaultReel : moves;
    grid.replaceChildren(...moves.map(move => tile(move)));
    reel.replaceChildren(...reelMoves.map(move => tile(move, true)));
    grid.scrollTop = 0;
    reel.scrollLeft = 0;
    select(moves.includes(preferred) ? preferred : moves[0]);
  }

  const lantern = rail.querySelector(".ag-lantern");
  for (const [id, label, artwork] of filters) {
    const button = control("ag-filter", label, artwork);
    button.dataset.filter = id;
    button.onclick = () => showFilter(id, id === "all" ? movesById.get("rune-cannon") : selected);
    rail.insertBefore(button, lantern);
  }
  replay.onclick = () => play([selected], replay);
  playReel.onclick = () => play(reelMoves, playReel);
  dialog.querySelector(".ag-close").onclick = () => dialog.close();
  dialog.addEventListener("close", () => {
    opener?.focus({preventScroll: true});
    opener = null;
  });

  return function open(source, initialFilter) {
    if (dialog.open) return;
    opener = source ?? document.activeElement;
    showFilter(initialFilter ?? activeFilter, initialFilter === "all" ? movesById.get("rune-cannon") : selected);
    dialog.showModal();
    rail.querySelector('[aria-pressed="true"]').focus({preventScroll: true});
  };
}
