// Stage and serve the Pages tree, then run with playwright-core and Chromium installed:
// node scripts/browser-showdown-bounty-journey.mjs http://127.0.0.1:8000/
// CHROME_PATH can point to a local Chrome. Only an isolated browser profile is used.
// The Dragon is earned from a completed Trail through five clicked hunts. The Lantern Wraith is read in the
// Field Guide on a fresh career, its poster waits behind the Dragon's unclaimed bonus, and after that claim
// the browser's own save gets four seeded Wraith wins (progress.js, loaded by save code). Chrome then earns
// the fifth win by clicks and saves both captured cards in one legal deck.
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {SAVE_KEY} from "../src/game/showdown/campaign-store.js";
import {KEYWORDS, TYPES} from "../src/game/showdown/cards.js";
import {checkBookEntry} from "./check-character-book.mjs";
import {BOUNTIES, DECK_SIZE, HUNTS, choose, duelFor, newSave, settle, trailDone, withDeck} from "../src/game/showdown/progress.js";
import {applyAction, createShowdown, planTurn, playTurn} from "../src/game/showdown/rules.js";
import {encodeSave} from "../src/game/showdown/savecode.js";
import {turnDuel} from "../src/match/showdown-turn.js";

const require = createRequire(import.meta.url);
const {chromium} = require("playwright-core");
const site = new URL(process.argv[2] ?? "http://127.0.0.1:8000/");
const boss = BOUNTIES.find(({id}) => id === "graveyard-dragon");
const hunt = "hunt:" + boss.id;
const seed = 6;
const wanted = "#room-for-camp-bounties-title";
const scout = "#camp-scout-dragon";
const campWanted = '[data-camp-destination="camp-bounties-title"]';
const wraith = BOUNTIES.find(({id}) => id === "lantern-wraith");
const wraithHunt = "hunt:" + wraith.id;
const wraithSeed = 8; // with the post-Dragon deck below, the solo Cowboy policy wins hunt 5 on seed 8 (seed 6 loses)
const wraithPoster = `[data-wanted-bounty="${wraith.id}"]`;
const book = ".character-book[open]";
const buildBook = ".character-book [data-build-book-card]";

// Use the same rules and opponent as a normal solo match. Only Cowboy actions are sent to the browser.
function playLine(duel, dealSeed) {
  let state = createShowdown(dealSeed, duel.options);
  const moves = [];
  const prefix = [...(duel.prefix ?? [])];
  while (!state.result) {
    if (state.active === "wizard") {
      state = playTurn(state, duel.level, undefined, duel.botOptions).state;
      continue;
    }
    const scripted = prefix.length > 0;
    const action = scripted ? prefix.shift() : planTurn(state)[0];
    if (!scripted) moves.push(action);
    state = applyAction(state, action).state;
  }
  assert.equal(prefix.length, 0);
  return {moves, winner: state.result.winner};
}

function trailSave() {
  let save = newSave();
  while (!trailDone(save)) {
    const duel = duelFor(save, "trail");
    assert.equal(playLine(duel, 0).winner, "cowboy", duel.name);
    const win = settle(save, duel.id, true).save;
    save = win.offer ? choose(win, win.offer[0]) : win;
  }
  return save;
}

async function playOnTable(page, {moves, winner}) {
  const click = (selector) => page.locator(selector).click();
  for (const action of moves) {
    if (action.cardId) await click(`#sd-hand [data-card="${action.cardId}"]`);
    if (action.slot !== undefined) await click(`#sd-board [data-own="${action.slot}"]`);
    for (const slot of action.tributes ?? []) await click(`#sd-board [data-own="${slot}"]`);
    if (action.target !== undefined) await click(`#sd-board [data-enemy="${action.target}"]`);
    if (action.type === "cover") await click("#sd-cover");
    if (action.type === "end") await click("#sd-end");
  }
  const verdict = page.locator("#sd-status .sd-result");
  await verdict.waitFor();
  assert.match(await verdict.innerText(), winner === "cowboy" ? /You win/ : /You lose/);
}

