import {createServer} from "node:http";
import {mkdir, readFile, stat, writeFile} from "node:fs/promises";
import path from "node:path";
import {pathToFileURL} from "node:url";

const [surface, revision, source, output] = process.argv.slice(2);
const basePath = "/cowboys-vs-wizards/";
const siteRoot = path.resolve(source, "dist/web");
const out = path.resolve(output);
await mkdir(path.join(out, "screenshots"), {recursive: true});
const capture = {surface, revision, screenshots: [], gaps: [], browserErrors: []};
const save = () => writeFile(path.join(out, "coverage.json"), JSON.stringify(capture, null, 2));
await save();
const mime = {".html":"text/html", ".js":"text/javascript", ".css":"text/css", ".json":"application/json",
  ".mp4":"video/mp4", ".png":"image/png", ".svg":"image/svg+xml", ".woff2":"font/woff2"};
const server = createServer(async (request, response) => {
  const pathname = new URL(request.url, "http://127.0.0.1").pathname;
  if (!pathname.startsWith(basePath)) return response.writeHead(404).end();
  const file = path.resolve(siteRoot, decodeURIComponent(pathname.slice(basePath.length)));
  if (file !== siteRoot && !file.startsWith(siteRoot + path.sep)) return response.writeHead(403).end();
  try {
    const target = (await stat(file)).isDirectory() ? path.join(file, "index.html") : file;
    return response.writeHead(200, {"content-type": mime[path.extname(target)] ?? "application/octet-stream"}).end(await readFile(target));
  } catch {
    return response.writeHead(404).end();
  }
});
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
const base = `http://127.0.0.1:${server.address().port}${basePath}`;
const {chromium} = await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
const browser = await chromium.launch({executablePath: process.env.CHROME, headless: true,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]});
const contexts = new Map();
const desktop = [1440, 900], portrait = [390, 844], landscape = [740, 375];
let page, viewport, activeContext;

async function use(size = desktop) {
  if (page && !page.isClosed()) await page.close();
  viewport = size;
  const key = size.join("x");
  if (!contexts.has(key)) {
    const [width, height] = size;
    const context = await browser.newContext({viewport: {width, height}, deviceScaleFactor: 1,
      isMobile: width < 1000, hasTouch: width < 1000, reducedMotion: "no-preference",
      acceptDownloads: false});
    await context.route("**/*", route => {
      const url = route.request().url();
      return url.startsWith(base) || /^(data|blob|about):/.test(url) ? route.continue() : route.abort();
    });
    contexts.set(key, context);
  }
  activeContext = contexts.get(key);
  await freshTab();
}

async function freshTab() {
  if (page && !page.isClosed()) await page.close();
  page = await activeContext.newPage();
  page.setDefaultTimeout(4500);
  page.setDefaultNavigationTimeout(28000);
  page.on("pageerror", error => {
    if (capture.browserErrors.length < 30) {
      const message = String(error.message).slice(0, 200);
      capture.browserErrors.push(message);
      console.log(`BROWSER ${surface} ${message}`);
    }
  });
}

const visible = (selector, scope = page) => scope.locator(selector).filter({visible:true});
const first = (selector, scope = page) => visible(selector, scope).first();
const wait = (selector, scope = page) => first(selector, scope).waitFor({state:"visible", timeout:5500});
async function click(selector, scope = page) {
  const target = first(selector, scope);
  try {
    await target.click({timeout:2100});
  } catch (error) {
    if (!await target.count() || !await target.isEnabled()) {
      throw new Error(`${selector}: ${String(error.message).split("\n")[0]}`);
    }
    try {
      await target.focus({timeout:4000});
      await target.press("Enter", {timeout:4000});
    } catch (keyboardError) {
      throw new Error(`${selector}: ${String(keyboardError.message).split("\n")[0]}`);
    }
  }
}
const open = async (relative = "?seed=0", expected = "#title-screen") => {
  await freshTab();
  await page.goto(base + relative, {waitUntil:"domcontentloaded"});
  if (expected) await wait(expected);
};
const slug = value => value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80) || "screen";
const list = (selector, attr, scope = page) => visible(selector, scope).evaluateAll((nodes, key) => nodes.map(node => ({
  id: node.getAttribute(key),
  name: (node.getAttribute("aria-label") || node.innerText || node.title).trim().replace(/\s+/g, " ")
})).filter(item => item.id), attr);

