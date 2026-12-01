// The public illustrated title by keyboard, in real headless Chrome (fresh profile, file:// build):
//   node scripts/build-graybox.mjs --diorama --contest
//   node scripts/browser-showdown-first-match-check.mjs dist/cowboys-vs-wizards-showdown-3d.html [outDir]
// Tab and Enter only (CDP Input.dispatchKeyEvent): Play on the title, the Outrider and a target,
// Continue to Boot Hill, then the whole first Boot Hill match (?seed=0, the deal the graybox keyboard check wins).
// Enter on Ride or Fight? hides the title control, so focus must land on the decision the instruction names (the
// Outrider), not on the page; a pointer on the same control leaves focus alone. Chrome's accessibility tree is read at
// each step: the focused control's name and description, the polite play feedback and the turn status. After every
// play, attack and End turn focus must be on a usable duel control. Rules, wording, timers and art are untouched.
// Every node added to the two live regions (#sd-feedback polite, #sd-status role=status) is recorded with Continue to
// Boot Hill's state and the focus at that moment: the offer must be added once per challenge deal, when Continue appears
// after the attack has played, after the kept attack line, without moving focus; never before, never on Boot Hill. A
// pointer run then takes the Fight, Restart this duel, the Ride, leaves mid-attack and plays the challenge again.
// Phones last: 375 x 667 portrait and 667 x 375 landscape (mobile metrics, device pixel ratio 2, touch emulation), every
// input a touchscreen tap, seen by the page as pointerType "touch": title Play,
// Campaign, Boot Hill (?seed=0), summon the Sheriff, End turn, Deadeye on its target, Billy paying the Sheriff as tribute
// and attacking, then Back to camp and Main menu. In landscape, tap both sides of the two-Skeleton overlap on fresh
// seed-zero deals and check each slot's orbs. End turn and Back to camp must be on the first screen. Screenshots go
// to outDir. This is Chrome's emulation, not Safari, not an iPhone and not a human.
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
const out = path.resolve(process.argv[3] ?? ".artifacts/showdown-first-match");
await mkdir(out, {recursive: true});

