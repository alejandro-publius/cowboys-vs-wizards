import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import {EFFECTS, KEYWORDS, TYPES, tributes} from "../src/game/showdown/cards.js";
import {SAVE_KEY} from "../src/game/showdown/campaign-store.js";
import {replayCards} from "../src/ui/showdown-3d/replay-cards.js";
import {attackExample} from "../src/ui/showdown-3d/attack-preview.js";
import {ATTACK_MOVES} from "../src/ui/showdown-3d/attack-gallery-data.js";
import spriteRows from "../assets/cards/book-sprites.json" with {type: "json"};

const atlasHash = name => readFile(new URL(`../assets/cards/${name}.webp`, import.meta.url))
  .then(bytes => createHash("sha256").update(bytes).digest("hex"));
const handAtlasHash = atlasHash("showdown-portraits");
const troopAtlasHash = atlasHash("book-sprites");

// Also used on arrival from a Wanted paper or capture, before touching the index.
export async function checkBookEntry(evaluate, id) {
  const card = TYPES[id];
  const entry = await evaluate(`(async () => {
    const book = document.querySelector(".character-book[open]");
    const face = book.querySelector(".book-hero .table-card-face .sd-card-art");
    const portrait = book.querySelector('.book-portrait[aria-pressed="true"]');
    const sprite = getComputedStyle(face);
    const finish = getComputedStyle(face, "::after");
    const art = portrait.querySelector(".book-troop-sprite, .sd-card-art");
    const thumb = getComputedStyle(art);
    const cutout = art.matches(".book-troop-sprite");
    const digest = async style => {
      const data = style.backgroundImage.match(/^url\\("data:image[/]webp;base64,([^"]+)"\\)$/);
      if (!data) throw new Error("Missing embedded artwork");
      const bytes = Uint8Array.from(atob(data[1]), c => c.charCodeAt(0));
      return [...new Uint8Array(await crypto.subtle.digest("SHA-256", bytes))]
        .map(n => n.toString(16).padStart(2, "0")).join("");
    };
    return {
      side: book.querySelector('.book-tabs [aria-pressed="true"]').dataset.side,
      portrait: portrait.dataset.id,
      page: book.querySelector(".book-pages span").textContent,
      spread: [...book.querySelectorAll(".book-portrait")].map(button => button.dataset.id),
      name: book.querySelector("h3").textContent,
      hash: await digest(sprite), cell: sprite.backgroundPosition,
      cutout, thumbCell: thumb.backgroundPosition, thumbSize: thumb.backgroundSize,
      thumbHash: cutout ? await digest(thumb) : null,
      samePainting: sprite.backgroundImage === thumb.backgroundImage && sprite.backgroundPosition === thumb.backgroundPosition,
      foil: finish.animationName, motion: matchMedia("(prefers-reduced-motion: no-preference)").matches,
      interceptsInput: finish.pointerEvents !== "none",
      printed: face.closest(".table-card-face").querySelector(".table-card-title").textContent,
      painted: face.checkVisibility() && art.checkVisibility() && art.getBoundingClientRect().height > 0,
      fits: book.scrollWidth <= book.clientWidth + 1,
      stats: Object.fromEntries([...book.querySelectorAll(".book-stats div")].map(stat => [stat.firstChild.textContent, Number(stat.lastChild.textContent)])),
      keywords: [...book.querySelectorAll(".book-rule details")].map(rule => [rule.querySelector("summary").textContent, rule.querySelector("p").textContent]),
      effect: book.querySelector(".book-rule").textContent,
      canWatch: !book.querySelector(".book-watch").hidden
    };
  })()`);
  assert.equal(entry.side, card.side, id);
  assert.equal(entry.portrait, id, "the selected portrait is on the current spread");
  assert.equal(entry.name, card.name);
  assert.equal(entry.foil, entry.motion ? "card-foil-pass" : "none", `${id} respects the motion preference`);
  assert.equal(entry.interceptsInput, false);
  assert.ok(entry.painted && entry.fits, `${id} shows its painting and fits the spread`);
  const tile = Object.keys(TYPES).indexOf(id);
  assert.equal(entry.hash, await handAtlasHash, `${id} uses the printed card sheet`);
  assert.equal(entry.cell, `${(tile % 6) * 20}% ${Math.floor(tile / 6) * 20}%`, `${id} shows its own painting`);
  assert.equal(entry.printed, card.name);
  assert.equal(entry.cutout, card.kind === "troop", id);
  if (card.kind === "troop") {
    const y = spriteRows.findIndex(row => row.includes(id));
    const x = spriteRows[y].indexOf(id);
    const columns = Math.max(...spriteRows.map(row => row.length));
    assert.equal(entry.thumbHash, await troopAtlasHash, `${id} shows the actor sheet`);
    assert.equal(entry.thumbSize, `${columns * 100}% ${spriteRows.length * 100}%`);
    const [left, top] = entry.thumbCell.split(" ").map(parseFloat);
    assert.ok(Math.abs(left - x * 100 / (columns - 1)) < .001 && Math.abs(top - y * 100 / (spriteRows.length - 1)) < .001,
      `${id} shows its own actor`);
    assert.deepEqual(entry.stats, {Attack: card.attack, Orbs: card.health, Stars: card.stars, Tribute: tributes(id)});
    assert.deepEqual(entry.keywords, card.keys.map(key => KEYWORDS[key]), id);
    assert.ok(entry.canWatch, id);
  } else {
    assert.ok(entry.samePainting, `${id} index and hand show the same painting`);
    assert.deepEqual(entry.stats, {});
    assert.equal(entry.effect, EFFECTS[card.effect].text);
  }
  return {page: entry.page, cards: entry.spread};
}