const progress = (page) => page.evaluate((key) => JSON.parse(localStorage.getItem(key)), SAVE_KEY);
const stored = (page) => page.evaluate(() => ({...localStorage}));
const focusIs = (page, selector) => page.waitForFunction((s) => document.activeElement?.matches(s), selector);
async function tabTo(page, selector) {
  await page.locator(selector).waitFor();
  for (let tab = 0; tab < 50; tab++) {
    if (await page.locator(selector).evaluate((el) => document.activeElement === el)) return;
    await page.keyboard.press("Tab");
  }
  throw new Error("Tab could not reach " + selector);
}

async function scoutJourney(page) {
  await page.goto(site.href);
  await tabTo(page, "#menu-saloon");
  await page.keyboard.press("Enter");
  await tabTo(page, "[data-saloon-wanted]");
  await page.keyboard.press("Enter");
  await page.locator(wanted + "[open]").waitFor();
  const papers = page.locator("#camp-bounties [data-wanted-bounty]");
  assert.equal(await papers.count(), BOUNTIES.length);
  for (const paper of await papers.all()) {
    assert.equal(await paper.getAttribute("data-wanted-wins"), "0");
    assert.equal(await paper.getAttribute("data-duel"), null, "a fresh career can inspect or scout each bill");
  }
  const before = await stored(page);
  await tabTo(page, scout);
  await page.keyboard.press("Enter");
  await page.getByRole("button", {name: "Back to Wanted"}).press("Enter");
  await focusIs(page, scout);

  await page.keyboard.press("Enter");
  await page.locator('#replay-room [data-branch="dragon"]').click();
  await page.getByRole("button", {name: "Play this turn yourself"}).click();
  const rehearsal = turnDuel("dragon-c5");
  assert.match(await page.locator("#sd-status").innerText(), /turn 5/);
  await playOnTable(page, playLine(rehearsal.duel, rehearsal.seed));
  assert.equal(await page.locator("#sd-result [data-choose], #sd-result [data-build-capture]").count(), 0);
  assert.equal(await page.locator("#sd-camp").innerText(), "Back to Wanted");
  await page.locator("#sd-camp").press("Enter");
  await focusIs(page, scout);
  assert.deepEqual(await stored(page), before, "scouting and finishing a practice duel must preserve every stored key");
  await page.keyboard.press("Escape");
  await focusIs(page, campWanted);
  console.log("ok - fresh career: Saloon, locked Wanted board, free Dragon turn, return to Wanted and Camp by keyboard; storage unchanged");
}