async function shot(label, via, options = {}) {
  if (options.expected) await wait(options.expected);
  await page.evaluate(() => Promise.race([document.fonts.ready, new Promise(resolve => setTimeout(resolve, 550))]));
  if (options.motion) await page.waitForTimeout(options.motion);
  const id = String(capture.screenshots.length + 1).padStart(3, "0");
  const file = `screenshots/${id}-${slug(label)}-${viewport.join("x")}.png`;
  await page.screenshot({path:path.join(out, file), timeout:20000, fullPage:options.fullPage ?? false, caret:"hide"});
  capture.screenshots.push({label, via, file, viewport:viewport.join("×"), route:page.url().slice(base.length)});
  await save();
  console.log(`CAPTURE ${surface} ${id} ${label}`);
}
async function attempt(label, run) {
  try {
    await run();
  } catch (error) {
    const message = String(error.message).split("\n").slice(0, 2).join(" ").slice(0, 300);
    capture.gaps.push({label, message, route:page?.url().slice(base.length) ?? ""});
    await save();
    console.log(`GAP ${surface} ${label}: ${message}`);
  }
}
const title = () => open("?seed=0&menu=1");
const enterCamp = async () => { await title(); await click("#menu-play"); await wait("#showdown-camp"); };
const campRoom = target => `[data-camp-destination="${target}"]`;
const board = "#showdown:not([hidden]) #sd-field";
const boardShot = async (label, via) => {
  await wait(board);
  await page.waitForFunction(() => document.querySelector("#sd-field canvas.sd-world")?.width > 0, null, {timeout:13000});
  await shot(label, via, {motion:200});
};
const chooseOutrider = async () => {
  await wait('#sd-field canvas.sd-world');
  await click('[data-slot^="cowboy-"]:enabled:has-text("Outrider")');
  await wait('[data-base="wizard"][data-enemy]');
};
const saloon = async (review = false) => {
  if (review) await open("?saloon=review", '.outpost-saloon[open] [data-saloon-page="home"]');
  else { await title(); await click("#menu-saloon"); }
  await wait('.outpost-saloon[open] [data-saloon-page="home"]');
};
const station = key => `[data-saloon-page="${key}"]`;
const saloonPick = async (key, scope) => { await click(`[data-saloon-show="${key}"]`, scope); await wait(station(key)); };
const attacks = async () => { await title(); await click("#title-screen .sd-open-attacks"); await wait(".sd-attack-gallery[open]"); };
const more = async () => { await title(); await click("#title-screen [data-title-more]"); };
const esc = () => page.keyboard.press("Escape");

async function afterClicks(items, prefix, scope = page) {
  for (const [query, label] of items) {
    await attempt(label, async () => { await click(query, scope); await shot(label, `${prefix} → ${label}`); });
  }
}

async function choices(selector, attr, prefix, group, scope = page) {
  const items = await list(selector, attr, scope);
  for (const {id, name} of items) {
    await attempt(`${group} · ${name}`, async () => {
      await click(`${selector}[${attr}=${JSON.stringify(id)}]`, scope);
      await shot(`${group} · ${name}`, `${prefix} → ${name}`);
    });
  }
}

async function campScreens() {
  await attempt("Camp map", async () => {
    await enterCamp(); await shot("Camp map", "Title → Camp");
  });
  for (const [target, label] of [
    ["camp-rivals-title","Rivals"], ["camp-bounties-title","Wanted"], ["camp-open-title","Open range"],
    ["camp-practice","Practice"], ["camp-save","Save code"], ["camp-collection-room","Camp ledger"],
    ["frontier-atlas","Frontier Atlas"]
  ]) {
    await attempt(label, async () => {
      await enterCamp();
      await click(campRoom(target));
      const room = page.locator(`#room-for-${target}[open]`);
      await room.waitFor();
      const route = `Title → Camp → ${label}`;
      await shot(label, route);
      if (target === "frontier-atlas") {
        await first(".atlas-scroll").evaluate(node => node.scrollBy({left:310, top:-150, behavior:"instant"}));
        await shot("Frontier Atlas · eastern and winter regions", `${route} → pan map`);
      }
      if (target === "camp-collection-room") {
        const disclosures = [
          ["#camp-report > summary", "Playtest report"],
          ["#camp-ledger > summary", "Campaign ledger"],
          ["#ledger-even-fight > summary", "Even Fight history"]
        ];
        for (const item of disclosures) if (await first(item[0], room).count()) await afterClicks([item], route, room);
      }
      if (target === "camp-practice") {
        await afterClicks([["summary:has-text('Challenge replays')","Challenge replays"], ["#camp-even-fight > summary","Even Fight preview"]], route, room);
        if (await first("#camp-wizard-lesson", room).count()) {
          await click("#camp-wizard-lesson", room);
          await shot("Saved Wizard lesson", `${route} → Challenge replays → Open saved Wizard lesson`, {motion:300});
        }
      }
      if (target === "camp-save") {
        const field = first("#camp-code", room);
        if (await field.count()) {
          await field.fill("invalid-review-example");
          await click("#camp-load", room);
          await shot("Save code · invalid code", `${route} → Load invalid code`);
        }
      }
      if (target === "camp-open-title") {
        await click('[data-two="3"]', room);
        await shot("Two players · best of three handoff", `${route} → Two players, best of three`);
        if (await first("#sd-ready").count()) {
          await click("#sd-ready"); await boardShot("Two players · first turn", "Open range → Best of three → I’m ready");
        }
      }
    });
  }
  await attempt("Deck builder", async () => {
    await enterCamp();
    await click("#camp-build"); await wait("#showdown-builder");
    await shot("Deck builder", "Title → Camp → Build deck");
    const minus = '#builder-rows [data-zone="deck"][data-by="-1"]:enabled';
    const plus = '#builder-rows [data-zone="deck"][data-by="1"]:enabled';
    await afterClicks([[minus,"Remove a card"],[plus,"Add a card"]], "Deck builder");
    const tabs = await list('#showdown-builder [role="tab"][id]', "id");
    for (const {id,name} of tabs) await afterClicks([[`[id=${JSON.stringify(id)}]`,name]], "Deck builder");
  });
}