async function checkPracticeFace({click, evaluate, wait}, id) {
  const card = TYPES[id];
  const selector = `#sd-hand [data-card^="${id}-"]`;
  const printed = await evaluate("document.querySelector('.book-hero .table-card-face').textContent");
  await click(".book-practice");
  await wait(`document.querySelector('${selector} .sd-card-art')?.checkVisibility()`);
  const hand = await evaluate(`(() => {
    const button = document.querySelector('${selector}');
    const face = button.querySelector('.table-card-face');
    const art = face.querySelector('.sd-card-art');
    const book = getComputedStyle(document.querySelector('.book-hero .sd-card-art'));
    const image = art.querySelector('.book-troop-sprite, .ag-sprite');
    const sprite = getComputedStyle(image ?? art);
    const index = getComputedStyle(document.querySelector('.book-portrait[aria-pressed="true"] .book-troop-sprite, .book-portrait[aria-pressed="true"] .sd-card-art'));
    const drawn = node => node.checkVisibility({opacityProperty: true, visibilityProperty: true}) &&
      node.getBoundingClientRect().height > 0;
    return {
      printed: face.textContent, description: document.getElementById(button.getAttribute('aria-describedby'))?.textContent, copy: face.querySelector('.table-card-copy').innerText,
      rule: face.querySelector('.table-card-rule')?.innerText,
      stats: Object.fromEntries([...face.querySelectorAll('[data-stat]')].filter(drawn)
        .map(stat => [stat.dataset.stat, stat.innerText.match(/[0-9]+/)?.[0]])),
      visible: drawn(image ?? art) && sprite.backgroundImage !== "none",
      sameActor: image?.matches('.book-troop-sprite') && sprite.backgroundImage === index.backgroundImage && sprite.backgroundPosition === index.backgroundPosition,
      journal: image?.matches('.ag-sprite') && sprite.backgroundImage === sprite.getPropertyValue('--ag-atlas').trim(),
      position: sprite.backgroundPosition,
      samePainting: !image && sprite.backgroundImage === book.backgroundImage && sprite.backgroundPosition === book.backgroundPosition
    };
  })()`);
  assert.equal(hand.printed, printed, `${id} keeps the book title, badges and stats in the hand`);
  assert.ok(hand.visible, `${id} has visible artwork in the hand`);
  const journalCell = ATTACK_MOVES.findIndex(move => id === "wizard-golden-ward" ? move.id === "ward" : move.cardId === id);
  if (card.kind === "troop") assert.ok(hand.sameActor, `${id} uses its book index sprite`);
  else if (journalCell >= 0) {
    assert.ok(hand.journal, `${id} uses the Attack Journal artwork`);
    assert.equal(hand.position, `${journalCell % 6 * 20}% ${Math.floor(journalCell / 6) * 20}%`, id);
  } else assert.ok(hand.samePainting, `${id} keeps its printed painting`);
  assert.doesNotMatch(hand.copy, /enemy troop|enemy attack|carrier|all (lawman|undead) troops|uncovered|sent to|when it/i, id);
  if (card.kind === "troop") {
    assert.equal(hand.stats.attack, String(card.attack), `${id} shows attack`);
    assert.equal(hand.stats.health, String(card.health), `${id} shows orbs`);
    if (tributes(id)) assert.equal(hand.stats.tribute, String(tributes(id)), `${id} shows tribute cost`);
  } else assert.ok(hand.rule?.trim(), `${id} shows its effect badge`);

  await click(".table-hand-rules > summary");
  const inspected = await evaluate(`[...document.querySelectorAll('.table-hand-rules[open] p')]
    .find(p => p.checkVisibility() && p.querySelector('strong')?.textContent === ${JSON.stringify(card.name)})?.innerText`);
  assert.ok(inspected, `${id} can be inspected from the hand`);
  const rules = card.kind === "troop" ? [
    `${card.attack} attack`, `${card.health} orb`, ...card.keys.map(key => KEYWORDS[key][1]),
    tributes(id) ? `${tributes(id)} of your troops, sent to the graveyard` : "Cost: none"
  ] : [EFFECTS[card.effect].text];
  if (EFFECTS[card.effect]?.target) rules.push("Cannot target Ghostly troops.");
  if (card.kind === "location") rules.push("Applies to both sides.");
  for (const rule of rules) {
    assert.ok(inspected.includes(rule), `${id} hand inspection explains "${rule}"`);
    assert.ok(hand.description?.includes(rule), `${id} accessible description explains "${rule}"`);
  }
  await click("[data-close-hand-rules]");
  if (id === "cowboy-billy") {
    assert.equal(await evaluate("document.querySelector('#sd-home').textContent"), "Back to book");
    await click('#sd-board [data-own="0"]');
    await click('#sd-board [data-enemy="0"]');
    await wait(`document.querySelector('#sd-board [data-slot="wizard-0"] .sd-orbs')?.getAttribute('aria-label') === '2 of 4 orbs'`);
  }
  await click("#sd-home");
  await wait(`document.querySelector('.character-book[open] .book-portrait[aria-pressed=true]')?.dataset.id === "${id}"`);
}