async function paidHunts(page) {
  let save = trailSave();
  await page.locator('[data-camp-destination="camp-save"]').click();
  await page.locator("#camp-code").fill(encodeSave(save));
  await page.locator("#camp-load").click();
  await page.locator("#camp-code-replace").click();
  await page.waitForFunction((key) => JSON.parse(localStorage.getItem(key))?.wins > 0, SAVE_KEY);
  assert.deepEqual(await progress(page), save, "publicly imported career equals its completed Trail");
  for (let number = 1; number <= HUNTS; number++) {
    await page.goto(new URL(`?room=wanted&seed=${seed}`, site).href);
    await page.locator(`[data-duel="${hunt}"]`).click();
    const duel = duelFor(save, hunt);
    assert.ok((await page.locator("#sd-status").innerText()).includes(duel.name));
    const line = playLine(duel, seed);
    assert.equal(line.winner, "cowboy");
    await playOnTable(page, line);
    const win = settle(save, hunt, true).save;
    assert.deepEqual(await progress(page), win, "hunt " + number);
    assert.equal(win.collection[boss.reward] ?? 0, number === HUNTS ? 1 : 0);
    assert.equal(await page.locator("#sd-result [data-build-capture]").count(), Number(number === HUNTS));
    if (number < HUNTS && win.offer) {
      await page.locator(`#sd-result [data-choose="${win.offer[0]}"]`).click();
      save = choose(win, win.offer[0]);
      await page.waitForFunction((key) => JSON.parse(localStorage.getItem(key)).offer === null, SAVE_KEY);
    } else save = win;
    assert.deepEqual(await progress(page), save);
    console.log(`ok - ${duel.name}, seed ${seed}, Cowboys win`);
  }

  const capture = page.locator("#sd-result [data-build-capture]");
  assert.ok((await capture.innerText()).includes(TYPES[boss.reward].name));
  assert.equal(await page.locator(".table-award").innerText(), TYPES[boss.reward].name + " joins your collection");
  const bonus = page.locator("#sd-result section").filter({has: page.getByRole("heading", {name: "Choose one bonus card"})});
  assert.equal(await bonus.locator("[data-choose]").count(), save.offer.length);
  await capture.click();
  const add = `[data-zone="deck"][data-type="${boss.reward}"][data-by="1"]`;
  await focusIs(page, add);
  const rewardRow = page.locator(`[data-row="${boss.reward}"]`);
  assert.match(await rewardRow.innerText(), /one other card removed/);
  await page.keyboard.press("Enter");
  assert.match(await rewardRow.innerText(), /card you can spare/);
  assert.ok(await page.locator("#builder-save").isDisabled(), "17 cards cannot be saved");
  const replace = Object.keys(save.deck).find((type) => save.deck[type] > 0);
  await page.locator(`[data-zone="deck"][data-type="${replace}"][data-by="-1"]`).click();
  const nextDeck = {...save.deck, [boss.reward]: 1, [replace]: save.deck[replace] - 1};
  const expected = withDeck(save, nextDeck, save.side);
  await page.locator("#builder-save").press("Enter");
  await page.waitForFunction(({key, type}) => JSON.parse(localStorage.getItem(key)).deck[type] === 1, {key: SAVE_KEY, type: boss.reward});
  await page.reload();
  assert.deepEqual(await progress(page), expected, "the capture, chosen deck and unclaimed offer survive reload");
  const poster = page.locator(`[data-wanted-bounty="${boss.id}"]`);
  assert.equal(await poster.getAttribute("data-wanted-wins"), String(HUNTS));
  assert.equal(await poster.getAttribute("data-duel"), null, "a completed hunt cannot pay again");
  assert.equal(await poster.getAttribute("data-book-card"), boss.reward);
  assert.match(await poster.innerText(), /captured/i);
  await poster.press("Enter");
  const book = page.locator(".character-book[open]");
  assert.equal(await book.locator("h3").textContent(), TYPES[boss.reward].name);
  await page.keyboard.press("Escape");
  await focusIs(page, `[data-wanted-bounty="${boss.id}"]`);
  await page.keyboard.press("Escape");
  await page.locator("#camp-build").click();
  const count = page.locator(`[data-row="${boss.reward}"] [data-count="deck"]`);
  assert.equal(await count.innerText(), "1", "the re-opened builder shows the captured card in the deck");
  assert.equal(Object.values(expected.deck).reduce((n, c) => n + c, 0), DECK_SIZE);
  console.log(`ok - ${TYPES[boss.reward].name} earned once, saved in a legal ${DECK_SIZE}-card deck, and retained after reload`);
  return expected;
}

const bookText = (page, selector) => page.locator(`${book} ${selector}`).evaluate((el) => el.textContent);
async function browseBook(page, id) {
  await page.locator(`${book} .book-tabs [data-side="${TYPES[id].side}"]`).click();
  const portrait = page.locator(`${book} .book-portrait[data-id="${id}"]`);
  for (let turn = 0; turn < Object.keys(TYPES).length; turn++) {
    if (await portrait.isVisible()) return portrait.click();
    await page.locator(`${book} .book-pages button:last-child:not(:disabled)`).click();
  }
  throw new Error(id + " is missing from the Field Guide");
}

