// Play by ear: one illustrated Boot Hill duel on the ordinary Camp route, by keyboard, read through Chrome's
// accessibility tree (.kiro/specs/showdown-play-by-ear, PBE-1 to PBE-6). Fresh headless Chrome profile, file:// build:
//   npm run build -- --diorama --contest
//   node scripts/browser-showdown-play-by-ear-check.mjs dist/cowboys-vs-wizards-showdown-3d.html [outDir]
// Title Camp, then the Camp's Play Boot Hill (?seed=0), then the whole duel with Tab, Shift+Tab, Enter and Escape only
// (CDP Input.dispatchKeyEvent). Every mutation of #sd-status and #sd-feedback is recorded. A pick, a cancel and Escape
// must add nothing; each new event batch and each change of turn owner must be written once. Slot names say whose
// slot it is; the Wizard hand is a count; no Wizard card id reaches the page. This is an automated check, not a
// screen-reader or human test.
import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {mkdir, mkdtemp, rm, writeFile} from "node:fs/promises";
import path from "node:path";
import {pathToFileURL} from "node:url";

const CHROME = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const WIDTH = 1440, HEIGHT = 900;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
if (!process.argv[2]) throw new Error("Pass the built illustrated HTML file (npm run build -- --diorama --contest)");
const page = pathToFileURL(path.resolve(process.argv[2])).href;
const out = path.resolve(process.argv[3] ?? ".artifacts/showdown-play-by-ear");
await mkdir(out, {recursive: true});
async function launchChrome() {
  const profile = await mkdtemp("/tmp/showdown-play-by-ear-");
  const child = spawn(CHROME, ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`,
    "--no-first-run", "--no-default-browser-check", "--mute-audio", "--hide-scrollbars", "--allow-file-access-from-files",
    "--disable-background-timer-throttling", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding",
    `--window-size=${WIDTH},${HEIGHT}`, "about:blank"], {stdio: ["ignore", "ignore", "pipe"]});
  let stderr = "";
  const url = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`no DevTools URL from Chrome in 30 s:\n${stderr}`)), 30000);
    child.stderr.on("data", (chunk) => {
      stderr += chunk;
      const found = stderr.match(/DevTools listening on (ws:\/\/\S+)/);
      if (found) { clearTimeout(timer); resolve(found[1]); }
    });
    child.once("exit", (code) => { clearTimeout(timer); reject(new Error(`Chrome exited with ${code}:\n${stderr}`)); });
  });
  return {url, async close() {
    if (child.exitCode === null) {
      const exited = new Promise((resolve) => child.once("exit", resolve));
      child.kill("SIGTERM");
      await Promise.race([exited, sleep(5000)]);
      if (child.exitCode === null) child.kill("SIGKILL");
    }
    await rm(profile, {recursive: true, force: true, maxRetries: 5});
  }};
}

function connect(url) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url);
    const waiting = new Map(), listeners = new Set();
    let next = 0;
    ws.addEventListener("message", ({data}) => {
      const message = JSON.parse(data);
      if (message.id === undefined) { for (const listener of listeners) listener(message); return; }
      const entry = waiting.get(message.id);
      waiting.delete(message.id);
      if (message.error) entry?.reject(new Error(`${entry.method}: ${message.error.message}`));
      else entry?.resolve(message.result);
    });
    ws.addEventListener("error", () => reject(new Error(`WebSocket error on ${url}`)));
    ws.addEventListener("open", () => resolve({
      send(method, params = {}, sessionId) {
        const id = ++next;
        ws.send(JSON.stringify({id, method, params, ...(sessionId ? {sessionId} : {})}));
        return new Promise((ok, fail) => waiting.set(id, {resolve: ok, reject: fail, method}));
      },
      on: (listener) => listeners.add(listener),
      close: () => ws.close(),
    }));
  });
}

const chrome = await launchChrome();
const cdp = await connect(chrome.url);
const report = {page, chrome: CHROME, viewport: [WIDTH, HEIGHT], route: "title Camp > Play Boot Hill (?seed=0)", checks: [], errors: [], keys: 0, steps: []};
const check = (name, detail) => { report.checks.push({name, passed: true, ...(detail === undefined ? {} : {detail})}); console.log(`ok - ${name}`); };
let failed = null;
try {
  const {targetId} = await cdp.send("Target.createTarget", {url: "about:blank"});
  const {sessionId} = await cdp.send("Target.attachToTarget", {targetId, flatten: true});
  const send = (method, params) => cdp.send(method, params, sessionId);
  cdp.on(({method, params, sessionId: id}) => {
    if (id !== sessionId) return;
    if (method === "Runtime.exceptionThrown") report.errors.push(params.exceptionDetails.exception?.description ?? params.exceptionDetails.text);
    if (method === "Runtime.consoleAPICalled" && params.type === "error") report.errors.push(params.args.map((a) => a.value ?? a.description).join(" "));
  });
  for (const domain of ["Page", "Runtime", "DOM", "Accessibility"]) await send(`${domain}.enable`);
  await send("Emulation.setDeviceMetricsOverride", {width: WIDTH, height: HEIGHT, deviceScaleFactor: 1, mobile: false});
  await send("Emulation.setFocusEmulationEnabled", {enabled: true});
  const evaluate = async (expression) => {
    const r = await send("Runtime.evaluate", {expression, returnByValue: true, awaitPromise: true});
    if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result.value;
  };
  const wait = async (expression, ms = 20000) => {
    const stop = Date.now() + ms;
    while (Date.now() < stop) { if (await evaluate(expression)) return; await sleep(80); }
    throw Error(`Timed out: ${expression}`);
  };
  const KEYS = {Tab: 9, Enter: 13, Escape: 27};
  const key = async (name, modifiers = 0) => {
    const code = KEYS[name];
    await send("Input.dispatchKeyEvent", {type: "keyDown", key: name, code: name, modifiers, windowsVirtualKeyCode: code, nativeVirtualKeyCode: code, ...(name === "Enter" ? {text: "\r"} : {})});
    await send("Input.dispatchKeyEvent", {type: "keyUp", key: name, code: name, modifiers, windowsVirtualKeyCode: code, nativeVirtualKeyCode: code});
    report.keys += 1;
    await sleep(50);
  };
  const tabTo = async (selector, max = 80) => {
    for (const shift of [0, 8]) {
      for (let i = 0; i <= max; i += 1) {
        if (await evaluate(`document.activeElement?.matches(${JSON.stringify(selector)})??false`)) return i;
        await key("Tab", shift);
      }
    }
    throw Error(`Tab and Shift+Tab never reached ${selector}`);
  };
  const focus = () => evaluate(`(()=>{const a=document.activeElement,sd=document.getElementById('showdown'),d=a?.dataset??{};
    const usable=!!a&&a!==document.body&&sd.contains(a)&&['BUTTON','SUMMARY'].includes(a.tagName)&&!a.disabled&&!a.hidden&&!a.closest('[inert]')&&a.getClientRects().length>0;
    const id=a===document.body?'body':d.card?'card '+d.card:d.enemy?'enemy '+d.enemy:d.own!==undefined?'own '+d.own:a.id?'#'+a.id:a.tagName;
    return{usable,id,card:d.card??null,own:d.own??null,enemy:d.enemy??null,slot:d.slot??null};})()`);
  // Chrome's accessibility tree: the focused control, one element, and every exposed string.
  const tree = async () => (await send("Accessibility.getFullAXTree")).nodes;
  const axFocused = async () => {
    const node = (await tree()).findLast((n) => !n.ignored && n.role?.value !== "RootWebArea" && n.properties?.some((p) => p.name === "focused" && p.value.value === true));
    return node ? {role: node.role?.value ?? "", name: node.name?.value ?? "", description: node.description?.value ?? ""} : null;
  };
  const axOf = async (selector) => {
    const {root} = await send("DOM.getDocument", {depth: 0});
    const {nodeId} = await send("DOM.querySelector", {nodeId: root.nodeId, selector});
    if (!nodeId) return null;
    const {nodes: [node]} = await send("Accessibility.getPartialAXTree", {nodeId, fetchRelatives: false});
    const prop = (name) => node?.properties?.find((p) => p.name === name)?.value?.value ?? null;
    return node ? {ignored: Boolean(node.ignored), role: node.role?.value ?? "", name: node.name?.value ?? "", description: node.description?.value ?? "", live: prop("live")} : null;
  };
  // PBE-5: the Wizard seat's hidden cards are never named by id, in the page or in the tree; its hand is a count.
  const CARD_ID = /\bwizard-[a-z-]+-\d+\b/;
  const privacy = async (label) => {
    const html = await evaluate(`document.getElementById('showdown').outerHTML`);
    assert.doesNotMatch(html, CARD_ID, `${label}: a Wizard card id is in the duel's page`);
    const exposed = (await tree()).filter((n) => !n.ignored).flatMap((n) => [n.name?.value, n.description?.value]).filter(Boolean);
    const leak = exposed.find((text) => CARD_ID.test(text));
    assert.equal(leak, undefined, `${label}: Chrome exposes a Wizard card id`);
    const backs = await evaluate(`document.querySelector('#sd-board .sd-backs')?.getAttribute('aria-label')??''`);
    assert.match(backs, /^Wizard hand: \d+ cards?, face down$/, `${label}: the Wizard hand is a count`);
  };
  // PBE-2 and PBE-4: every write to the two live regions, in order.
  const listen = () => evaluate(`(()=>{window.__live=[];window.__regions=[document.getElementById('sd-status'),document.getElementById('sd-feedback')];
    const o=new MutationObserver((rs)=>{for(const r of rs){const t=r.target.nodeType===3?r.target.parentNode:r.target;const reg=t.closest('#sd-status,#sd-feedback');
      window.__live.push({region:reg.id,text:reg.textContent.trim()});}});
    for(const n of window.__regions)o.observe(n,{childList:true,subtree:true,characterData:true});return true;})()`);
  const live = () => evaluate(`window.__live.length`);
  const since = (at) => evaluate(`window.__live.slice(${at})`);
  const ended = () => evaluate(`Boolean(document.querySelector('#sd-status .sd-result'))`);
  const step = async (label) => {
    const entry = {label, focus: await focus(), ax: await axFocused()};
    report.steps.push(entry);
    return entry;
  };

  // 1. Title Camp, then the Camp's Play Boot Hill, by keyboard on a fresh profile.
  await send("Page.navigate", {url: `${page}?seed=0`});
  await wait(`document.readyState==='complete'&&document.getElementById('menu-play')?.checkVisibility()`);
  assert.equal(await evaluate(`localStorage.length`), 0, "fresh Chrome profile has no saved data");
  await tabTo("#menu-play");
  assert.equal((await axFocused())?.name, "Camp", "Chrome names the title's Camp button");
  await key("Enter");
  await wait(`!document.getElementById('showdown-camp').hidden&&!!document.getElementById('camp-start-trail')?.checkVisibility()`);
  await tabTo("#camp-start-trail");
  assert.equal((await axFocused())?.name, "Play Boot Hill", "Chrome names the Camp's Play Boot Hill");
  await key("Enter");
  await wait(`!document.getElementById('showdown').hidden&&document.querySelector('#sd-field[data-battlefield="boot-hill"] canvas.sd-world')?.width>0&&document.getElementById('showdown').classList.contains('sd-diorama')`);
  await sleep(150);
  await listen();
  const opened = await step("Play Boot Hill");
  assert.ok(opened.focus.card, `the duel opens with focus on a playable hand card, not ${opened.focus.id}`);
  assert.equal(opened.ax?.role, "button");
  assert.match(opened.ax.name, /^Play /, "a playable hand card is named by its play");
  assert.match(opened.ax.description, /attack|Cost|orb/, "the hand card describes its rules");
  const feedback = await axOf("#sd-feedback"), status = await axOf("#sd-status");
  assert.ok(feedback && !feedback.ignored && feedback.live === "polite", `#sd-feedback is a polite live region: ${JSON.stringify(feedback)}`);
  assert.ok(status && !status.ignored && status.role === "status", `#sd-status is a status region: ${JSON.stringify(status)}`);
  assert.match(status.name || await evaluate(`document.getElementById('sd-status').textContent`), /Boot Hill · turn 1 · your turn/);
  await privacy("opening");
  check("Title Camp and the Camp's Play Boot Hill open the illustrated duel by keyboard, focus on a hand card with its rules, both live regions exposed",
    {focus: opened.focus.id, ax: opened.ax, feedback, status});

  // 2. Hand details: the Hand rules disclosure lists every hand card's rules; Escape closes it onto its summary.
  const marks = await live();
  await tabTo(".table-hand-rules > summary");
  assert.equal((await axFocused())?.name, "Hand rules");
  await key("Enter");
  await wait(`document.querySelector('.table-hand-rules').open`);
  const hand = await evaluate(`[...document.querySelectorAll('#sd-hand [data-card]')].map((b)=>b.getAttribute('aria-label').replace(/^Play /,''))`);
  const rules = await evaluate(`[...document.querySelectorAll('.table-hand-rule-list p')].map((p)=>p.textContent.replace(/\\s+/g,' ').trim())`);
  assert.equal(rules.length, hand.length, "one rule entry per hand card");
  hand.forEach((name, i) => assert.ok(rules[i].startsWith(name), `rule ${i} is ${name}'s: ${rules[i]}`));
  await key("Escape");
  await wait(`!document.querySelector('.table-hand-rules').open&&document.activeElement.matches('.table-hand-rules > summary')`, 3000);
  assert.equal(await live(), marks, "opening and closing Hand rules writes nothing to the live regions");
  check("Hand rules lists every hand card's rules by keyboard; Escape closes it and returns focus to its summary", {hand});

  // 3. The duel to its result. The first ready troop also checks Escape and Cancel, each restoring focus and staying silent.
  let turns = 0, plays = 0, attacks = 0, cancelled = 0, escaped = 0;
  const ready = () => evaluate(`[...document.querySelectorAll('#sd-board [data-side=cowboy] [data-own]')].find((b)=>/Can attack/.test(b.textContent))?.dataset.own??null`);
  const pickTroop = async (slot) => {
    await tabTo(`#sd-board [data-own="${slot}"]`);
    const troop = await axFocused();
    assert.match(troop?.name ?? "", new RegExp(`^Your slot ${Number(slot) + 1}: `), `own troop names its slot: ${troop?.name}`);
    const at = await live();
    await key("Enter");
    const aimed = await step(`turn ${turns + 1}: pick ${slot}`);
    assert.ok(aimed.focus.enemy !== null, `a pick focuses its first legal target, not ${aimed.focus.id}`);
    assert.match(aimed.ax?.name ?? "", /^(Wizards' slot \d: |Wizard Base)/, `the target names whose it is: ${aimed.ax?.name}`);
    assert.ok(aimed.ax?.description, `the target ${aimed.ax?.name} describes its outcome`);
    assert.deepEqual(await since(at), [], "a pick writes nothing to the live regions");
    return aimed;
  };
  while (!(await ended()) && turns < 40) {
    for (let played = 0; played < 4; played += 1) {
      const next = await evaluate(`document.querySelector('#sd-hand [data-card]:not(:disabled)')?.dataset.card??null`);
      if (!next) break;
      await tabTo(`#sd-hand [data-card="${next}"]`);
      const at = await live();
      await key("Enter");
      for (let i = 0; i < 3 && !(await evaluate(`document.getElementById('sd-cancel').hidden`)); i += 1) {
        const where = await focus();
        if (where.own !== null || where.enemy !== null) await key("Enter");
        if (!(await evaluate(`document.getElementById('sd-cancel').hidden`))) {
          if (where.own !== null) await tabTo("#sd-board [data-side=cowboy] .sd-can[data-own]");
          else { await tabTo("#sd-cancel"); await key("Enter"); }
        }
      }
      const after = await step(`turn ${turns + 1}: play ${next}`);
      assert.ok(after.focus.usable, `playing ${next} left focus on ${after.focus.id}`);
      const said = await since(at);
      if (said.length) {
        plays += 1;
        assert.deepEqual(said.filter((l) => l.region === "sd-feedback").length, 1, `a play is written to the feedback once: ${JSON.stringify(said)}`);
        assert.ok(said.every((l) => l.region === "sd-feedback"), "a play leaves the turn status alone");
      }
    }
    for (let i = 0; i < 3; i += 1) {
      const slot = await ready();
      if (slot === null) break;
      await pickTroop(slot);
      if (!escaped || !cancelled) {
        const at = await live();
        if (!escaped) {
          await key("Escape");
          escaped += 1;
        } else {
          await tabTo("#sd-cancel");
          assert.equal((await axFocused())?.name, "Cancel");
          await key("Enter");
          cancelled += 1;
        }
        const back = await step(`turn ${turns + 1}: ${cancelled ? "Cancel" : "Escape"} on ${slot}`);
        assert.equal(back.focus.own, slot, `cancelling returns focus to the troop that opened the pick, not ${back.focus.id}`);
        assert.deepEqual(await since(at), [], "Escape or Cancel writes nothing to the live regions");
        assert.ok(await evaluate(`document.getElementById('sd-cancel').hidden&&!document.querySelector('#sd-board [data-enemy]')`), "the pick is cancelled");
        await pickTroop(slot);
      }
      if (await evaluate(`!!document.querySelector('#sd-board [data-enemy=base]')`)) await tabTo("#sd-board [data-enemy=base]");
      const at = await live();
      await key("Enter");
      const hit = await step(`turn ${turns + 1}: attack from ${slot}`);
      const said = await since(at);
      assert.ok(said.some((l) => l.region === "sd-feedback" && /attacked|struck|was defeated|sprang/.test(l.text)), `the attack is reported: ${JSON.stringify(said)}`);
      assert.ok(hit.focus.usable || (await ended()), `the attack from ${slot} left focus on ${hit.focus.id}`);
      attacks += 1;
      if (await ended()) break;
    }
    await privacy(`turn ${turns + 1}`);
    if (await ended()) break;
    await tabTo("#sd-end");
    const at = await live();
    await key("Enter");
    await wait(`/your turn$/.test(document.getElementById('sd-status').textContent)||!!document.querySelector('#sd-status .sd-result')`);
    await sleep(60);
    const next = await step(`turn ${turns + 1}: End turn`);
    const said = await since(at);
    const fed = said.filter((l) => l.region === "sd-feedback"), told = said.filter((l) => l.region === "sd-status");
    assert.equal(fed.length, 1, `End turn writes the feedback once: ${JSON.stringify(said)}`);
    assert.match(fed[0].text, /Turn \d+: the Wizards\./, "the feedback reports the Wizards' turn");
    assert.equal(told.length, 1, `End turn writes the turn status once: ${JSON.stringify(said)}`);
    assert.match(told[0].text, /turn \d+ · your turn$|You (win|lose)/, "the status names whose turn it is");
    assert.ok(next.focus.usable || (await ended()), `End turn left focus on ${next.focus.id}`);
    turns += 1;
  }
  await sleep(200);
  const finish = await step("result");
  const verdict = await evaluate(`document.getElementById('sd-status').textContent.trim()`);
  assert.equal(verdict, "You win: the Wizard Base fell.");
  assert.ok((await evaluate(`window.__live`)).some((l) => l.region === "sd-status" && l.text === verdict), "the winner is written to the status region");
  assert.ok(await evaluate(`window.__regions[0]===document.getElementById('sd-status')&&window.__regions[1]===document.getElementById('sd-feedback')&&window.__regions.every((n)=>n.isConnected)`),
    "the live regions are the same nodes from the first turn to the result");
  assert.ok(finish.focus.usable && (await evaluate(`document.getElementById('sd-result').contains(document.activeElement)`)), `after the result focus is on a result control, not ${finish.focus.id}`);
  assert.ok(escaped && cancelled, "Escape and Cancel were both tried");
  await privacy("result");
  check("Boot Hill is won by keyboard: picks, Escape and Cancel stay silent and restore focus; each play, attack and Wizard turn is written once; the winner is in the status",
    {turns, plays, attacks, escaped, cancelled, verdict, focus: finish.focus.id, ax: finish.ax, liveWrites: await live(), keys: report.keys});

  // 4. The win is saved in the career: Back to camp shows the next Trail stop.
  await tabTo("#sd-camp");
  await key("Enter");
  await wait(`!document.getElementById('showdown-camp').hidden`);
  const stop = await evaluate(`document.getElementById('camp-current-stop')?.textContent.trim()`);
  assert.notEqual(stop, "Boot Hill", "the Camp moved past Boot Hill");
  assert.ok(await evaluate(`Object.keys(localStorage).includes('cvw-showdown-save-v2')`), "the career save is written");
  check("The keyboard win is saved: the Camp's next stop is no longer Boot Hill", {stop});

  // 5. Mouse: a pointer still plays a card and an attack, and a click never moves focus.
  await evaluate(`localStorage.clear()`);
  await send("Page.navigate", {url: `${page}?seed=0`});
  await wait(`document.readyState==='complete'&&document.getElementById('menu-play')?.checkVisibility()`);
  const click = async (selector) => {
    const p = await evaluate(`(()=>{const n=document.querySelector(${JSON.stringify(selector)});if(!n)throw Error('Missing: '+${JSON.stringify(selector)});
      n.scrollIntoView({block:'center'});const b=n.getBoundingClientRect(),x=b.x+b.width/2,y=b.y+b.height/2;
      if(!n.contains(document.elementFromPoint(x,y)))throw Error('Covered: '+${JSON.stringify(selector)});return{x,y};})()`);
    for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", {type, button: "left", clickCount: 1, ...p});
    await sleep(120);
  };
  await click("#menu-play");
  await wait(`!!document.getElementById('camp-start-trail')?.checkVisibility()`);
  await click("#camp-start-trail");
  await wait(`document.querySelector('#sd-field[data-battlefield="boot-hill"] canvas.sd-world')?.width>0`);
  await sleep(150);
  const card = await evaluate(`document.querySelector('#sd-hand [data-card]:not(:disabled)').dataset.card`);
  await click(`#sd-hand [data-card="${card}"]`);
  assert.match(await evaluate(`document.getElementById('sd-feedback').textContent`), /arrived/, "a clicked hand card is played");
  await click("#sd-end");
  await wait(`/turn 3 · your turn$/.test(document.getElementById('sd-status').textContent)`);
  const slot = await ready();
  await click(`#sd-board [data-own="${slot}"]`);
  await click(`#sd-board [data-enemy]`);
  assert.match(await evaluate(`document.getElementById('sd-feedback').textContent`), /attacked|struck/, "a clicked attack is played");
  check("A pointer still plays a hand card and an attack on the same route", {card, slot});

  assert.deepEqual(report.errors, [], "no page errors");
  check("No page exceptions or console errors");
} catch (error) {
  failed = error;
  report.failure = error.stack;
} finally {
  cdp.close();
  await chrome.close();
  await writeFile(path.join(out, "browser-showdown-play-by-ear.json"), `${JSON.stringify(report, null, 2)}\n`);
}
if (failed) { console.error(failed); process.exit(1); }
console.log(`${report.checks.length} checks passed; report in ${path.relative(process.cwd(), path.join(out, "browser-showdown-play-by-ear.json"))}`);