async function launchChrome() {
  const profile = await mkdtemp("/tmp/showdown-first-match-");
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
const report = {page, chrome: CHROME, browser: (await cdp.send("Browser.getVersion")).product, viewport: [WIDTH, HEIGHT], checks: [], errors: [], keys: 0, steps: []};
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
  await send("Page.enable");
  await send("Runtime.enable");
  await send("DOM.enable");
  await send("Accessibility.enable");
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
  const KEYS = {Tab: 9, Enter: 13};
  const key = async (name, modifiers = 0) => {
    const code = KEYS[name];
    await send("Input.dispatchKeyEvent", {type: "keyDown", key: name, code: name, modifiers, windowsVirtualKeyCode: code, nativeVirtualKeyCode: code, ...(name === "Enter" ? {text: "\r"} : {})});
    await send("Input.dispatchKeyEvent", {type: "keyUp", key: name, code: name, modifiers, windowsVirtualKeyCode: code, nativeVirtualKeyCode: code});
    report.keys += 1;
  };
  // The focused element, as the page and as Chrome's accessibility tree see it.
  const focus = () => evaluate(`(()=>{const a=document.activeElement,sd=document.getElementById('showdown');const d=a?.dataset??{};
    const usable=!!a&&a!==document.body&&sd.contains(a)&&a.tagName==='BUTTON'&&!a.disabled&&!a.hidden&&!a.closest('[inert]')&&a.getClientRects().length>0;
    const id=a===document.body?'body':a.id?'#'+a.id:d.card?'card '+d.card:d.enemy?'enemy '+d.enemy:d.own!==undefined?'own '+d.own:d.slot?'slot '+d.slot:a.tagName;
    return{usable,id,card:d.card??null,own:d.own??null,enemy:d.enemy??null,slot:d.slot??null};})()`);
  const axFocused = async () => {
    const {nodes} = await send("Accessibility.getFullAXTree");
    // The document itself also reports focused; the control is the focused node below it.
    const node = nodes.findLast((n) => !n.ignored && n.role?.value !== "RootWebArea" && n.properties?.some((p) => p.name === "focused" && p.value.value === true));
    return node ? {role: node.role?.value ?? "", name: node.name?.value ?? "", description: node.description?.value ?? ""} : null;
  };
  const axOf = async (selector) => {
    const {root} = await send("DOM.getDocument", {depth: 0});
    const {nodeId} = await send("DOM.querySelector", {nodeId: root.nodeId, selector});
    if (!nodeId) return null;
    const {nodes} = await send("Accessibility.getPartialAXTree", {nodeId, fetchRelatives: false});
    const node = nodes[0];
    const prop = (name) => node?.properties?.find((p) => p.name === name)?.value?.value;
    return node ? {ignored: Boolean(node.ignored), role: node.role?.value ?? "", name: node.name?.value ?? "", live: prop("live") ?? null} : null;
  };
  const checkRestart = async (name) => {
    const button = await axOf("#sd-restart");
    assert.deepEqual([button?.role, button?.name], ["button", name], "Chrome names the current restart or replay action");
    const layout = await evaluate(`(() => {
      const control = document.getElementById('sd-restart'), box = control.getBoundingClientRect();
      const label = document.createRange();
      label.selectNodeContents(control);
      const text = label.getBoundingClientRect();
      const fits = text.width > 0 && text.height > 0 && text.left >= box.left && text.right <= box.right
        && text.top >= box.top && text.bottom <= box.bottom;
      return {width: box.width, height: box.height, caption: fits ? label.toString().trim() : ''};
    })()`);
    assert.ok(layout.width >= 44 && layout.height >= 44, `${name} has a touch target of at least 44 × 44: ${JSON.stringify(layout)}`);
    assert.equal(layout.caption, name === "Restart this duel" ? "" : name, "ordinary restart hides the caption and each alternative attack shows its full name");
  };
  const step = async (label) => {
    const entry = {label, focus: await focus(), ax: await axFocused(),
      status: await evaluate(`document.getElementById('sd-status')?.textContent.trim()??''`),
      feedback: await evaluate(`document.getElementById('sd-feedback')?.textContent.trim()??''`),
      continueShown: await evaluate(`!!document.getElementById('sd-boot-hill')&&!document.getElementById('sd-boot-hill').hidden`)};
    report.steps.push(entry);
    return entry;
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
  const ended = () => evaluate(`Boolean(document.querySelector('.sd-result'))`);
  const click = async (selector) => {
    const p = await evaluate(`(()=>{const n=document.querySelector(${JSON.stringify(selector)});if(!n)throw Error('Missing: '+${JSON.stringify(selector)});
      n.scrollIntoView({block:'center'});const b=n.getBoundingClientRect(),x=b.x+b.width/2,y=b.y+b.height/2;
      if(!n.contains(document.elementFromPoint(x,y)))throw Error('Covered: '+${JSON.stringify(selector)});return{x,y};})()`);
    for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", {type, button: "left", clickCount: 1, ...p});
  };
  // What a screen reader is given: each node added to the duel's live regions, as it was added.
  const listen = () => evaluate(`(()=>{window.__live=[];const go=document.getElementById('sd-boot-hill');
    const observer=new MutationObserver((records)=>{for(const r of records){const added=[...r.addedNodes].map((n)=>n.textContent).join('').trim();
      const a=document.activeElement,d=a?.dataset??{};
      const focus=a===document.body?'body':a.id?'#'+a.id:d.card?'card '+d.card:d.enemy?'enemy '+d.enemy:d.own!==undefined?'own '+d.own:d.slot?'slot '+d.slot:a.tagName;
      if(added)window.__live.push({region:r.target.closest('#sd-feedback,#sd-status').id,added,continueShown:!go.hidden,focus});}});
    for(const id of ['sd-feedback','sd-status'])observer.observe(document.getElementById(id),{childList:true,subtree:true});return true;})()`);
  const offers = () => evaluate(`window.__live.filter((l)=>l.added.includes('Continue to Boot Hill'))`);
  const continueShown = `!!document.getElementById('sd-boot-hill')&&!document.getElementById('sd-boot-hill').hidden`;
  // Chrome's live-region semantics for #sd-feedback and for the static text that carries the offer.
  const axLive = async () => {
    const {nodes} = await send("Accessibility.getFullAXTree");
    const prop = (node, name) => node?.properties?.find((p) => p.name === name)?.value?.value ?? null;
    const {root} = await send("DOM.getDocument", {depth: 0});
    const {nodeId} = await send("DOM.querySelector", {nodeId: root.nodeId, selector: "#sd-feedback"});
    const {node: {backendNodeId}} = await send("DOM.describeNode", {nodeId});
    const region = nodes.find((n) => n.backendDOMNodeId === backendNodeId);
    const byId = new Map(nodes.map((n) => [n.nodeId, n]));
    const inRegion = (n) => { for (let up = n; up; up = byId.get(up.parentId)) if (up === region) return true; return false; };
    const note = nodes.find((n) => !n.ignored && n.role?.value === "StaticText" && /Continue to Boot Hill/.test(n.name?.value ?? "") && inRegion(n));
    const shape = (n) => n ? {ignored: Boolean(n.ignored), role: n.role?.value ?? "", name: n.name?.value ?? "", live: prop(n, "live"), atomic: prop(n, "atomic"), relevant: prop(n, "relevant")} : null;
    return {region: shape(region), note: shape(note)};
  };

  // 1. The public title on a fresh profile. ?seed=0 fixes the Boot Hill deal that Continue opens; the challenge is recorded.
  await send("Page.navigate", {url: `${page}?seed=0`});
  const playVisible = `document.readyState==='complete'&&document.getElementById('menu-challenge')?.checkVisibility()`;
  await wait(playVisible);
  assert.match(await evaluate(`document.getElementById('menu-challenge').innerText.trim()`), /^Play$/i, "the title shows Play");
  assert.equal(await evaluate(`localStorage.length`), 0, "fresh Chrome profile has no saved data");
  await tabTo("summary[data-title-more]");
  await key("Enter");
  const toTitle = await tabTo("#menu-outrider");
  assert.equal((await axFocused())?.name, "Ride or Fight?", "Chrome names the focused challenge button");
  await key("Enter");
  await wait(`!document.getElementById('showdown').hidden&&document.querySelector('#sd-field[data-battlefield="bone-fence"] canvas.sd-world')?.width>0`);
  await sleep(100);
  await listen();
  const opened = await step("Enter on Ride or Fight?");
  // The title control is hidden now. Its keyboard focus moves to the decision the instruction names, not to the page.
  const rider = await evaluate(`[...document.querySelectorAll('#sd-board [data-own]')].find((b)=>b.textContent.includes('Outrider'))?.dataset.slot??null`);
  assert.ok(rider, "the Outrider is a usable choice on the board");
  assert.equal(opened.focus.slot, rider, `Enter on Ride or Fight? should focus the Outrider, got ${opened.focus.id}`);
  const riderAx = opened.ax;
  assert.equal(riderAx?.role, "button", `Chrome reports a focused control after Ride or Fight?, not ${JSON.stringify(riderAx)}`);
  assert.match(riderAx.name, /\bOutrider\b.*Can attack/, "Chrome names the focused Outrider and says it can attack");
  check("Tab and Enter on the title open Ride or Fight? with focus on the Outrider", {tabs: toTitle, focus: opened.focus.id, ax: riderAx});

  // 2. The challenge's legal choice: Enter on the Outrider focuses its first target; the Base describes the Ride.
  await key("Enter");
  await sleep(60);
  const aimed = await step("Enter on the Outrider");
  const legal = await evaluate(`[...document.querySelectorAll('#sd-board [data-enemy]')].map((b)=>b.dataset.enemy)`);
  assert.equal(aimed.focus.enemy, legal[0], `picking the Outrider focuses its first legal target, not ${aimed.focus.id}`);
  await tabTo('#sd-board [data-enemy="base"]');
  const baseAx = await axFocused();
  assert.match(baseAx?.description ?? "", /Ride past: Hit the Base for 1/, "the Base target describes the Ride past outcome");
  check("Enter on the Outrider focuses its first legal target and the Base describes the Ride", {first: aimed.focus.id, base: baseAx});

  // 3. The attack, then Continue to Boot Hill once its playback has finished.
  await key("Enter");
  await sleep(60);
  const struck = await step("Enter on the Wizard Base");
  const attackedAt = Date.now();
  assert.match(struck.feedback, /Outrider struck the Wizards' Base for 1/, "the polite feedback reports the Ride");
  assert.ok(struck.focus.usable, `after the attack focus is on a usable duel control, not ${struck.focus.id}`);
  assert.ok(!struck.continueShown && (await offers()).length === 0, "nothing offers Continue to Boot Hill while the attack plays");
  const liveBefore = await axLive();
  await wait(continueShown, 15000);
  const playback = Date.now() - attackedAt;
  await sleep(60);
  const offered = await step("Continue to Boot Hill shown");
  const liveAfter = await axLive();
  const said = await offers();
  report.live = {before: liveBefore, after: liveAfter, additions: await evaluate(`window.__live`), playbackMs: playback};
  assert.equal(said.length, 1, `Continue to Boot Hill is added to a live region once when it appears: ${JSON.stringify(report.live.additions)}`);
  assert.deepEqual({region: said[0].region, continueShown: said[0].continueShown, focus: said[0].focus},
    {region: "sd-feedback", continueShown: true, focus: struck.focus.id}, "the offer goes to the polite feedback as Continue appears, with focus left alone");
  assert.match(offered.feedback, /^Last: The Cowboys' Outrider struck the Wizards' Base for 1\. Continue to Boot Hill\b/, "the attack line stays and the offer follows it");
  assert.equal(offered.focus.id, struck.focus.id, "the offer leaves focus where the attack put it");
  assert.equal(liveAfter.region?.live, "polite", `#sd-feedback stays a polite live region: ${JSON.stringify(liveAfter.region)}`);
  assert.deepEqual([liveAfter.region.atomic, liveAfter.region.relevant], [liveBefore.region.atomic, liveBefore.region.relevant], "the live region keeps its semantics");
  // Chrome reports live-region properties on the region root only; the offer is text in that root's subtree.
  assert.ok(liveAfter.note && !liveAfter.note.ignored && liveBefore.note === null, `Chrome exposes the offer as text inside the polite region, only once Continue appears: ${JSON.stringify(liveAfter.note)}`);
  const toContinue = await tabTo("#sd-boot-hill");
  assert.equal((await offers()).length, 1, "moving focus to Continue repeats nothing");
  check("The Ride is reported in the polite feedback; once it has played, Continue to Boot Hill is announced there once, with focus left alone, and reached by Tab",
    {afterAttack: struck.focus.id, whenShown: offered.focus.id, feedback: offered.feedback, playbackMs: playback, note: liveAfter.note, tabs: toContinue});
  await key("Enter");
  await wait(`document.getElementById('sd-status').textContent.startsWith('Boot Hill')&&document.querySelector('#sd-field[data-battlefield="boot-hill"] canvas.sd-world')?.width>0`);
  await sleep(60);
  const boot = await step("Enter on Continue to Boot Hill");
  assert.ok(boot.focus.card, `Continue to Boot Hill focuses a playable hand card, not ${boot.focus.id}`);
  await checkRestart("Restart this duel");
  check("Enter on Continue to Boot Hill opens Boot Hill with focus on a playable hand card", {focus: boot.focus.id, ax: boot.ax});

  // 4. Boot Hill to the end: free plays, attacks and End turn, by Tab and Enter only.
  const feedback = await axOf("#sd-feedback"), status = await axOf("#sd-status");
  assert.ok(feedback && !feedback.ignored && feedback.live === "polite", `play feedback is a polite live region in the tree: ${JSON.stringify(feedback)}`);
  assert.ok(status && !status.ignored && status.role === "status", `turn status is a status region in the tree: ${JSON.stringify(status)}`);
  let turns = 0, plays = 0, attacks = 0;
  const ready = () => evaluate(`[...document.querySelectorAll('#sd-board [data-side=cowboy] [data-own]')].find((b)=>/Can attack/.test(b.textContent))?.dataset.own??null`);
  while (!(await ended()) && turns < 40) {
    for (let played = 0; played < 4; played += 1) {
      const next = await evaluate(`document.querySelector('#sd-hand [data-card]:not(:disabled)')?.dataset.card??null`);
      if (!next) break;
      await tabTo(`#sd-hand [data-card="${next}"]`);
      const before = await evaluate(`document.getElementById('sd-feedback').textContent`);
      await key("Enter");
      await sleep(40);
      for (let i = 0; i < 3 && !(await evaluate(`document.getElementById('sd-cancel').hidden`)); i += 1) {
        const at = await focus();
        if (at.own !== null || at.enemy !== null) { await key("Enter"); await sleep(40); }
        if (!(await evaluate(`document.getElementById('sd-cancel').hidden`))) {
          if (at.own !== null) await tabTo("#sd-board [data-side=cowboy] .sd-can[data-own]");
          else { await tabTo("#sd-cancel"); await key("Enter"); await sleep(40); }
        }
      }
      const after = await step(`turn ${turns + 1}: play ${next}`);
      assert.ok(after.focus.usable, `playing ${next} left focus on ${after.focus.id}`);
      if (after.feedback !== before.trim()) plays += 1;
    }
    for (let i = 0; i < 3; i += 1) {
      const slot = await ready();
      if (slot === null) break;
      await tabTo(`#sd-board [data-own="${slot}"]`);
      await key("Enter");
      await sleep(40);
      if (await evaluate(`!!document.querySelector('#sd-board [data-enemy=base]')`)) await tabTo("#sd-board [data-enemy=base]");
      const target = await axFocused();
      await key("Enter");
      await sleep(40);
      const hit = await step(`turn ${turns + 1}: attack from ${slot}`);
      assert.ok(hit.focus.usable || (await ended()), `the attack from ${slot} left focus on ${hit.focus.id}`);
      assert.ok(target?.description, `the attack target ${target?.name} had a description`);
      attacks += 1;
      if (await ended()) break;
    }
    if (await ended()) break;
    await tabTo("#sd-end");
    await key("Enter");
    await wait(`/your turn$/.test(document.getElementById('sd-status').textContent)||!!document.querySelector('.sd-result')`);
    await sleep(40);
    const next = await step(`turn ${turns + 1}: End turn`);
    assert.ok(next.focus.usable || (await ended()), `End turn left focus on ${next.focus.id}`);
    assert.match(next.feedback, /the Wizards\./, "the polite feedback reports the Wizards' turn");
    turns += 1;
  }
  await sleep(200);
  const finish = await step("result");
  assert.equal(finish.status, "You win: the Wizard Base fell.");
  assert.ok(finish.focus.usable && (await evaluate(`document.getElementById('sd-result').contains(document.activeElement)`)), `after the result focus is on a result control, not ${finish.focus.id}`);
  const onBoot = report.steps.slice(report.steps.findIndex((s) => s.label === "Enter on Continue to Boot Hill"));
  assert.ok(onBoot.every((s) => !s.continueShown && !s.feedback.includes("Continue to Boot Hill")) && (await offers()).length === 1, "Boot Hill neither shows nor repeats the offer");
  check("Boot Hill (?seed=0) from the title is won by Tab and Enter; feedback and status are live regions; focus usable after every play, attack and End turn",
    {turns, plays, attacks, status: finish.status, focus: finish.focus.id, ax: finish.ax, keys: report.keys});

  // 5. A pointer opens the same challenge without moving focus: only a keyboard opening carries focus into the duel.
  await evaluate(`localStorage.clear()`);
  await send("Page.navigate", {url: `${page}?seed=0`});
  await wait(playVisible);
  const challenge = `!document.getElementById('showdown').hidden&&document.querySelector('#sd-field[data-battlefield="bone-fence"] canvas.sd-world')?.width>0`;
  await click("summary[data-title-more]");
  await click("#menu-outrider");
  await wait(challenge);
  await sleep(100);
  const pointed = await focus();
  assert.ok(!pointed.usable, `a pointer on Ride or Fight? should leave focus alone, got ${pointed.id}`);
  check("The title challenge opens by pointer without moving focus into the duel", {focus: pointed.id});

  // 6. Pointer: the Fight, Restart this duel, the Ride, Back to camp mid-attack, then the challenge again from the title.
  // Each deal offers Continue to Boot Hill once, only after its own attack has played; a cut-short attack offers nothing.
  await listen();
  const attack = async (target) => {
    await click(`#sd-board [data-slot="${await evaluate(`[...document.querySelectorAll('#sd-board [data-own]')].find((b)=>b.textContent.includes('Outrider'))?.dataset.slot`)}"]`);
    await wait(`!!document.querySelector('#sd-board [data-enemy="base"]')&&!!document.querySelector('#sd-board [data-slot^="wizard-"][data-enemy]')`);
    await click(target === "base" ? '#sd-board [data-enemy="base"]' : '#sd-board [data-slot^="wizard-"][data-enemy]');
  };
  const offeredOnce = async (count, line, label) => {
    await sleep(60);
    const before = await step(`pointer: ${label}`);
    assert.ok(!before.continueShown && (await offers()).length === count - 1, `${label}: nothing is offered while the attack plays`);
    await wait(continueShown, 15000);
    await sleep(60);
    const after = await step(`pointer: ${label}, Continue shown`);
    const said = await offers();
    assert.equal(said.length, count, `${label}: the offer is added once: ${JSON.stringify(said)}`);
    assert.deepEqual({region: said.at(-1).region, continueShown: said.at(-1).continueShown, focus: said.at(-1).focus, kept: after.focus.id},
      {region: "sd-feedback", continueShown: true, focus: before.focus.id, kept: before.focus.id}, `${label}: offered as Continue appears, focus left alone`);
    assert.match(after.feedback, line, `${label}: the attack line stays before the offer`);
    return after;
  };
  await attack("troop");
  const fight = await offeredOnce(1, /^Last: The Cowboys' Outrider attacked .+\. Continue to Boot Hill\b/, "the Fight");
  await checkRestart("Try riding instead");
  await click("#sd-restart");
  await sleep(300);
  const restarted = await step("pointer: Restart this duel");
  assert.ok(!restarted.continueShown && !restarted.feedback.includes("Continue to Boot Hill") && (await offers()).length === 1, "Restart this duel hides Continue and repeats nothing");
  await attack("base");
  const ride = await offeredOnce(2, /^Last: The Cowboys' Outrider struck the Wizards' Base for 1\. Continue to Boot Hill\b/, "the Ride after Restart");
  await checkRestart("Try fighting instead");
  await click("#sd-restart");
  await attack("base");
  await click("#sd-home");
  const leftEarly = await evaluate(`!document.getElementById('showdown-camp').hidden&&document.getElementById('sd-boot-hill').hidden`);
  assert.ok(leftEarly, "Back to camp was pressed while the attack was still playing");
  await sleep(Math.max(3000, 2 * playback));
  assert.equal((await offers()).length, 2, "an attack cut short by Back to camp offers nothing later");
  // Back to camp returns to the Camp room that holds the Outrider control; Back to map, then Main menu, reach the title.
  if (await evaluate(`!!document.querySelector('#showdown-camp dialog[open]')`)) await click("#showdown-camp dialog[open] header button");
  await click("#camp-home");
  await wait(`document.getElementById('menu-challenge')?.checkVisibility()`);
  // More is still open from the pointer opening in step 5; a second press would close it over Ride or Fight?.
  if (await evaluate(`!!document.querySelector('#title-screen details:not([open]) > summary[data-title-more]')`)) await click("summary[data-title-more]");
  await click("#menu-outrider");
  await wait(challenge);
  await sleep(100);
  const again = await step("pointer: Ride or Fight? again");
  assert.ok(!again.continueShown && !again.feedback.includes("Continue to Boot Hill") && (await offers()).length === 2, "the challenge from the title again starts with no offer");
  await attack("base");
  await offeredOnce(3, /^Last: The Cowboys' Outrider struck the Wizards' Base for 1\. Continue to Boot Hill\b/, "the challenge again");
  await click("#sd-boot-hill");
  await wait(`document.getElementById('sd-status').textContent.startsWith('Boot Hill')`);
  await sleep(300);
  const pointedBoot = await step("pointer: Continue to Boot Hill");
  assert.ok(!pointedBoot.continueShown && !pointedBoot.feedback.includes("Continue to Boot Hill") && (await offers()).length === 3, "Boot Hill repeats no offer");
  check("Pointer: the Fight, the Ride after Restart and the challenge again from the title each announce Continue to Boot Hill once after the attack, focus left alone; Restart, leaving mid-attack and Boot Hill add nothing",
    {fight: fight.feedback, ride: ride.feedback, offers: (await offers()).length, liveAdditions: (await evaluate(`window.__live`)).length});

  // 7. Phones by touch, from the title to a played Boot Hill turn and back. The deal is ?seed=0, as above.
  report.phone = [];
  const reported = (pattern) => wait(`${pattern}.test(document.getElementById('sd-feedback').textContent)`);
  const touchAt = async (x, y) => {
    await send("Input.dispatchTouchEvent", {type: "touchStart", touchPoints: [{x, y}]});
    await send("Input.dispatchTouchEvent", {type: "touchEnd", touchPoints: []});
  };
  // A control on the first screen: its whole box in the viewport at scroll 0, its centre on top, 44 x 44 or more and
  // any caption it draws inside its box (icon buttons draw none: font-size 0).
  const firstScreen = (selector) => evaluate(`(()=>{const n=document.querySelector(${JSON.stringify(selector)}),b=n.getBoundingClientRect(),t=document.createRange();
    t.selectNodeContents(n);const c=t.getBoundingClientRect(),drawn=parseFloat(getComputedStyle(n).fontSize)>0&&c.width>0;
    return{selector:${JSON.stringify(selector)},scrollY,box:[b.left,b.top,b.width,b.height].map(Math.round),inView:b.top>=0&&b.left>=0&&b.bottom<=innerHeight&&b.right<=innerWidth,
      onTop:n.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)),caption:drawn?t.toString().trim():'',
      captionFits:!drawn||(c.left>=b.left-0.5&&c.right<=b.right+0.5&&c.top>=b.top-0.5&&c.bottom<=b.bottom+0.5)};})()`);
  // Every visible duel control at once: pairs that overlap, controls that stick out sideways, the page's scroll size.
  const layout = () => evaluate(`(()=>{const name=(n)=>n.id?'#'+n.id:n.dataset.card?'card '+n.dataset.card:n.dataset.slot?'slot '+n.dataset.slot:n.dataset.base?'base '+n.dataset.base:n.className;
    const boxes=[...document.querySelectorAll('#showdown > header button, #sd-actions button, #sd-hand [data-card], #sd-board button:not(:disabled)')]
      .filter((n)=>n.checkVisibility({opacityProperty:true,visibilityProperty:true})).map((n)=>({n,name:name(n),r:n.getBoundingClientRect()}));
    const overlaps=[];for(const [i,a] of boxes.entries())for(const b of boxes.slice(i+1)){if(a.n.contains(b.n)||b.n.contains(a.n))continue;
      const w=Math.min(a.r.right,b.r.right)-Math.max(a.r.left,b.r.left),h=Math.min(a.r.bottom,b.r.bottom)-Math.max(a.r.top,b.r.top);if(w>0.5&&h>0.5)overlaps.push([a.name,b.name,Math.round(w),Math.round(h)]);}
    return{scrollY,page:[document.documentElement.scrollWidth,document.documentElement.scrollHeight],controls:boxes.map(({name,r})=>[name,...[r.left,r.top,r.width,r.height].map(Math.round)]),
      overlaps,sideways:boxes.filter(({r})=>r.left<-0.5||r.right>innerWidth+0.5).map(({name})=>name)};})()`);
  for (const [width, height] of [[375, 667], [667, 375]]) {
    const at = `${width} x ${height}`, phone = {viewport: [width, height], taps: [], shots: []};
    report.phone.push(phone);
    await send("Emulation.setDeviceMetricsOverride", {width, height, deviceScaleFactor: 2, mobile: true,
      screenOrientation: height > width ? {type: "portraitPrimary", angle: 0} : {type: "landscapePrimary", angle: 90}});
    await send("Emulation.setTouchEmulationEnabled", {enabled: true, maxTouchPoints: 5});
    await evaluate(`localStorage.clear()`);
    await send("Page.navigate", {url: `${page}?seed=0`});
    await wait(playVisible);
    phone.emulation = await evaluate(`(()=>{addEventListener('pointerdown',(e)=>{window.__pointer=e.pointerType;},true);
      return{inner:[innerWidth,innerHeight],dpr:devicePixelRatio,orientation:screen.orientation?.type,maxTouchPoints:navigator.maxTouchPoints,touchEvents:'ontouchstart' in window,
        coarse:matchMedia('(pointer: coarse)').matches,hoverNone:matchMedia('(hover: none)').matches,userAgent:navigator.userAgent};})()`);
    assert.deepEqual([phone.emulation.inner, phone.emulation.dpr], [[width, height], 2], `${at}: the page lays out at the phone size`);
    assert.ok(phone.emulation.maxTouchPoints > 0 && phone.emulation.touchEvents, `${at}: touch is emulated: ${JSON.stringify(phone.emulation)}`);
    const shot = async (name) => {
      const file = `phone-${width}x${height}-${name}.png`;
      await writeFile(path.join(out, file), Buffer.from((await send("Page.captureScreenshot", {format: "png"})).data, "base64"));
      phone.shots.push(file);
    };
    // A touchscreen tap at the centre after a hit test; scrolled into view only if it has to be, and recorded.
    const tap = async (selector) => {
      const hit = await evaluate(`(()=>{const n=document.querySelector(${JSON.stringify(selector)});if(!n)throw Error('Missing: '+${JSON.stringify(selector)});
        const y=scrollY;n.scrollIntoView({block:'nearest'});const b=n.getBoundingClientRect(),x=b.x+b.width/2,cy=b.y+b.height/2;window.__pointer=null;
        return{x,y:cy,size:[Math.round(b.width),Math.round(b.height)],scrolled:Math.round(scrollY-y),onTop:x>=0&&cy>=0&&x<innerWidth&&cy<innerHeight&&n.contains(document.elementFromPoint(x,cy))};})()`);
      phone.taps.push({selector, ...hit});
      assert.ok(hit.onTop, `${at}: ${selector} has its centre on screen and on top: ${JSON.stringify(hit)}`);
      if (selector.startsWith("#sd-board ")) {
        assert.ok(hit.size.every((dimension) => dimension >= 44),
          `${at}: ${selector} offers a 44 × 44 CSS px board target: ${JSON.stringify(hit)}`);
      }
      await touchAt(hit.x, hit.y);
      assert.equal(await evaluate(`window.__pointer`), "touch", `${at}: the page saw the tap on ${selector} as touch`);
    };
    phone.title = await firstScreen("#menu-challenge");
    assert.ok(phone.title.inView && phone.title.onTop && phone.title.captionFits, `${at}: Play is on the title's first screen: ${JSON.stringify(phone.title)}`);
    await tap("#menu-challenge");
    await wait(`document.getElementById('frontier-play')?.open`);
    await tap('#frontier-play [data-mode="campaign"]');
    await wait(`!!document.querySelector('#frontier-play [data-stage="boot-hill"][data-state="current"]:not(:disabled)')`);
    await tap('#frontier-play [data-stage="boot-hill"]');
    await wait(`document.getElementById('sd-status').textContent==='Boot Hill · turn 1 · your turn'&&document.querySelector('#sd-field[data-battlefield="boot-hill"] canvas.sd-world')?.width>0`);
    await sleep(300);
    phone.duel = {end: await firstScreen("#sd-end"), home: await firstScreen("#sd-home"), layout: await layout()};
    await shot("1-boot-hill");
    for (const c of [phone.duel.end, phone.duel.home]) {
      assert.ok(c.scrollY === 0 && c.inView && c.onTop && c.box[2] >= 44 && c.box[3] >= 44 && c.captionFits, `${at}: ${c.selector} is on the first screen, on top, 44 x 44 or more, caption inside: ${JSON.stringify(c)}`);
    }
    phone.listen = [];
    for (const label of ["Listen", "Stop listening"]) {
      await evaluate("new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve(true))))");
      const control = await firstScreen("#sd-listen");
      const badge = await firstScreen(".table-turn");
      const [x, y, controlWidth, controlHeight] = control.box;
      const [badgeX, badgeY, badgeWidth, badgeHeight] = badge.box;
      const overlap = x < badgeX + badgeWidth && badgeX < x + controlWidth
        && y < badgeY + badgeHeight && badgeY < y + controlHeight;
      phone.listen.push({control, badge, overlap});
      assert.ok(control.onTop && control.caption === label && control.captionFits && control.inView,
        `${at}: ${label} fits in its visible control: ${JSON.stringify(control)}`);
      assert.ok(badge.inView && badge.caption === "Turn 1" && !overlap,
        `${at}: ${label} clears the turn badge: ${JSON.stringify({control, badge})}`);
      await tap("#sd-listen");
    }
    check(`${at}: Listen and Stop listening both clear the readable turn badge`, phone.listen);
    if (width > height) {
      const wizardOrbs = () => evaluate(`[0, 1].map(slot => parseInt(document.getElementById('sd-troop-wizard-' + slot)
        .querySelector('.sd-orbs').getAttribute('aria-label'), 10))`);
      const bootHillTurn = (turn) => wait(`document.getElementById('sd-status').textContent === 'Boot Hill · turn ${turn} · your turn'`);
      phone.overlap = [];
      for (const [slot, point] of [{x: 429, y: 127}, {x: 418, y: 138}].entries()) {
        for (const turn of [3, 5]) {
          await tap("#sd-end");
          await bootHillTurn(turn);
        }
        await tap('#sd-hand [data-card^="cowboy-deadeye-"]:enabled');
        await wait("!document.getElementById('sd-cancel').hidden");
        const targets = await evaluate(`(() => {
          scrollTo(0, 0);
          window.__overlapClick = null;
          addEventListener('click', e => {
            window.__overlapClick = {slot: e.target.closest('button')?.dataset.slot ?? null, x: e.clientX, y: e.clientY,
              pointerType: e.pointerType, trusted: e.isTrusted, detail: e.detail};
          }, {capture: true, once: true});
          return [...document.querySelectorAll('.sd-diorama #sd-board button[data-enemy]:enabled')].map(b => ({
            slot: b.dataset.slot, name: b.querySelector('strong').textContent, box: b.getBoundingClientRect().toJSON()
          }));
        })()`);
        assert.deepEqual(targets.map(t => [t.slot, t.name]), [["wizard-0", "Skeleton"], ["wizard-1", "Skeleton"]]);
        const before = await wizardOrbs();
        assert.deepEqual(before, [3, 3], "both Skeletons start at full health");
        await touchAt(point.x, point.y);
        await wait("window.__overlapClick");
        const click = await evaluate("window.__overlapClick");
        const after = await wizardOrbs();
        phone.overlap.push({slot, point, targets, click, before, after});
        assert.ok(click.trusted && click.pointerType === "touch" && click.detail > 0 && targets.some(t => t.slot === click.slot),
          `expected a native touch click on a legal Skeleton: ${JSON.stringify(click)}`);
        for (const {x, y} of [point, click]) {
          const distances = targets.map(({box}) => {
            assert.ok(x >= box.left && x < box.right && y >= box.top && y < box.bottom, `(${x}, ${y}) outside ${JSON.stringify(box)}`);
            return Math.hypot(x - (box.left + box.width / 2), y - (box.top + box.height / 2));
          });
          assert.ok(distances[slot] > 0 && distances[slot] < distances[1 - slot], `(${x}, ${y}) must be off-center and nearer wizard-${slot}`);
        }
        assert.deepEqual(after, slot === 0 ? [2, 3] : [3, 2], `Deadeye should hit wizard-${slot} for ${JSON.stringify(click)}`);
        check(`${at} touch: Deadeye removes an orb from wizard-${slot} on its side of the overlap`);
        await tap("#sd-restart");
        await bootHillTurn(1);
      }
    }
    // Summon, End turn, a legal target (Deadeye), a card (the Sheriff paid for Billy), an attack.
    await tap('#sd-hand [data-card^="cowboy-sheriff-"]');
    await reported(`/The Cowboys' Sheriff arrived/`);
    await tap("#sd-end");
    await wait(`document.getElementById('sd-status').textContent==='Boot Hill · turn 3 · your turn'`);
    assert.match(await evaluate(`document.getElementById('sd-feedback').textContent`), /Turn 2: the Wizards\./, `${at}: End turn played the Wizards' turn`);
    await tap('#sd-hand [data-card^="cowboy-deadeye-"]');
    await wait(`!document.getElementById('sd-cancel').hidden&&!!document.querySelector('#sd-board [data-enemy]')`);
    phone.deadeye = {targets: await evaluate(`[...document.querySelectorAll('#sd-board [data-enemy]')].map((b)=>b.dataset.enemy)`), cancel: await firstScreen("#sd-cancel"), layout: await layout()};
    await shot("2-deadeye-targets");
    await tap('#sd-board [data-slot^="wizard-"][data-enemy]');
    await reported(`/The Cowboys' Deadeye hit Skeleton: 2 orbs left/`);
    await tap('#sd-hand [data-card^="cowboy-billy-"]');
    await wait(`!document.getElementById('sd-cancel').hidden&&!!document.querySelector('#sd-board .sd-can[data-own]')`);
    phone.billy = {tributes: await evaluate(`[...document.querySelectorAll('#sd-board .sd-can[data-own]')].map((b)=>b.textContent.trim().split(/\\s+/).slice(0,2).join(' '))`), layout: await layout()};
    await shot("3-billy-tribute");
    await tap("#sd-board .sd-can[data-own]");
    await reported(`/The Cowboys' Sheriff was paid as tribute\\. The Cowboys' Billy arrived/`);
    await tap(`#sd-board [data-own="${await ready()}"]`);
    await wait(`!!document.querySelector('#sd-board [data-slot^="wizard-"][data-enemy]')`);
    await tap('#sd-board [data-slot^="wizard-"][data-enemy]');
    await reported(`/The Cowboys' Billy attacked Skeleton and defeated it/`);
    phone.after = {end: await firstScreen("#sd-end"), home: await firstScreen("#sd-home"), layout: await layout()};
    await shot("4-after-attack");
    // Back to camp, then Main menu, reach the title again.
    await tap("#sd-home");
    await wait(`!document.getElementById('showdown-camp').hidden`);
    if (await evaluate(`!!document.querySelector('#showdown-camp dialog[open]')`)) await tap("#showdown-camp dialog[open] header button");
    await tap("#camp-home");
    await wait(`document.getElementById('menu-challenge')?.checkVisibility()`);
    check(`${at} touch: title Play, Campaign and Boot Hill open the duel; End turn and Back to camp are on the first screen; the Sheriff is summoned, End turn plays the Wizards, Deadeye takes its target, Billy takes the Sheriff as tribute and attacks; Back to camp and Main menu return to the title`,
      {taps: phone.taps.length, scrolled: phone.taps.filter((t) => t.scrolled).map((t) => t.selector), deadeye: phone.deadeye.targets, tributes: phone.billy.tributes});
  }

  assert.deepEqual(report.errors, [], "no page errors");
  check("No page exceptions or console errors");
} catch (error) {
  failed = error;
  report.failure = error.stack;
} finally {
  cdp.close();
  await chrome.close();
  await writeFile(path.join(out, "browser-showdown-first-match.json"), `${JSON.stringify(report, null, 2)}\n`);
}
if (failed) { console.error(failed); process.exit(1); }
console.log(`${report.checks.length} checks passed; report in ${path.relative(process.cwd(), path.join(out, "browser-showdown-first-match.json"))}`);