// Fresh career, after the free Dragon scout: the Wraith's poster is a Field Guide entry, not a duel.
async function wraithFieldGuide(page) {
  await page.locator(campWanted).press("Enter");
  await page.locator(wanted + "[open]").waitFor();
  const before = await stored(page);
  const poster = page.locator(wraithPoster);
  assert.equal(await poster.getAttribute("data-book-card"), wraith.boss);
  assert.equal(await poster.getAttribute("data-duel"), null, "a fresh career cannot start the Wraith hunt");
  assert.match(await poster.getAttribute("aria-label"), /Inspect in Field Guide/);
  await tabTo(page, wraithPoster);
  await page.keyboard.press("Enter");
  await page.locator(book).waitFor();
  const evaluate = (expression) => page.evaluate(expression);
  await checkBookEntry(evaluate, wraith.boss);
  assert.deepEqual(TYPES[wraith.boss].keys, ["ghostly"]);
  assert.ok((await bookText(page, ".book-rule")).includes(KEYWORDS.ghostly[1]), "the scouted Wraith explains Ghostly");
  assert.match(await bookText(page, ".book-ownership"), /^In Wizard deck/);
  assert.equal(await page.locator(buildBook).count(), 0, "a Wizard boss cannot open the Cowboy builder");
  await browseBook(page, wraith.reward);
  await checkBookEntry(evaluate, wraith.reward);
  assert.equal(await bookText(page, ".book-ownership"), "Uncollected");
  assert.equal(await page.locator(buildBook).count(), 0, "the unearned Captured Wraith cannot be built");
  await page.keyboard.press("Escape");
  await focusIs(page, wraithPoster);
  assert.deepEqual(await stored(page), before, "reading the Wraith in the Field Guide preserves every stored key");
  await page.keyboard.press("Escape");
  await focusIs(page, campWanted);
  console.log(`ok - fresh career: ${TYPES[wraith.boss].name} and ${TYPES[wraith.reward].name} read in the Field Guide from the Wanted poster by keyboard; nothing to build; storage unchanged`);
}