async function bootHill() {
  await title(); await click("#menu-challenge");
  await click('#frontier-play [data-mode="campaign"]');
  await click('#frontier-play [data-stage="boot-hill"]');
  await wait(board);
}

async function duelControls() {
  await attempt("Boot Hill duel and controls", async () => {
    await bootHill();
    await boardShot("Boot Hill · opening hand", "Title → Play → Campaign → Boot Hill");
    if (await first("#sd-listen").count()) {
      await click("#sd-listen");
      await boardShot("Listen · narrated board controls", "Boot Hill → Listen");
      if (await first("#sd-listen").count()) await click("#sd-listen");
    }
    const hand = '#sd-hand [data-card]:enabled';
    const card = await list(hand, "data-card");
    for (const {id, name} of card) {
      await attempt(`Boot Hill hand · ${id}`, async () => {
        await click(`${hand}[data-card=${JSON.stringify(id)}]`);
        await boardShot(`Hand selection · ${name.split(" Troop")[0].split(" Spell")[0].slice(0, 45)}`, `Boot Hill → select ${id}`);
        if (await first("#sd-cancel").count()) await click("#sd-cancel");
      });
    }
    const handTroop = '#sd-hand [data-frame="troop"][data-card]:enabled';
    if (await first(handTroop).count()) {
      await click(handTroop);
      if (await first("#sd-board [data-slot].sd-can:enabled").count()) {
        await click("#sd-board [data-slot].sd-can:enabled");
        await boardShot("Boot Hill · summon resolved", "Select a troop → choose an open slot");
      }
    }
    await click("#sd-end");
    await boardShot("Boot Hill · end turn", "Boot Hill → End turn");
    await page.waitForTimeout(750);
    if (await first("#sd-zone-rails [data-board-zone-details] > summary").count()) {
      await click("#sd-zone-rails [data-board-zone-details] > summary");
      await boardShot("Board zones · decks, traps and graveyards", "Boot Hill → Board zones");
    }
  });
  for (const branch of ["ride","fight"]) {
    await attempt(`Ride or Fight · ${branch}`, async () => {
      await open("?outrider=case-e", board);
      await boardShot("Ride or Fight · opening", "Ride or Fight challenge");
      await chooseOutrider();
      await boardShot("Outrider · target forecast", "Ride or Fight → select Outrider");
      if (branch === "ride") {
        for (const [control, label] of [[".table-compare","Compare targets"], [".table-hand-rules > summary","Hand rules"]]) {
          if (await first(control).count()) {
            await click(control);
            await shot(`Outrider · ${label}`, `Outrider selected → ${label}`);
            await esc();
          }
        }
      }
      await click(branch === "ride" ? '[data-base="wizard"][data-enemy]' : '[data-slot^="wizard-"][data-enemy]');
      await wait("#sd-boot-hill");
      await boardShot(branch === "ride" ? "Outrider · ride result" : "Outrider · fight result", `Ride or Fight → Outrider → ${branch === "ride" ? "Wizards’ Base" : "Skeleton"}`);
    });
  }
}

async function battleRecovery() {
  await attempt("Boot Hill · guided first turn", async () => {
    // This documented direct route gives the same playable Boot Hill board as the Campaign ticket.
    await open("?board=1&seed=0", board);
    await boardShot("Boot Hill · opening hand", "Open Boot Hill at /?board=1&seed=0");
    const hand = '#sd-hand [data-card][data-frame="troop"]:enabled';
    await click(hand);
    await boardShot("Boot Hill · troop selected", "Boot Hill → select a troop");
    const summon = "#sd-board [data-slot].sd-can:enabled";
    await click(summon);
    await boardShot("Boot Hill · troop summoned", "Select troop → choose an open slot");
    if (await first("#sd-end:enabled").count()) {
      await click("#sd-end:enabled");
      await boardShot("Boot Hill · end turn", "Boot Hill → End turn");
    }
    const zones = "#sd-zone-rails [data-board-zone-details] > summary";
    if (await first(zones).count()) await afterClicks([[zones, "Boot Hill · Board zones"]], "Boot Hill");
  });
  await duelControls();
}

