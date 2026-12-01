import assert from "node:assert/strict";
import {createServer} from "node:http";
import {mkdir, readFile, writeFile} from "node:fs/promises";
import {pathToFileURL} from "node:url";

const html = await readFile("dist/cowboys-vs-wizards-showdown-3d.html");
const out = "review";
await mkdir(out, {recursive:true});
const server = createServer((req,res) => {
  if (new URL(req.url,"http://localhost").pathname === "/") {
    res.writeHead(200, {"Content-Type":"text/html; charset=utf-8"}).end(html);
  } else res.writeHead(404).end();
});
await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
const {port} = server.address();
const site = `http://127.0.0.1:${port}/`;
const {chromium} = await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
const browser = await chromium.launch({executablePath:process.env.CHROME, headless:true,
  args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
const results = {};
const errors = [];
const room = "dialog.outpost-saloon[open]";
const station = id => `${room} [data-saloon-page="${id}"]:not([hidden])`;
const words = text => text.trim().replace(/\s+/g," ");
try {
  for (const [name,width,height] of [["desktop",1440,900],["portrait",375,667],["landscape",740,375],["narrow",320,568]]) {
    const page = await browser.newPage({viewport:{width,height}, deviceScaleFactor:1, isMobile:width<1000,hasTouch:width<1000,
      reducedMotion:"reduce"});
    page.setDefaultTimeout(6500);
    await page.route("**/*", route=>route.request().url().startsWith(site) ? route.continue() : route.abort());
    page.on("pageerror", error=>errors.push(`${name}: ${error.message}`));
    const record = results[name] = {width,height,checks:[],gaps:[]};
    const shown = selector=>page.locator(selector).filter({visible:true}).first();
    const click = selector=>shown(selector).click();
    const open = id=>shown(station(id)).waitFor();
    const check = async (label, task) => {
      try {
        await task();
        record.checks.push(label);
        console.log(`PASS ${name} ${label}`);
      } catch(error) {
        const reason = String(error.message).slice(0,500);
        record.gaps.push({label,reason});
        console.log(`FAIL ${name} ${label}: ${reason}`);
      }
    };
    async function goHome() {
      await page.goto(site + "?menu=1&seed=0", {waitUntil:"domcontentloaded"});
      await click("#menu-saloon");
      await open("home");
      await page.evaluate(()=>document.fonts.ready);
    }
    async function onScreen(selector) {
      const bounds = await shown(selector).boundingBox();
      assert.ok(bounds && bounds.x>=-1 && bounds.y>=-1
        && bounds.x+bounds.width<=width+1 && bounds.y+bounds.height<=height+1,
        `${selector} fits on the first screen (${JSON.stringify(bounds)})`);
      const hit = await shown(selector).evaluate(node=>{
        const box=node.getBoundingClientRect();
        return node.contains(document.elementFromPoint(box.x + box.width/2, box.y + box.height/2));
      });
      assert.ok(hit,`${selector} receives a pointer on the first screen`);
    }
    async function shot(id,n) {
      if(name!=="narrow")await page.screenshot({path:`${out}/${name}-${n}-${id}.png`,timeout:14000});
    }
    async function heading(expected) {
      const title = shown(`${room} > header h2`);
      assert.equal(words(await title.innerText()).toLowerCase(), expected.toLowerCase());
      const fit = await title.evaluate(node=>({
        pixel: getComputedStyle(node).fontFamily.includes("MEK Sans"),
        fits: node.scrollWidth<=node.clientWidth+1 && node.scrollHeight<=node.clientHeight+1
      }));
      assert.ok(fit.pixel && fit.fits, "The pixel heading fits its plaque");
    }
    async function pixelType(selector) {
      assert.ok(await shown(selector).evaluate(node=>getComputedStyle(node).fontFamily.includes("MEK Sans")),
        `${selector} uses the Showdown face`);
    }
    await check("Saloon entrance and character book", async()=>{
      await goHome();
      await heading("Night Shift Saloon");
      await shot("entrance",1);
      await pixelType(`${station("home")} .book-details > summary`);
      const card = shown(`${station("home")} .book-hero .sd-card.table-card-painted`);
      assert.equal(await card.evaluate(node=>getComputedStyle(node).transform), "none");
      for(const selector of [
        `${station("home")} .book-portrait[aria-pressed="true"]`, `${station("home")} .book-watch`,
        `${room} [data-saloon-show="table"]`, `${room} [data-saloon-show="forge"]`,
        `${room} [data-saloon-show="journal"]`, `${room} [data-saloon-wanted]`, `${room} .outpost-poker-link`
      ])await onScreen(selector);
      await click(`${station("home")} .book-details > summary`);
      await shown(`${station("home")} .book-details[open] .book-notes`).waitFor();
      await click(`${station("home")} .book-details[open] > summary`);
      const wizard = shown(`${station("home")} .book-tabs button[data-side="wizard"]`);
      await wizard.click();
      assert.equal(await wizard.getAttribute("aria-pressed"),"true");
    });
    await check("Billy’s duel and cover result", async()=>{
      await goHome();
      await click(`${room} [data-saloon-show="table"]`);
      await open("table");
      await heading("Billy’s duel");
      await shot("billy-duel",2);
      await pixelType(`${station("table")} .saloon-billy-table h3`);
      for (const line of ["baseline","candidate"])await onScreen(`${station("table")} [data-shot="${line}"]`);
      await click(`${station("table")} [data-shot="candidate"]`);
      await onScreen(`${station("table")} [data-reply="cover"]`);
      await click(`${station("table")} [data-reply="cover"]`);
      assert.match(await shown(`${station("table")} .saloon-reply-result`).innerText(),/Cowboys won on turn 21/i);
      await click(`${room} [data-saloon-back]`);
      await open("home");
    });
    await check("Card Forge and Hellfire result", async()=>{
      await goHome();
      await click(`${room} [data-saloon-show="forge"]`);
      await open("forge");
      await heading("Card Forge");
      await shot("card-forge",3);
      await pixelType(`${station("forge")} .forge-extras summary`);
      for (const variant of ["all","enemy"])await onScreen(`${station("forge")} .forge-hellfire button[value="${variant}"]`);
      await click(`${station("forge")} .forge-hellfire button[value="enemy"]`);
      const verdict=`${station("forge")} .forge-hellfire [data-verdict]`;
      assert.match(await shown(verdict).innerText(),/matches this cast/i);
      await onScreen(verdict);
      await click(`${room} [data-saloon-back]`);
      await open("home");
    });
    await check("Journal stations and keyboard return", async()=>{
      await goHome();
      await click(`${room} [data-saloon-show="journal"]`);
      await open("journal");
      await heading("Journal");
      await shot("journal",4);
      for(const id of ["shift","ruling","rules","arena"])await onScreen(`${station("journal")} [data-saloon-show="${id}"]`);
      const rules=shown(`${station("journal")} [data-saloon-show="rules"]`);
      await rules.focus();
      await page.keyboard.press("Enter");
      await open("rules");
      await click(`${room} [data-saloon-back]`);
      await open("journal");
      assert.equal(await rules.evaluate(node=>node===document.activeElement),true);
    });
    await page.close();
  }
} finally {
  await browser.close();
  server.close();
  await writeFile(`${out}/checks.json`,JSON.stringify({results,errors},null,2));
  console.log("SALOON_REPORT "+JSON.stringify({results,errors}));
}
assert.deepEqual(errors,[]);
assert.equal(Object.values(results).flatMap(record=>record.gaps).length,0);