// Portrait places the notes beside the card. Short landscape screens have a dedicated sidebar.
export async function checkLandscapeBookNotes({open, click, evaluate, wait}, width) {
  await open("?book=1");
  await wait("document.querySelector('.character-book[open] .book-details > summary')?.checkVisibility()");
  await click(".character-book .book-details > summary");
  await wait("document.querySelector('.book-details[open] .book-notes')?.checkVisibility()");
  const layout = await evaluate(`(() => {
    const notes = document.querySelector(".character-book .book-notes");
    const box = notes.getBoundingClientRect();
    const sidebar = notes.closest(".book-entry").getBoundingClientRect();
    const tabs = document.querySelector(".character-book .book-tabs").getBoundingClientRect();
    const index = document.querySelector(".character-book .book-grid").getBoundingClientRect();
    return {notes: Math.round(box.width), sidebar: Math.round(sidebar.width), index: Math.round(index.width),
      columnsFit: tabs.right <= index.left + 1 && index.right <= sidebar.left + 1 && index.width > sidebar.width,
      fitsText: notes.scrollWidth <= notes.clientWidth + 1,
      onScreen: box.left >= 0 && box.right <= innerWidth && box.top >= 0 && box.bottom <= innerHeight};
  })()`);
  assert.ok(layout.notes >= layout.sidebar * .85,
    `${width}px landscape: open notes occupy ${layout.notes}px of the ${layout.sidebar}px character sidebar`);
  assert.ok(layout.columnsFit, `${width}px landscape: the roster has the wide middle column between the tabs and the details`);
  assert.ok(layout.fitsText && layout.onScreen, `${width}px landscape: all detail columns fit and the notes stay on screen`);
  return layout;
}