// Continues the Dragon career exactly as the browser saved it.
async function wraithCapture(page, dragonSave) {
  await page.goto(new URL(`?room=wanted&seed=${wraithSeed}`, site).href);
  assert.deepEqual(await progress(page), dragonSave, "the Wraith hunt starts from the saved Dragon career");
  const poster = page.locator(wraithPoster);
  assert.ok(dragonSave.offer?.length, "the Dragon's bonus card is still unclaimed");
  assert.equal(await poster.getAttribute("data-duel"), wraithHunt);
  assert.ok(await poster.isDisabled(), "an unclaimed bonus blocks the Wraith hunt");
  assert.match(await poster.getAttribute("aria-label"), /Claim your Camp reward first/);
  await page.keyboard.press("Escape");
  await page.locator(`#camp-claim [data-choose="${dragonSave.offer[0]}"]`).click();
  await page.waitForFunction((key) => JSON.parse(localStorage.getItem(key)).offer === null, SAVE_KEY);
  const claimed = choose(dragonSave, dragonSave.offer[0]);
  assert.deepEqual(await progress(page), claimed, "the Camp claim takes exactly the offered card");

  // Seeded saved history: the four earlier Wraith wins are written by progress.js and loaded by save code.
  let seeded = claimed;
  for (let number = 1; number < HUNTS; number++) {
    assert.ok(duelFor(seeded, wraithHunt), "seeded hunt " + number + " is legal");
    const win = settle(seeded, wraithHunt, true).save;
    seeded = win.offer ? choose(win, win.offer[0]) : win;
  }
  assert.equal(seeded.hunts[wraith.id], HUNTS - 1);
  assert.equal(seeded.collection[wraith.reward] ?? 0, 0);
  await page.locator('[data-camp-destination="camp-save"]').click();
  await page.locator("#camp-code").fill(encodeSave(seeded));
  await page.locator("#camp-load").click();
  await page.locator("#camp-code-replace").click();
  await page.waitForFunction(({key, id}) => JSON.parse(localStorage.getItem(key))?.hunts?.[id] > 0, {key: SAVE_KEY, id: wraith.id});
  assert.deepEqual(await progress(page), seeded, "publicly imported seeded history equals four Wraith wins on the Dragon career");
  console.log(`ok - seeded saved history: the browser's Dragon career plus ${HUNTS - 1} Wraith wins from progress.js, loaded by save code`);

  await page.goto(new URL(`?room=wanted&seed=${wraithSeed}`, site).href);
  assert.equal(await poster.getAttribute("data-wanted-wins"), String(HUNTS - 1));
  assert.equal(await page.locator(`[data-wanted-bounty="${boss.id}"]`).getAttribute("data-wanted-wins"), String(HUNTS));
  assert.match(await poster.getAttribute("aria-label"), new RegExp(`Start hunt ${HUNTS}`));
  await page.locator(`[data-duel="${wraithHunt}"]`).click();
  const duel = duelFor(seeded, wraithHunt);
  assert.ok((await page.locator("#sd-status").innerText()).includes(duel.name));
  const line = playLine(duel, wraithSeed);
  assert.equal(line.winner, "cowboy");
  await playOnTable(page, line);
  const win = settle(seeded, wraithHunt, true).save;
  assert.deepEqual(await progress(page), win, "the clicked fifth hunt pays exactly once");
  assert.equal(win.collection[wraith.reward], 1);
  console.log(`ok - ${duel.name}, seed ${wraithSeed}, won by clicks on the table`);

  const reward = TYPES[wraith.reward].name;
  const capture = page.locator("#sd-result [data-build-capture]");
  assert.ok((await capture.innerText()).includes(reward));
  assert.equal(await page.locator(".table-award").innerText(), reward + " joins your collection");
  const bonus = page.locator("#sd-result section").filter({has: page.getByRole("heading", {name: "Choose one bonus card"})});
  // A win offers no bonus once fewer than two earnable cards remain (true on this career); the screen must match.
  assert.equal(await bonus.locator("[data-choose]").count(), win.offer?.length ?? 0);
  assert.equal(await page.locator("#sd-result [data-choose]").count(), win.offer?.length ?? 0);
  await capture.click();
  await focusIs(page, `[data-zone="deck"][data-type="${wraith.reward}"][data-by="1"]`);
  await page.keyboard.press("Enter");
  assert.ok(await page.locator("#builder-save").isDisabled(), "17 cards cannot be saved");
  const replace = Object.keys(win.deck).find((type) => win.deck[type] > 0 && !TYPES[type].bounty);
  await page.locator(`[data-zone="deck"][data-type="${replace}"][data-by="-1"]`).click();
  const expected = withDeck(win, {...win.deck, [wraith.reward]: 1, [replace]: win.deck[replace] - 1}, win.side);
  await page.locator("#builder-save").press("Enter");
  await page.waitForFunction(({key, type}) => JSON.parse(localStorage.getItem(key)).deck[type] === 1, {key: SAVE_KEY, type: wraith.reward});
  await page.reload();
  assert.deepEqual(await progress(page), expected, "the Wraith capture, deck and offer state survive reload");
  assert.equal(expected.deck[boss.reward], 1, "the Dragon stays in the deck");
  assert.equal(Object.values(expected.deck).reduce((n, c) => n + c, 0), DECK_SIZE);

  assert.equal(await poster.getAttribute("data-wanted-wins"), String(HUNTS));
  assert.equal(await poster.getAttribute("data-duel"), null, "a completed hunt cannot pay again");
  assert.equal(await poster.getAttribute("data-book-card"), wraith.reward);
  assert.match(await poster.innerText(), /captured/i);
  await poster.press("Enter");
  await checkBookEntry((expression) => page.evaluate(expression), wraith.reward);
  assert.equal(await bookText(page, ".book-ownership"), "Owned · 1");
  await page.keyboard.press("Escape");
  await focusIs(page, wraithPoster);
  await page.keyboard.press("Escape");
  await page.locator("#camp-build").click();
  for (const type of [boss.reward, wraith.reward]) {
    assert.equal(await page.locator(`[data-row="${type}"] [data-count="deck"]`).innerText(), "1", type + " is in the re-opened deck");
  }
  assert.deepEqual(await progress(page), expected, "opening the poster, book and builder pays nothing");
  console.log(`ok - ${reward} earned once beside ${TYPES[boss.reward].name}; both saved in a legal ${DECK_SIZE}-card deck and retained after reload`);
}

const browser = await chromium.launch({executablePath: process.env.CHROME_PATH, args: ["--enable-unsafe-swiftshader"]});
try {
  const page = await browser.newPage({reducedMotion: "reduce", viewport: {width: 1100, height: 800}});
  page.setDefaultTimeout(10000);
  await scoutJourney(page);
  await wraithFieldGuide(page);
  const dragonSave = await paidHunts(page);
  await page.goto(new URL("graybox/?room=wanted", site).href);
  await focusIs(page, "#camp-bounties-title");
  await tabTo(page, scout);
  await page.keyboard.press("Enter");
  await page.getByRole("button", {name: "Back to Wanted"}).press("Enter");
  await focusIs(page, scout);
  console.log("ok - the lightweight Wanted link opens scouting and returns keyboard focus to its control");
  await wraithCapture(page, dragonSave);
} finally {
  await browser.close();
}
