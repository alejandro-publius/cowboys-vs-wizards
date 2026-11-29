import {TRAIL} from "../../game/showdown/trail.js";

// Coordinates and insignia are keyed to the six landmarks painted into the map.
const MARKS = {
  "boot-hill": ["I", 30.1, 70, "#d79349", 0],
  "raven-roost": ["II", 33.8, 46.1, "#9da6d7", 1],
  "bone-fence": ["III", 46.9, 60.5, "#dfcda3", 2],
  "imp-hollow": ["IV", 50.7, 38.9, "#f3995e", 3],
  "hexed-mile": ["V", 64, 51.3, "#c9a8f3", 4],
  "dragons-roost": ["VI", 69.6, 30.9, "#d6b1df", 5],
};

const icon = (index) => `<i aria-hidden="true" class="atlas-icon" style="--symbol:${index}"></i>`;

export function mountFrontierAtlas(camp) {
  const room = document.createElement("dialog");
  room.className = "frontier-atlas";
  room.setAttribute("aria-labelledby", "frontier-atlas-title");
  room.innerHTML = `<header class="atlas-header">
    <button class="atlas-close" type="button" autofocus aria-label="Close Frontier Atlas">
      <svg viewBox="0 0 9 9" aria-hidden="true" shape-rendering="crispEdges"><path d="M0 0h2v1h1v1h1v1h1V2h1V1h1V0h2v2H8v1H7v1H6v1h1v1h1v1h1v2H7V8H6V7H5V6H4v1H3v1H2v1H0V7h1V6h1V5h1V4H2V3H1V2H0z"/></svg>
    </button><div><small>Cowboys vs. Wizards</small><h2 id="frontier-atlas-title">Frontier Atlas</h2></div>
    <span class="atlas-chapter">The Showdown Trail</span>
    </header><div class="atlas-scroll" tabindex="0" role="region" aria-label="World map, scroll to explore">
    <div class="atlas-map">
      <div class="atlas-region atlas-west">Sundown Mesa<small>${icon(6)}Under construction</small></div>
      <div class="atlas-region atlas-east">The Veiled Coast<small>${icon(6)}Under construction</small></div>
      <span class="atlas-range atlas-north">Frostcrown Divide</span><span class="atlas-range atlas-south">The Drift Isles</span>
      ${TRAIL.map(({id, name}, index) => {
        const [number, left, top, metal, symbol] = MARKS[id];
        return `<button type="button" class="atlas-stop" data-stop="${index}" style="left:${left}%;top:${top}%;--metal:${metal}">
          ${icon(symbol)}<span aria-hidden="true">${number}</span> ${name} ${icon(7)}<b aria-hidden="true">✓</b></button>`;
      }).join("")}
    </div></div><footer class="atlas-footer"><div>${icon(8)}<span><small>Sundown Mesa · Proposed recruit</small>Mesa Scout</span></div>
    <div><span><small>Veiled Coast · Proposed recruit</small>Tidecaller</span>${icon(9)}</div></footer>`;
  camp.append(room);

  const scroll = room.querySelector(".atlas-scroll");
  const stops = [...room.querySelectorAll(".atlas-stop")];
  const trailTile = (index) => camp.querySelector(`#camp-trail button[data-trail="${index}"]`);
  room.querySelector(".atlas-close").addEventListener("click", () => room.close());
  for (const button of stops) button.addEventListener("click", () => {
    const tile = trailTile(button.dataset.stop);
    if (!tile || tile.disabled) return;
    room.close();
    tile.click(); // Camp owns saved progress, pending rewards, and the normal duel entry.
  });

  function sync() {
    for (const [index, button] of stops.entries()) {
      const tile = trailTile(index);
      const state = tile?.classList.contains("won") ? "won" : tile?.classList.contains("open") ? "open" : "locked";
      button.dataset.state = state;
      button.disabled = !tile || tile.disabled;
      const action = state === "won" ? "cleared" : state === "locked" ? "locked" : button.disabled ? "claim your reward in Camp" : "play";
      button.setAttribute("aria-label", `${TRAIL[index].name}, ${action}`);
      button.title = button.getAttribute("aria-label");
    }
  }

  function center() {
    const marker = room.querySelector('[data-state="open"]') ?? stops[stops.length - 1];
    scroll.scrollLeft = marker.offsetLeft - scroll.clientWidth / 2;
    scroll.scrollTop = marker.offsetTop - scroll.clientHeight / 2;
  }
  return {room, sync, center};
}