async function trailScreens() {
  const src = path.resolve(source);
  const {newSave, settle, choose, RIVALS, BOUNTIES, HUNTS} = await import(pathToFileURL(path.join(src,"src/game/showdown/progress.js")).href);
  const {TRAIL} = await import(pathToFileURL(path.join(src,"src/game/showdown/trail.js")).href);
  const {SAVE_KEY} = await import(pathToFileURL(path.join(src,"src/game/showdown/campaign-store.js")).href);
  const claim = save => save.offer?.length ? choose(save, save.offer[0]) : save;
  const restore = async (save, route) => {
    await title();
    await page.evaluate(([key,value]) => localStorage.setItem(key, JSON.stringify(value)), [SAVE_KEY, save]);
    if (route) await open(route, null);
    else await enterCamp();
  };
  let progress = newSave();
  for (const {id,name} of TRAIL) {
    await attempt(`Trail · ${name}`, async () => {
      await restore(progress);
      await shot(`Camp · ${name} unlocked`, `Camp → ${name} is the next Trail stop`);
      await click("#camp-start-trail");
      if (await first('#frontier-play [data-mode="campaign"]').count()) await click('#frontier-play [data-mode="campaign"]');
      if (await first(`#frontier-play [data-stage="${id}"]:enabled`).count()) await click(`#frontier-play [data-stage="${id}"]:enabled`);
      await boardShot(`Trail battlefield · ${name}`, `Camp → Play ${name}`);
    });
    const won = settle(progress, "trail", true).save;
    if (id === "boot-hill") {
      await attempt("Camp reward claim", async () => {
        await restore(won);
        await shot("Camp · choose a win reward", "Return to Camp after a Trail win", {expected:"#camp-claim [data-choose]"});
        const option = first("#camp-claim [data-choose]");
        const name = (await option.innerText()).trim().split("\n")[0];
        await option.click();
        await shot("Camp · reward claimed", `Camp → claim ${name}`);
        await click("#camp-claim [data-build-reward]");
        await shot("Deck builder · selected reward", "Camp → claimed reward → Build with card", {expected:"#showdown-builder"});
      });
    }
    progress = claim(won);
  }
  await attempt("Trail completed and pack", async () => {
    await restore(progress);
    await shot("Camp · Trail complete", "Complete all six Trail stops");
    await click("#camp-pack");
    await shot("Camp · opened reward pack", "Camp → Open a pack");
    await click("#camp-pack-done");
    await shot("Camp · pack added to collection", "Camp → opened pack → Add to collection");
  });
  await attempt("Rivals unlocked", async () => {
    await restore(progress);
    await click(campRoom("camp-rivals-title"));
    await shot("Rivals · unlocked", "Complete the Trail → Camp → Rivals");
  });
  for (const rival of RIVALS) {
    const id = `rival:${rival.id}`;
    await attempt(`Rival duel · ${rival.name}`, async () => {
      await restore(progress);
      await click(campRoom("camp-rivals-title")); await click(`#camp-rivals [data-duel=${JSON.stringify(id)}]`);
      await boardShot(`Rival duel · ${rival.name}`, `Complete the Trail → Rivals → ${rival.name}`);
    });
    progress = claim(settle(progress, id, true).save);
  }
  for (const bounty of BOUNTIES) {
    const id = `hunt:${bounty.id}`;
    await attempt(`Wanted hunt · ${bounty.name}`, async () => {
      await restore(progress, "?room=wanted");
      await shot("Wanted · hunts unlocked", "Complete the Trail → Wanted");
      const hunt = first(`[data-duel=${JSON.stringify(id)}]`);
      await hunt.click();
      await boardShot(`Wanted hunt · ${bounty.name}`, `Wanted → ${bounty.name}`);
    });
    for (let i=0;i<HUNTS;i++) progress = claim(settle(progress,id,true).save);
  }
  await attempt("Wanted captures", async () => {
    await restore(progress, "?room=wanted");
    await shot("Wanted · both captures earned", "Win the five hunts for each Wanted target → reopen Wanted",
      {expected:"#room-for-camp-bounties-title[open]"});
  });
  for (const [control,label] of [['[data-duel="open"]',"Open range · Even match"],['[data-match="open"]',"Open range · best of three"]]) {
    await attempt(label, async () => {
      await restore(progress);
      await click(campRoom("camp-open-title")); await click(control);
      await boardShot(label, `Complete the Trail → Open range → ${label.split(" · ")[1]}`);
    });
  }
}