// Play the staged book through its pages and launchers, including a troop a new player does not own.
export async function checkCharacterBook({open, click, press, evaluate, wait}) {
  await open("?menu=1");
  await wait("document.querySelector('#title-screen details:not([open]) > summary[data-title-more]')?.checkVisibility()");
  await click("#title-screen summary[data-title-more]");
  await click("#title-screen details[open] .book-launch");
  await wait("document.querySelector('.character-book[open] .book-portrait[aria-pressed=true]')?.checkVisibility()");
  await press("Escape", 27);
  await wait("!document.querySelector('.character-book').open && document.activeElement.matches('#title-screen .book-launch')");

  await open("?book=1");
  await wait("document.querySelector('.character-book')?.open");
  const career = () => evaluate(`localStorage.getItem(${JSON.stringify(SAVE_KEY)})`);
  const before = await career();
  const index = new Map();
  for (const side of ["cowboy", "wizard"]) {
    await click(`.book-tabs [data-side="${side}"]`);
    for (;;) {
      const ids = await evaluate("[...document.querySelectorAll('.book-portrait')].map(b => b.dataset.id)");
      assert.ok(ids.length > 0);
      for (const id of ids) {
        assert.ok(!index.has(id), `each spread turns to new cards: ${id}`);
        const card = TYPES[id];
        assert.equal(card.side, side);
        await click(`.book-portrait[data-id="${id}"]`);
        index.set(id, await checkBookEntry(evaluate, id));
        await checkPracticeFace({click, evaluate, wait}, id);
      }
      if (await evaluate("document.querySelector('.book-pages button:last-child').disabled")) break;
      await click(".book-pages button:last-child");
    }
  }
  assert.deepEqual([...index.keys()].sort(), Object.keys(TYPES).sort());
  assert.equal(await career(), before, "book practice leaves the prior campaign intact");

  await click('.book-tabs [data-side="cowboy"]');
  await click('.book-portrait[data-id="cowboy-mounted-billy"]');
  assert.equal(await evaluate("document.querySelector('.book-ownership').textContent"), "Uncollected");
  await click(".book-watch");
  await wait("document.querySelector('.sd-gallery.book-replay')?.open");
  assert.equal(await evaluate("document.getElementById('sd-gallery-heading').textContent"), TYPES["cowboy-mounted-billy"].name);
  await click('.book-replay [data-attack-mode="ride"]');
  const ride = replayCards("cowboy-mounted-billy", attackExample("cowboy-mounted-billy", "ride"));
  await wait(`document.querySelector('.sd-attack-result').textContent === ${JSON.stringify(ride.outcome)}`);
  await press("Escape", 27);
  await wait("!document.querySelector('.sd-gallery').open && document.activeElement.matches('.book-watch')");
  assert.equal(await evaluate("document.querySelector('.book-portrait[aria-pressed=true]').dataset.id"), "cowboy-mounted-billy");
  await press("Escape", 27);
  await wait("!document.querySelector('.character-book').open && document.activeElement.matches('#title-screen .book-launch')");
  assert.equal(await career(), before, "browsing and playing a move keeps the career intact");

  await open("?practice=0");
  await wait("document.querySelector('#sd-hand button[data-card]:not(:disabled)')?.checkVisibility()");
  await click("#sd-hand button[data-card]:not(:disabled)");
  await click('#sd-board [data-own="0"]');
  assert.ok(await evaluate("document.querySelector('#sd-cover').checkVisibility()"), "the Sheriff has a pending cover choice");
  const prompt = () => evaluate("document.getElementById('sd-prompt').textContent");
  const pending = await prompt();
  await click("#showdown .book-launch");
  await click('.book-tabs [data-side="cowboy"]');
  await click('.book-portrait[data-id="cowboy-sheriff"]');
  assert.ok(!await evaluate("document.querySelector('.character-book [data-build-book-card]:not(:disabled)')?.checkVisibility()"),
    "even an owned Cowboy cannot launch the builder from a live duel");
  await press("Escape", 27);
  await wait("!document.querySelector('.character-book').open && document.activeElement.matches('#showdown .book-launch')");
  assert.equal(await prompt(), pending, "closing the book keeps the player's pending action");
  await click("#sd-cover");
  assert.ok(!await evaluate("document.querySelector('#sd-cover').checkVisibility()"), "the pending choice can still be played");
  return index;
}
