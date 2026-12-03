// Export the three illustrated casts as a single offline reading page.
import {mkdir, readFile, writeFile} from "node:fs/promises";
import {ARC_PLANS, cardText, factions, printed} from "../src/match/showdown-arc-cardplay.js";
import {cardOf} from "../src/game/showdown/cards.js";
import {loadRecruitPortraits} from "./arc-recruit-portraits.mjs";

const root = new URL("../", import.meta.url);
const [portraits, css, font] = await Promise.all([
  loadRecruitPortraits(),
  readFile(new URL("src/ui/showdown-3d/arc-cardplay.css", root), "utf8"),
  readFile(new URL("assets/fonts/mek-sans/MEKSans-Regular.woff2", root), "base64"),
]);
const entities = {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"};
const escape = text => text.replace(/[&<>"]/g, ch => entities[ch]);
const nav = ARC_PLANS.map(arc =>
  `<a href="#${escape(arc.id)}">${escape(arc.numeral)} · ${escape(arc.name)}</a>`).join("");

function recruitCard(entry) {
  const {id, name, profile, portraitAlt} = entry;
  return `<li class="acp-recruit">
    <img class="arc-recruit-portrait" src="${portraits[id]}" alt="${escape(portraitAlt)}">
    <small>${escape(factions[cardOf(id).side])} · ${escape(printed(id))}</small>
    <h3>${escape(name)}</h3><p>${escape(profile)}</p><p class="acp-rule">${escape(cardText(id))}</p>
  </li>`;
}
const sections = ARC_PLANS.map(arc => `<section id="${escape(arc.id)}">
  <h2>${escape(arc.numeral)} · ${escape(arc.name)}</h2><p class="book-theme">${escape(arc.theme)}</p>
  <ul class="acp-recruits">${arc.cards.filter(card => card.kind === "troop").map(recruitCard).join("")}</ul>
</section>`).join("\n");
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>Showdown · Arc Recruits</title>
<style>@font-face{font-family:"MEK Sans";src:url(data:font/woff2;base64,${font}) format("woff2");font-display:swap}
body{margin:0;background:#21161e}${css}</style></head><body>
<main class="acp acp-book"><div class="acp-shell">
<header class="acp-head"><div><small>Cowboys vs. Wizards · Showdown</small><h1>Arc Recruits</h1></div></header>
<nav class="acp-nav" aria-label="Battlefields">${nav}</nav>${sections}
</div></main></body></html>`;
await mkdir(new URL("dist/", root), {recursive: true});
await writeFile(new URL("dist/Showdown_Arc_Recruits.html", root), html);