async function titleAndModes() {
  await attempt("Title and More menu", async () => {
    await title(); await shot("Title screen", "Open Showdown");
    await click("#title-screen [data-title-more]"); await shot("Title · More menu", "Title → More");
    for (const item of await list('#title-screen details[open] a[href]', 'href')) {
      if (item.id.endsWith(".mp4")) {
        await attempt("Trailer player", async () => {
          await open(item.id.replace(/^\.\//,"").replace(/^\//,""), "video");
          await shot("Trailer player", "Title → More → trailer", {motion:700});
        });
      }
    }
  });
  for (const [mode, label] of [["campaign","Campaign"],["even","Even Fight"]]) {
    await attempt(`Play → ${label}`, async () => {
      await title(); await click("#menu-challenge"); await wait("#frontier-play[open]");
      if (mode === "campaign") await shot("Play picker", "Title → Play");
      await click(`#frontier-play [data-mode="${mode}"]`);
      await shot(`${label} · battlefields page 1`, `Play → ${label}`);
      for (let i = 2; i < 8 && await first('#frontier-play [data-flow="next"]:enabled').count(); i++) {
        await click('#frontier-play [data-flow="next"]:enabled');
        await shot(`${label} · battlefields page ${i}`, `Play → ${label} → Next battlefields × ${i - 1}`);
      }
      if (mode === "even") {
        const stages = await list('#frontier-play [data-stage]:enabled', 'data-stage');
        for (const {id} of stages.slice(0, 1)) {
          await click(`#frontier-play [data-stage="${id}"]`);
          await boardShot("Even Fight · board", `Play → Even Fight → ${id}`);
        }
      }
    });
  }
  await attempt("Settings", async () => {
    await more();
    const settings = first('#title-screen :is(button,a):text-matches("settings", "i")');
    if (await settings.count()) { await settings.click(); await shot("Settings", "Title → More → Settings"); }
    else capture.gaps.push({label:"Settings", message:"No Settings destination in the current title menu.", route:""});
  });
}

async function saloonBook(all = true) {
  const book = page.locator('.outpost-saloon[open] [data-saloon-page="home"] .character-book');
  await book.waitFor();
  const tabs = visible(".book-tabs button", book);
  for (let faction=0; faction<await tabs.count(); faction++) {
    const tab = tabs.nth(faction);
    const side = (await tab.innerText()).trim();
    await tab.click();
    await shot(`Saloon book · ${side}`, `Title → Saloon → ${side}`);
    for (let n=1;n<=7;n++) {
      if (n > 1) await shot(`Saloon book · ${side} page ${n}`, `Saloon → ${side} → Next page × ${n-1}`);
      const tiles = await list(".book-grid [data-id]", "data-id", book);
      for (const {id,name} of all ? tiles : tiles.slice(0, 2)) {
        await attempt(`Book · ${id}`, async () => {
          await click(`.book-grid [data-id=${JSON.stringify(id)}]`, book);
          const label = (await book.locator(".book-entry h3").innerText()).trim() || name;
          await shot(`Book portrait · ${label}`, `Saloon → ${side} → ${label}`);
          const details = first(".book-details:not([open]) > summary", book);
          if (await details.count()) {
            await details.click();
            await shot(`Book details · ${label}`, `Saloon → ${side} → ${label} → Details`);
            const rules = visible(".book-rule details > summary", book);
            for (let rule=0;rule<await rules.count();rule++) {
              const control = rules.nth(rule), keyword = (await control.innerText()).trim();
              await control.click();
              await shot(`Book keyword · ${label} · ${keyword}`, `Saloon → ${label} → Details → ${keyword}`);
            }
          }
        });
      }
      const next = first('.book-pages button[aria-label="Next page"]:enabled', book);
      if (!all || !await next.count()) break;
      await next.click();
    }
  }
}

async function saloonScreens() {
  await attempt("Night Shift Saloon entrance and book", async () => {
    await saloon();
    await shot("Night Shift Saloon · entrance", "Title → Saloon");
    await click('.outpost-saloon[open] .book-watch');
    await shot("Saloon book · watch a move", "Saloon → Watch move", {expected:".sd-gallery.book-replay[open]", motion:500});
    await esc();
    await saloonBook();
  });
  await attempt("Billy’s duel", async () => {
    await saloon(); await saloonPick("table");
    await shot("Billy’s duel table", "Saloon → Billy’s duel");
    for (const line of ["baseline","candidate"]) {
      for (const reply of ["attack","cover"]) {
        await attempt(`Billy · ${line} · ${reply}`, async () => {
          await saloon(); await saloonPick("table");
          await click(`[data-shot="${line}"]`, page.locator(station("table")));
          if (reply === "attack") await shot(`Billy’s duel · ${line} shot`, `Saloon → Billy’s duel → ${line} shot`);
          await click(`[data-reply="${reply}"]`, page.locator(station("table")));
          await shot(`Billy’s duel · ${line} · ${reply}`, `Saloon → Billy’s duel → ${line} shot → ${reply}`, {motion:350});
        });
      }
    }
  });
  await attempt("Card Forge", async () => {
    await saloon(); await saloonPick("forge");
    const room = page.locator(station("forge"));
    await shot("Card Forge", "Saloon → Forge");
    for (const variant of ["all","enemy"]) {
      await attempt(`Forge · Hellfire ${variant}`, async () => {
        await click(`.forge-hellfire button[value="${variant}"]:enabled`, room);
        await shot(`Forge · Hellfire ${variant}`, `Saloon → Forge → Hellfire ${variant}`);
        if (await first(".forge-hellfire [data-retry]", room).count()) await click(".forge-hellfire [data-retry]", room);
      });
    }
    await afterClicks([["#forge-own-title","Write a card request"],["summary:has-text('Run your request in Kiro')","Kiro request instructions"],["#forge-showcase-title","Forge report"]], "Saloon → Forge", room);
  });
  for (const [id,label] of [["shift","Shift recording"],["ruling","Balance ruling"],["rules","Rules desk"],["arena","Agent arena"]]) {
    await attempt(label, async () => {
      await saloon(id === "shift"); await saloonPick("journal");
      if (id === "shift") await shot("Saloon journal index", "Saloon → Journal");
      await saloonPick(id);
      const prefix = `Saloon → Journal → ${label}`;
      const room = page.locator(station(id));
      await shot(label, prefix);
      if (id === "shift") {
        await afterClicks([[".saloon-audit > summary","Balance test results"],["summary:has-text('Shift history')","Shift history"],
          [".saloon-replay","Replay from start"],[".saloon-step","Step through shift"],[".saloon-play","Play shift"]], prefix, room);
      } else if (id === "ruling") {
        await afterClicks([['[data-ruling-pick="keep"]',"Keep current card"],['[data-ruling-compare]',"Compare one deal"]], prefix, room);
      } else if (id === "rules") {
        const prompts = visible('button:not([type="submit"])', room);
        for (let i=0; i<await prompts.count() && i<10; i++) {
          const prompt = prompts.nth(i), question = (await prompt.innerText()).trim();
          await attempt(question, async () => { await prompt.click(); await shot(`Rules desk · ${question}`, `${prefix} → ${question}`); });
        }
      } else {
        await afterClicks([['[data-arena-step="forward"]',"Agent arena · next moves"],['[data-arena-step="back"]',"Agent arena · previous moves"]], prefix, room);
      }
    });
  }
  await attempt("Saloon → Wanted", async () => {
    await saloon(); await click("[data-saloon-wanted]"); await wait("#room-for-camp-bounties-title[open]");
    await shot("Saloon Wanted board", "Saloon → Wanted");
    await wantedPapers("Saloon → Wanted");
  });
  await attempt("Saloon → Poker", async () => {
    await saloon(); await click(".outpost-poker-link");
    await page.waitForTimeout(500);
    const frame = page.frameLocator('[data-saloon-page="poker"] iframe');
    if (await page.locator('[data-saloon-page="poker"] iframe:visible').count()) {
      await wait("#screen", frame); await shot("Saloon poker booth", "Saloon → Poker");
      await pokerActions(frame, "Saloon → Poker");
    } else {
      await wait("#screen"); await shot("Boot Hill Poker via Saloon", "Saloon → Poker");
    }
  });
}

async function wantedPapers(prefix) {
  const room = page.locator("#room-for-camp-bounties-title[open]");
  const disclosures = await list("details > summary[id]", "id", room);
  for (const {id,name} of disclosures) await afterClicks([[`[id=${JSON.stringify(id)}]`,name]], prefix, room);
  const bills = await list("button[data-duel]:enabled", "data-duel", room);
  for (const {id,name} of bills) {
    await attempt(`Wanted paper · ${id}`, async () => {
      await click(`button[data-duel=${JSON.stringify(id)}]`, room);
      await shot(`Wanted · ${name.slice(0, 65)}`, `${prefix} → ${name.slice(0, 70)}`, {motion:300});
      const back = first("#sd-home");
      if (await back.count()) await back.click();
      if (!await room.count()) await open("?room=wanted", "#room-for-camp-bounties-title[open]");
    });
  }
}

async function galleryScreens() {
  await attempt("Attacks catalog", async () => {
    await attacks();
    await shot("Attacks · all moves", "Title → Attacks");
    const filters = await list(".ag-filters [data-filter]", "data-filter");
    for (const {id,name} of filters.filter(({id})=>id!=="all")) {
      await click(`.ag-filters [data-filter=${JSON.stringify(id)}]`);
      await shot(`Attacks · ${name}`, `Title → Attacks → ${name}`);
    }
    await click('.ag-filters [data-filter="all"]');
    await choices(".ag-grid [data-move]", "data-move", "Attacks → All moves", "Attack inspector");
    for (const id of ["rune-cannon","singularity","hellfire","outrider","dragon","lasso","dynamiter"]) {
      const tile = `.ag-grid [data-move="${id}"]`;
      if (!await first(tile).count()) continue;
      await attempt(`Attack playback · ${id}`, async () => {
        await click(tile); await click(".ag-replay"); await page.waitForTimeout(450);
        await shot(`Attack playback · ${id}`, `Attacks → ${id} → Replay attack`);
        await attacks();
      });
    }
    await click(".ag-play-reel");
    await shot("Attack reel · playing", "Attacks → Play reel", {motion:500});
  });
  await attempt("Card gallery", async () => {
    await more(); await click("#title-screen details .sd-open-gallery");
    const gallery = page.locator(".sd-gallery[open]");
    await gallery.waitFor();
    await shot("Card gallery", "Title → More → Card gallery");
    await choices("[data-art]", "data-art", "Title → More → Card gallery", "Gallery card", gallery);
    await afterClicks([['[data-step="1"]',"Card gallery · next card"],
      ['[data-step="-1"]',"Card gallery · previous card"], [".sd-gallery-reel", "Card gallery · troop reel"]], "Card gallery", gallery);
  });
  await attempt("Standalone character book", async () => {
    await more(); await click("#title-screen details .book-launch");
    await shot("Character book · standalone", "Title → More → Character book", {expected:".character-book[open]"});
    if (await first(".character-book[open] .book-watch").count()) {
      await click(".character-book[open] .book-watch");
      await shot("Character book · replay", "Title → More → Character book → Watch", {motion:500});
    }
  });
  await attempt("Practice and Dragon moves", async () => {
    for (const [query,label] of [["?practice=0","Practice · deal 0"],["?practice=60","Practice · deal 60"],
      ["?turn=dragon-c5","Graveyard Dragon · turn"],["?turn=dragon-c5-70","Graveyard Dragon · alternate turn"]]) {
      await attempt(label, async () => { await open(query, board); await boardShot(label, query); });
    }
  });
}

async function attackInspection() {
  await attacks();
  await shot("Attacks · all moves", "Title → Attacks");
  for (const {id,name} of await list(".ag-filters [data-filter]", "data-filter")) {
    if (id === "all") continue;
    await attempt(`Attack filter · ${name}`, async () => {
      await click(`.ag-filters [data-filter=${JSON.stringify(id)}]`);
      await shot(`Attacks · ${name}`, `Title → Attacks → ${name}`);
    });
  }
  await click('.ag-filters [data-filter="all"]');
  await choices(".ag-grid [data-move]", "data-move", "Attacks → All moves", "Attack inspector");
  for (const id of ["rune-cannon","singularity","hellfire","outrider","dragon","lasso","dynamiter"]) {
    await attempt(`Attack playback · ${id}`, async () => {
      await attacks();
      const tile = `.ag-grid [data-move="${id}"]`;
      if (!await first(tile).count()) return;
      await click(tile);
      await click(".ag-replay");
      await shot(`Attack playback · ${id}`, `Attacks → ${id} → Replay attack`, {motion:420});
    });
  }
}

async function tableReplies() {
  for (const line of ["baseline","candidate"]) {
    for (const reply of ["attack","cover"]) {
      await attempt(`Billy · ${line} · ${reply}`, async () => {
        await saloon(); await saloonPick("table");
        const room = page.locator(station("table"));
        const shotButton = first(`[data-shot="${line}"]`, room);
        if (await shotButton.getAttribute("aria-pressed") !== "true") await click(`[data-shot="${line}"]`, room);
        await click(`[data-reply="${reply}"]`, room);
        await shot(`Billy’s duel · ${line} · ${reply}`, `Saloon → Billy’s duel → ${line} shot → ${reply}`, {expected:".saloon-reply-result",motion:250});
      });
    }
  }
}

async function pokerActions(scope, prefix) {
  for (const id of ["1","2","3","4","5","Enter","r","n","q"]) {
    const control = `[data-key=${JSON.stringify(id)}]`;
    const label = ({Enter:"Draw",r:"Replay",n:"New deal",q:"Hang up"})[id] ?? `Hold card ${id}`;
    if (!await first(control,scope).count()) {
      capture.gaps.push({label:`${prefix} · ${label}`, message:"Control did not appear in the current deal.", route:page.url().slice(base.length)});
      continue;
    }
    await afterClicks([[control,`Poker · ${label}`]], prefix, scope);
  }
}

async function supportScreens() {
  await attempt("Boot Hill Poker", async () => {
    await open("poker/?seed=5", "#screen");
    await shot("Boot Hill Poker · standalone", "Open /poker/");
    await pokerActions(page, "Boot Hill Poker");
  });
  await attempt("Replay Inspector", async () => {
    await open("replay/", "main");
    await shot("Replay Inspector · Billy sample", "Open /replay/");
    await afterClicks([["#next","Replay Inspector · next move"],["#previous","Replay Inspector · previous move"],
      ["#jump","Replay Inspector · first divergence"],['details:has-text("Rules and sources") > summary',"Replay Inspector · rules and sources"]], "Replay Inspector");
    const inspect = visible(".data > summary");
    for (let i=0;i<await inspect.count();i++) {
      await inspect.nth(i).click(); await shot(`Replay Inspector · event fields ${i+1}`, "Replay Inspector → Inspect seat view and event fields");
    }
  });
  await attempt("Replay Room", async () => {
    await open("?room=replay", null);
    await shot("Replay Room", "Open the Replay Room");
    if (await first('[data-billy-line="candidate"]').count()) {
      await click('[data-billy-line="candidate"]');
      await shot("Replay Room · candidate Billy", "Replay Room → Proposed Billy");
      await afterClicks([['[data-billy-step="next"]',"Replay Room · next move"],['[data-billy-step="back"]',"Replay Room · previous move"]], "Replay Room");
    }
  });
  await attempt("Graybox", async () => {
    await open("graybox/?seed=0");
    await shot("Graybox · title", "Open /graybox/");
    await click("#menu-play"); await shot("Graybox · Camp", "Graybox → Play", {expected:"#showdown-camp"});
    await click('#camp-trail [data-duel="trail"]');
    await shot("Graybox · duel", "Graybox → Camp → Boot Hill", {expected:"#showdown"});
  });
  await attempt("Showdown rules reference", async () => {
    await open("showdown/", null);
    await shot("Showdown rules reference", "Open /showdown/");
    const headings = await page.locator("main h2, body > section h2").evaluateAll(nodes => nodes.map(n=>n.textContent.trim()).filter(Boolean));
    for (const name of [...new Set(headings)].slice(0, 18)) {
      await attempt(`Rules reference · ${name}`, async () => {
        const heading = page.getByRole("heading", {name, exact:true}).filter({visible:true}).first();
        if (!await heading.count()) return;
        await heading.scrollIntoViewIfNeeded();
        await shot(`Rules reference · ${name}`, `/showdown/ → ${name}`);
      });
    }
  });
  await attempt("Illustrated compatibility route", async () => {
    const [main, alias] = await Promise.all([readFile(path.join(siteRoot,"index.html")),readFile(path.join(siteRoot,"3d/index.html"))]);
    if (!main.equals(alias)) {
      await open("3d/?seed=0");
      await shot("Illustrated compatibility route", "Open /3d/");
    } else capture.alias = "/3d/ is byte-identical to the illustrated root.";
  });
}

async function mobileScreens() {
  for (const size of [portrait, landscape]) {
    await use(size);
    const label = size===portrait ? "Portrait" : "Landscape";
    for (const [place, navigate] of [
      ["Title",title],["Play",async()=>{await title();await click("#menu-challenge");}],
      ["Campaign",async()=>{await title();await click("#menu-challenge");await click('#frontier-play [data-mode="campaign"]');}],
      ["Boot Hill",bootHill],["Camp",enterCamp],
      ["Saloon",()=>saloon()],["Billy’s duel",async()=>{await saloon();await saloonPick("table");}],
      ["Forge",async()=>{await saloon();await saloonPick("forge");}],
      ["Journal",async()=>{await saloon();await saloonPick("journal");}],
      ["Wanted",async()=>{await saloon();await click("[data-saloon-wanted]");await wait("#room-for-camp-bounties-title[open]");}],
      ["Frontier Atlas",async()=>{await enterCamp();await click(campRoom("frontier-atlas"));}],
      ["Attacks",attacks],["Outrider forecast",async()=>{await open("?outrider=case-e",board);await chooseOutrider();}]
    ]) {
      await attempt(`${label} · ${place}`, async () => {
        await navigate(); await shot(`${label} · ${place}`, `Open ${place} at ${size.join("×")}`, {motion:140});
      });
    }
  }
}

async function draftArcs() {
  for (const size of [desktop, portrait, landscape]) {
    await use(size);
    await attempt("Update Arcs gallery", async () => {
      await attacks();
      await click('.ag-filters :is([data-filter="arcs"],[data-filter="updates"]), .ag-filters button:has-text("Update Arcs")');
      const arcDialog = first('dialog[open]:has-text("Frostcrown Divide")');
      await arcDialog.waitFor();
      await shot("Update Arcs · three-arc roster", "Title → Attacks → Update Arcs");
      if (size!==desktop) return;
      for (const name of ["Sundown Mesa","The Veiled Coast","Frostcrown Divide"]) {
        await attempt(`Arc detail · ${name}`, async () => {
          const button = arcDialog.getByRole("button", {name:new RegExp(name, "i")}).filter({visible:true}).first();
          await button.click();
          await shot(`Update Arcs · ${name}`, `Update Arcs → ${name}`);
          await arcDialog.getByRole("button", {name:/preview arc/i}).click();
          await shot(`Arc battlefield preview · ${name}`, `Update Arcs → ${name} → Preview Arc`);
          await arcDialog.getByRole("button", {name:/back to arcs/i}).click();
        });
      }
      const atlas = arcDialog.getByRole("button", {name:/frontier atlas/i}).or(arcDialog.getByRole("link", {name:/frontier atlas/i})).first();
      if (await atlas.count()) {
        const before = page;
        if (await atlas.getAttribute("target") === "_blank") {
          const [tab] = await Promise.all([before.waitForEvent("popup"), atlas.click()]);
          page = tab;
          try { await shot("Update Arcs → Frontier Atlas", "Update Arcs → Frontier Atlas", {expected:".frontier-atlas[open]"}); }
          finally { page = before; await tab.close(); }
        } else {
          await atlas.click(); await shot("Update Arcs → Frontier Atlas", "Update Arcs → Frontier Atlas");
        }
      }
    });
  }
}

async function draftFrostcrown() {
  for (const size of [desktop, landscape]) {
    await use(size);
    await attempt("Frostcrown Divide · playable preview", async () => {
      await open("?arc-preview=frostcrown-divide&seed=0", "#showdown:not([hidden])");
      if (await first("#sd-ready").count()) {
        await shot("Frostcrown Divide · hotseat handoff", "Draft #274 → playtest link");
        await click("#sd-ready");
      }
      const id = await first("#sd-field").getAttribute("data-battlefield");
      if (!id?.includes("frostcrown")) throw new Error(`The draft did not reach Frostcrown (painted battlefield: ${id}).`);
      await boardShot("Frostcrown Divide · playable battlefield", "Draft #274 → Frostcrown Divide preview");
    });
  }
}

async function draftOpening() {
  for (const size of [desktop, portrait]) {
    await use(size);
    await attempt("First Play opens Ride or Fight", async () => {
      await title(); await shot("First Play draft · title", "Open draft #277");
      await click("#menu-challenge"); await boardShot("First Play · Ride or Fight", "Title → Play");
      await chooseOutrider();
      await boardShot("First Play · ride or fight targets", "Title → Play → Outrider");
      await click('[data-base="wizard"][data-enemy]');
      await wait("#sd-boot-hill"); await boardShot("First Play · ride result", "Title → Play → Outrider → Wizards’ Base");
      await click("#sd-boot-hill"); await boardShot("First Play · continue to Boot Hill", "Ride result → Continue to Boot Hill");
    });
  }
}

async function draftWanted() {
  for (const size of [desktop, portrait]) {
    await use(size);
    await attempt("Wanted progression draft", async () => {
      await open("?room=wanted","#room-for-camp-bounties-title[open]");
      await shot("Wanted · Trail to Legendary", "Draft #278 → Wanted");
      await wantedPapers("Draft #278 → Wanted");
    });
  }
}

const tasks = {
  game:async()=>{await titleAndModes();await campScreens();await duelControls();},
  battle:battleRecovery, trail:trailScreens, saloon:saloonScreens, galleries:galleryScreens,
  support:supportScreens, mobile:mobileScreens, attacks:attackInspection, "saloon-table":tableReplies,
  "pr-276-arcs":draftArcs, "pr-274-frostcrown":draftFrostcrown, "pr-277-first-play":draftOpening,
  "pr-278-wanted":draftWanted, "pr-279-outrider":duelControls
};
try {
  await use();
  await tasks[surface]();
} finally {
  await save();
  console.log(`COVERAGE ${surface} ${capture.screenshots.length} screenshots, ${capture.gaps.length} gaps, ${capture.browserErrors.length} page errors`);
  await browser.close();
  server.close();
}
