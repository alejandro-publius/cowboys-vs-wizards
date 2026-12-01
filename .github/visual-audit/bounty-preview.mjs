import assert from "node:assert/strict";
import {createServer} from "node:http";
import {mkdir, readFile, writeFile} from "node:fs/promises";
import {pathToFileURL} from "node:url";
import {SAVE_KEY} from "../../src/game/showdown/campaign-store.js";
import {BOUNTIES, HUNTS, choose, newSave, settle, trailDone} from "../../src/game/showdown/progress.js";
import {checkBookEntry} from "../../scripts/check-character-book.mjs";

const out = "review";
await mkdir(out, {recursive: true});
const html = await readFile("dist/cowboys-vs-wizards-showdown-3d.html");
const server = createServer((request, response) => {
  if (new URL(request.url, "http://localhost").pathname !== "/") return response.writeHead(404).end();
  response.writeHead(200, {"content-type": "text/html; charset=utf-8"}).end(html);
});
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
const site = "http://127.0.0.1:" + server.address().port + "/";
const {chromium} = await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
const browser = await chromium.launch({
  executablePath: process.env.CHROME, headless: true,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
const wanted = ".outpost-wanted[open]";
const saloon = ".outpost-saloon[open]";
const art = (page, locator) => page.locator(locator).evaluate(node => getComputedStyle(node).backgroundImage);
const entries = Object.fromEntries(BOUNTIES.map(bounty => [bounty.id, bounty]));
const errors = [];
const report = {};

function cleared(save, id) {
  const win = settle(save, id, true).save;
  return win.offer ? choose(win, win.offer[0]) : win;
}

let capturedSave = newSave();
while (!trailDone(capturedSave)) capturedSave = cleared(capturedSave, "trail");
for (const bounty of BOUNTIES) {
  for (let win = 0; win < HUNTS; win++) capturedSave = cleared(capturedSave, "hunt:" + bounty.id);
}

async function prepare(width, height, captured) {
  const page = await browser.newPage({
    viewport: {width, height}, deviceScaleFactor: 1, reducedMotion: "reduce",
    hasTouch: width < 900, isMobile: width < 900,
  });
  page.setDefaultTimeout(7000);
  page.on("pageerror", error => errors.push(error.message));
  await page.route("**/*", route => route.request().url().startsWith(site) ? route.continue() : route.abort());
  if (captured) {
    await page.addInitScript(({key, save}) => localStorage.setItem(key, JSON.stringify(save)), {key: SAVE_KEY, save: capturedSave});
  }
  return page;
}
async function settlePaint(page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.querySelectorAll("dialog[open] [data-creature-art]")]
      .map(el => getComputedStyle(el).backgroundImage)
      .filter(url => url.startsWith('url("data:image/'))
      .map(async url => {
        const image = new Image();
        image.src = url.slice(5, -2);
        await image.decode();
      }));
  });
}
async function shot(page, name) {
  await settlePaint(page);
  await page.screenshot({path: out + "/" + name + ".png", timeout: 15000});
}
const poster = id => wanted + ' [data-wanted-bounty="' + id + '"]';
async function portraits(page) {
  const paintings = {};
  for (const id of Object.keys(entries)) {
    const painting = await art(page, poster(id) + " .sd-card-art");
    assert.match(painting, /^url\("data:image\/webp;base64,/);
    paintings[id] = painting;
  }
  assert.notEqual(paintings["graveyard-dragon"], paintings["lantern-wraith"]);
  return paintings;
}
async function heading(page) {
  const title = page.locator(wanted + " header h2");
  assert.equal((await title.textContent()).trim(), "Wanted");
  assert.ok(await title.evaluate(node => getComputedStyle(node).fontFamily.includes("MEK Sans")));
  assert.equal(await page.locator(wanted + " > header button").count(), 1);
  assert.equal(await page.locator(wanted + " .wanted-masthead:visible").count(), 0);
}
async function openIn(page, route, selector) {
  await page.goto(site + route, {waitUntil: "domcontentloaded"});
  await page.locator(selector).waitFor();
}
async function browse(page, id) {
  const book = saloon + " .character-book";
  const thumb = page.locator(book + ' [data-id="' + id + '"]');
  await page.locator(book + ' [data-side="cowboy"]').click();
  for (let i = 0; i < 5 && !await thumb.isVisible(); i++) {
    await page.locator(book + ' [aria-label="Next page"]').click();
  }
  await thumb.click();
  assert.equal(await thumb.getAttribute("aria-pressed"), "true");
  return book;
}

try {
  const fresh = await prepare(1440, 900, false);
  await openIn(fresh, "?menu=1&seed=0", "#menu-saloon");
  await fresh.locator("#menu-saloon").click();
  await fresh.locator(saloon + " [data-saloon-wanted]").click();
  await heading(fresh);
  const paintings = await portraits(fresh);
  await shot(fresh, "01_Wanted_Board");
  await fresh.locator(poster("lantern-wraith")).click();
  await fresh.locator("dialog.character-book[open]").waitFor();
  await checkBookEntry(source => fresh.evaluate(source), "wizard-lantern-wraith");
  assert.equal(await art(fresh, "dialog.character-book[open] .book-hero .sd-card-art"), paintings["lantern-wraith"]);
  await fresh.keyboard.press("Escape");
  await fresh.locator(wanted + " header button").click();
  await fresh.locator(saloon + " [data-saloon-wanted]:focus").waitFor();
  report.wanted = ["Two distinct paintings", "One heading and Back control", "Wraith field guide and Saloon return"];
  await fresh.close();

  const captured = await prepare(1440, 900, true);
  await openIn(captured, "?room=wanted&seed=0", wanted);
  for (const [id, bounty] of Object.entries(entries)) {
    assert.equal(await captured.locator(poster(id) + " .wanted-stamp").innerText(), "CAPTURED");
    assert.equal(await art(captured, poster(id) + " .sd-card-art"), paintings[id]);
    await captured.locator(poster(id)).click();
    await captured.locator("dialog.character-book[open]").waitFor();
    await checkBookEntry(source => captured.evaluate(source), bounty.reward);
    assert.equal(await art(captured, "dialog.character-book[open] .book-hero .sd-card-art"), paintings[id]);
    await captured.keyboard.press("Escape");
    await captured.locator(poster(id) + ":focus").waitFor();
  }
  await openIn(captured, "?menu=1&seed=0", "#menu-saloon");
  await captured.locator("#menu-saloon").click();
  for (const [id, name] of [["graveyard-dragon", "02_Saloon_Captured_Dragon"], ["lantern-wraith", "03_Saloon_Captured_Wraith"]]) {
    const reward = entries[id].reward;
    const book = await browse(captured, reward);
    const hero = await art(captured, book + " .book-hero .sd-card-art");
    const thumbnail = await art(captured, book + ' [data-id="' + reward + '"] .sd-card-art');
    assert.equal(hero, paintings[id]);
    assert.equal(thumbnail, hero);
    await shot(captured, name);
  }
  report.captured = ["Both captured cards reuse their Wanted image", "Both Saloon thumbnails match their full card", "Captured controls return focus"];
  await captured.close();

  for (const [width, height] of [[390, 844], [740, 375]]) {
    const phone = await prepare(width, height, false);
    await openIn(phone, "?room=wanted&seed=0", wanted);
    await heading(phone);
    await portraits(phone);
    assert.ok(await phone.locator(wanted).evaluate(dialog => dialog.scrollWidth <= dialog.clientWidth + 1));
    for (const id of Object.keys(entries)) {
      const bounds = await phone.locator(poster(id)).boundingBox();
      assert.ok(bounds.x >= 0 && bounds.x + bounds.width <= width + 1);
    }
    if (width === 390) {
      const scout = await phone.locator("#camp-scout-dragon .wanted-action").boundingBox();
      assert.ok(scout.y >= 0 && scout.y + scout.height <= height);
      await shot(phone, "04_Wanted_Phone");
    }
    report[width + "x" + height] = "Wanted loads with both portraits and no horizontal overflow";
    await phone.close();
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  server.close();
  await writeFile(out + "/checks.json", JSON.stringify({report, errors}, null, 2));
  console.log("BOUNTY_REVIEW " + JSON.stringify({report, errors}));
}
