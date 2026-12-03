import {arcCardplay} from "./arc-cardplay.js";
import {appendRecruitPortrait} from "./arc-recruit-portrait.js";
import {sitePageHref} from "./site-page.js";
import arcs from "../../../tasks/showdown-updates/arcs/plan.json" with {type: "json"};

// Art crops are in the approved Update Arcs mockup's 1672 × 941 source coordinates.
export const arcPortraitCrops = {
  "cowboy-mesa-scout": [252, 193, 191, 145],
  "wizard-faultline-mason": [252, 355, 182, 161],
  "cowboy-wreck-diver": [592, 192, 192, 146],
  "wizard-tidecaller": [592, 355, 177, 161],
  "cowboy-switchman": [927, 192, 184, 146],
  "wizard-whiteout-conductor": [926, 355, 183, 161],
};
const landscapes = {
  "sundown-mesa": [248, 534, 316, 170],
  "veiled-coast": [590, 534, 313, 170],
  "frostcrown-divide": [928, 534, 321, 170],
};
const sundownPoster = [1292, 130, 342, 290];
const releaseDate = new Intl.DateTimeFormat("en-US", {dateStyle: "medium", timeZone: "UTC"});

function artwork([left, top, width, height]) {
  const image = document.createElement("span");
  image.className = "ag-arc-image";
  image.setAttribute("aria-hidden", "true");
  image.style.setProperty("--arc-art-scale", `${1672 / width * 100}% ${941 / height * 100}%`);
  image.style.setProperty("--arc-art-origin", `${left / (1672 - width) * 100}% ${top / (941 - height) * 100}%`);
  image.style.setProperty("--arc-art-ratio", `${width} / ${height}`);
  return image;
}

export function arcPortrait(id) {
  const crop = arcPortraitCrops[id];
  return crop ? artwork(crop) : null;
}

function label(className, text) {
  const element = document.createElement("span");
  element.className = className;
  element.textContent = text;
  return element;
}

function optionalArtwork(crop) {
  return crop ? [artwork(crop)] : [];
}

function dateFor(arc) {
  return arc.releaseDate ? releaseDate.format(new Date(`${arc.releaseDate}T00:00:00Z`)) : "Date TBA";
}

function arcCard(arc, select) {
  const card = document.createElement("button");
  card.type = "button";
  card.className = "ag-arc-card";
  card.dataset.arc = arc.id;
  card.append(label("ag-arc-number", arc.numeral));
  const cast = label("ag-arc-cast", "");
  for (const character of arc.cards.filter(({kind}) => kind === "troop")) {
    const portrait = label("ag-arc-character", "");
    appendRecruitPortrait(portrait, character.id);
    portrait.append(label("ag-arc-character-name", character.name));
    cast.append(portrait);
  }
  card.append(cast);
  const region = label("ag-arc-region", "");
  region.append(...optionalArtwork(landscapes[arc.id]), label("ag-arc-region-name", arc.name), label("ag-arc-date", dateFor(arc)));
  card.append(region);
  card.addEventListener("click", () => select(arc));
  return card;
}

export function mountUpdateArcs(dialog) {
  dialog.querySelector(".ag-body").insertAdjacentHTML("beforeend", `
    <div class="ag-arc-main" hidden>
      <section class="ag-arc-roster" aria-label="Showdown release arcs"></section>
      <section class="ag-arc-preview" id="ag-arc-preview" aria-labelledby="ag-arc-scene-name" hidden>
        <div class="ag-arc-scene"></div>
        <h3 id="ag-arc-scene-name"></h3>
      </section>
    </div>
    <aside class="ag-inspector ag-arc-inspector" aria-label="Selected arc" hidden>
      <div class="ag-inspector-info ag-arc-info">
        <div class="ag-arc-poster"></div>
        <h3 class="ag-name"></h3>
        <p class="ag-kind"></p>
        <p class="ag-arc-public-date"></p>
      </div>
      <button type="button" class="ag-replay ag-arc-preview-toggle" aria-controls="ag-arc-preview"
        aria-expanded="false">Preview Arc</button>
    </aside>`);
  dialog.querySelector(".ag-footer").insertAdjacentHTML("afterend", `
    <footer class="ag-footer ag-arc-footer" hidden>
      <a class="ag-arc-play ag-arc-trial" aria-label="Meet the recruits and play this arc">Meet the recruits</a>
      <a class="ag-arc-atlas" href="?atlas=1" target="_blank" rel="noopener"
        aria-label="Frontier Atlas (opens in a new tab)">Frontier Atlas</a>
    </footer>`);
  const main = dialog.querySelector(".ag-arc-main");
  const roster = main.querySelector(".ag-arc-roster");
  const preview = main.querySelector(".ag-arc-preview");
  const inspector = dialog.querySelector(".ag-arc-inspector");
  const poster = inspector.querySelector(".ag-arc-poster");
  const button = inspector.querySelector(".ag-arc-preview-toggle");
  const footer = dialog.querySelector(".ag-arc-footer");
  footer.querySelector(".ag-arc-trial").href = sitePageHref(window.location.href, "playtests/arcs/");

  const play = footer.querySelector(".ag-arc-play");
  let openTrial, selectedArc;
  play.onclick = event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    openTrial ??= arcCardplay();
    openTrial(selectedArc, play);
  };

  function previewing(on) {
    roster.hidden = on;
    preview.hidden = !on;
    button.setAttribute("aria-expanded", String(on));
    button.textContent = on ? "Back to arcs" : "Preview Arc";
  }

  function select(arc) {
    selectedArc = arc;
    const characters = arc.cards.filter(({kind}) => kind === "troop").length;
    const landscape = landscapes[arc.id];
    for (const card of roster.children) card.setAttribute("aria-pressed", String(card.dataset.arc === arc.id));
    poster.classList.toggle("ag-sundown-poster", arc.id === "sundown-mesa");
    poster.replaceChildren(...optionalArtwork(arc.id === "sundown-mesa" ? sundownPoster : landscape));
    inspector.querySelector(".ag-name").textContent = arc.name;
    inspector.querySelector(".ag-kind").textContent = `${characters} recruits · ${arc.cards.length} draft cards`;
    inspector.querySelector(".ag-arc-public-date").textContent = dateFor(arc);
    preview.querySelector(".ag-arc-scene").replaceChildren(...optionalArtwork(landscape));
    preview.querySelector("h3").textContent = arc.name;
    button.hidden = !landscape;
    previewing(false);
  }

  roster.append(...arcs.map(arc => arcCard(arc, select)));
  if (arcs.length) select(arcs[0]);
  button.addEventListener("click", () => previewing(preview.hidden));

  return (visible) => {
    main.hidden = footer.hidden = !visible;
    inspector.hidden = !visible || !arcs.length;
    if (visible) previewing(false);
  };
}
