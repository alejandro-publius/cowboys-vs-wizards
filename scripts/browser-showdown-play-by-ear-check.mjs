// Play by ear: one illustrated Boot Hill duel on the ordinary Camp route, by keyboard, decided only from what Chrome's
// accessibility tree and the live regions expose (.kiro/specs/showdown-play-by-ear, PBE-1 to PBE-6), with Listen mode
// (src/ui/showdown-listen.js) switched on by keyboard. Fresh headless Chrome profile, file:// build:
//   npm run build -- --diorama --contest
//   node scripts/browser-showdown-play-by-ear-check.mjs dist/cowboys-vs-wizards-showdown-3d.html [outDir] [--control <fault>]
// Title Camp, then the Camp's Play Boot Hill (?seed=0), then the whole duel with Tab, Shift+Tab, Enter and Escape only
// (CDP Input.dispatchKeyEvent). Every move is chosen from what a listener perceives: the role, name and description of
// the focused control in Chrome's accessibility tree, and what #sd-status and #sd-feedback announce. The policy reads no
// data attribute, class or hidden text; DOM reads only synchronise the harness and back assertions. Every mutation of
// the two live regions is recorded: a pick, a cancel and Escape must add nothing; each new event batch and each change of
// turn owner must be written once. Slot names say whose slot it is; the Wizard hand is a count; no Wizard card id reaches
// the page. Listen is checked at the Web Speech boundary (speak and cancel are recorded, never voiced): silent until its
// button is pressed by keyboard, then only lines the feedback has just announced, never a draw, an arrival, a tribute or
// a set card; the Wizards' turns and the verdict are spoken, and Stop listening cancels.
// --control <fault> injects one page fault through an init script (no source change) and passes only if the run then
// fails with the message CONTROLS names: the red half of a red/green control.
// This is an automated check, not a screen-reader or human test.
import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {mkdir, mkdtemp, rm, writeFile} from "node:fs/promises";
import path from "node:path";
import {pathToFileURL} from "node:url";

const CHROME = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const WIDTH = 1440, HEIGHT = 900;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// Negative controls: a fault the page runs from its first script, and the failure it must cause.
const CONTROLS = {
  // Chrome stops hearing "Can attack" on a ready troop, though the words are still drawn: no troop sounds ready.
  "mute-ready": {expect: /a visually ready troop has no keyboard-accessible Can attack cue/, fault: `new MutationObserver(() => {
    for (const note of document.querySelectorAll('#sd-board .sd-note')) if (note.textContent === 'Can attack') note.setAttribute('aria-hidden', 'true');
  }).observe(document, {subtree: true, childList: true});`},
  // Focus falls to the page as soon as a target takes it.
  "drop-focus": {expect: /a pick focuses its first legal target|Play Deadeye focuses its first choice, not ""/, fault: `document.addEventListener('focusin', (event) => {
    if (event.target.closest?.('#sd-board [data-enemy]')) setTimeout(() => event.target.blur());
  });`},
  // Listen also speaks the Wizards' draw after their turn line.
  "speak-draw": {expect: /Listen spoke a draw/, fault: `const speak = SpeechSynthesis.prototype.speak;
    SpeechSynthesis.prototype.speak = function (utterance) {
      speak.call(this, utterance);
      if (/the Wizards\\.$/.test(utterance.text)) speak.call(this, new SpeechSynthesisUtterance('The Wizards drew a card.'));
    };`},
};
// Web Speech is recorded, never voiced: each speak and cancel, and whether a user gesture was active.
const RECORDER = `window.__speech = [];
  if (window.speechSynthesis) {
    const proto = Object.getPrototypeOf(window.speechSynthesis);
    proto.speak = function speak(utterance) { window.__speech.push({kind: 'speak', text: String(utterance?.text ?? ''), userActive: navigator.userActivation?.isActive ?? null}); };
    proto.cancel = function cancel() { window.__speech.push({kind: 'cancel'}); };
  }`;
const args = process.argv.slice(2);
const controlAt = args.indexOf("--control");
const control = controlAt < 0 ? null : args.splice(controlAt, 2)[1];
if (control !== null && !CONTROLS[control]) throw new Error(`Unknown control ${control}; use one of ${Object.keys(CONTROLS).join(", ")}`);
if (!args[0]) throw new Error("Pass the built illustrated HTML file (npm run build -- --diorama --contest)");
const page = pathToFileURL(path.resolve(args[0])).href;
const out = path.resolve(args[1] ?? ".artifacts/showdown-play-by-ear");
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
const report = {page, chrome: CHROME, viewport: [WIDTH, HEIGHT], route: "title Camp > Play Boot Hill (?seed=0)", control,
  scope: "Headless Chrome; moves chosen from the focused control's accessibility node and the live regions; speech recorded at speechSynthesis.speak/cancel, never voiced. Not a VoiceOver, screen-reader or human test.",
  checks: [], errors: [], keys: 0, tabs: 0, steps: []};
const check = (name, detail) => { report.checks.push({name, passed: true, ...(detail === undefined ? {} : {detail})}); console.log(`ok - ${name}`); };
// The duel's announcements and speech, kept in the report (read before the pointer run reloads the page, or on failure).
const LOGS = "({live: window.__live ?? null, speech: window.__speech ?? null})";
let failed = null, pageEval = null;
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
  await send("Page.addScriptToEvaluateOnNewDocument", {source: RECORDER});
  if (control) await send("Page.addScriptToEvaluateOnNewDocument", {source: CONTROLS[control].fault});
  await send("Emulation.setDeviceMetricsOverride", {width: WIDTH, height: HEIGHT, deviceScaleFactor: 1, mobile: false});
  await send("Emulation.setFocusEmulationEnabled", {enabled: true});
  const evaluate = async (expression) => {
    const r = await send("Runtime.evaluate", {expression, returnByValue: true, awaitPromise: true});
    if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result.value;
  };
  pageEval = evaluate;
  const wait = async (expression, ms = 20000) => {
    const stop = Date.now() + ms;
    while (Date.now() < stop) { if (await evaluate(expression)) return; await sleep(80); }
    throw Error(`Timed out: ${expression}`);
  };
  const KEYS = {Tab: 9, Enter: 13, Escape: 27};
  const key = async (name, modifiers = 0, pause = 50) => {
    const code = KEYS[name];
    await send("Input.dispatchKeyEvent", {type: "keyDown", key: name, code: name, modifiers, windowsVirtualKeyCode: code, nativeVirtualKeyCode: code, ...(name === "Enter" ? {text: "\r"} : {})});
    await send("Input.dispatchKeyEvent", {type: "keyUp", key: name, code: name, modifiers, windowsVirtualKeyCode: code, nativeVirtualKeyCode: code});
    report.keys += 1;
    await sleep(pause);
  };
  // What a listener perceives at the focus: the focused control's node in Chrome's accessibility tree.
  const hear = async () => {
    const {result} = await send("Runtime.evaluate", {expression: "document.activeElement", objectGroup: "ear"});
    try {
      if (!result.objectId) return {id: null, ignored: true, role: "", name: "", description: ""};
      const {nodes: [node]} = await send("Accessibility.getPartialAXTree", {objectId: result.objectId, fetchRelatives: false});
      return {id: node?.backendDOMNodeId ?? null, ignored: Boolean(node?.ignored), role: node?.role?.value ?? "", name: node?.name?.value ?? "", description: node?.description?.value ?? ""};
    } finally { await send("Runtime.releaseObjectGroup", {objectGroup: "ear"}); }
  };
  // Tab through the page as a listener does, hearing each stop, until a control matches; null once every stop was heard.
  // Shift+Tab takes over if Tab leaves the page without coming round again.
  const seek = async (wanted) => {
    const start = (await hear()).id;
    for (const shift of [0, 8]) {
      for (let i = 0; i < 100; i += 1) {
        const here = await hear();
        if (!here.ignored && wanted(here)) return here;
        if (i > 0 && here.id === start) return null;
        await key("Tab", shift, 10);
        report.tabs += 1;
      }
    }
    return null;
  };
  const focus = () => evaluate(`(()=>{const a=document.activeElement,sd=document.getElementById('showdown'),d=a?.dataset??{};
    const usable=!!a&&a!==document.body&&sd.contains(a)&&['BUTTON','SUMMARY'].includes(a.tagName)&&!a.disabled&&!a.hidden&&!a.closest('[inert]')&&a.getClientRects().length>0;
    const id=a===document.body?'body':d.card?'card '+d.card:d.enemy?'enemy '+d.enemy:d.own!==undefined?'own '+d.own:a.id?'#'+a.id:a.tagName;
    return{usable,id};})()`);
  // Chrome's accessibility tree: one element, and every exposed string.
  const tree = async () => (await send("Accessibility.getFullAXTree")).nodes;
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
  // PBE-2 and PBE-4: every write to the two live regions, in order. This log is what a screen reader is told.
  const recordLive = () => evaluate(`(()=>{window.__live=[];window.__regions=[document.getElementById('sd-status'),document.getElementById('sd-feedback')];
    const o=new MutationObserver((rs)=>{for(const r of rs){const t=r.target.nodeType===3?r.target.parentNode:r.target;const reg=t.closest('#sd-status,#sd-feedback');
      window.__live.push({region:reg.id,text:reg.textContent.trim()});}});
    for(const n of window.__regions)o.observe(n,{childList:true,subtree:true,characterData:true});return true;})()`);
  const live = () => evaluate(`window.__live.length`);
  const since = (at) => evaluate(`window.__live.slice(${at})`);
  // The verdict as the status region announced it, or null while the duel runs.
  const verdict = () => evaluate(`window.__live.filter((l)=>l.region==='sd-status').map((l)=>l.text).findLast((t)=>/^(You win|You lose|Draw)/.test(t))??null`);
  // A decided duel first says "Saving duel result…", then the verdict once the career save holds its lock.
  const settled = () => wait(`window.__live.filter((l)=>l.region==='sd-status').at(-1)?.text!=='Saving duel result…'`);
  const voiced = () => evaluate(`window.__speech.length`);
  const spokenSince = (at) => evaluate(`window.__speech.slice(${at})`);
  const spoken = (entries) => entries.filter((e) => e.kind === "speak").map((e) => e.text);
  // Listen says only what the feedback has just announced, in its order, and never a draw, an arrival, a tribute or a set
  // card (presenter.js wording of events outside SPOKEN_EVENTS in showdown-listen.js). At a result it adds the verdict.
  const UNSPOKEN = / drew a card\.$| arrived\.$| was paid as tribute\.$| set a card face down\.$/;
  const listened = [];
  const spokenFrom = (label, entries, fed, {over = null, wizards = false, attack = false} = {}) => {
    const said = spoken(entries);
    listened.push(...said);
    const lines = over ? said.slice(0, -1) : said;
    if (over) assert.equal(said.at(-1), over, `${label}: Listen speaks the verdict last: ${JSON.stringify(said)}`);
    let at = 0;
    for (const line of said) assert.doesNotMatch(line, CARD_ID, `${label}: Listen spoke a Wizard card id`);
    for (const line of lines) {
      assert.doesNotMatch(line, UNSPOKEN, `${label}: Listen spoke a draw, an arrival, a tribute or a set card: "${line}"`);
      const found = fed.indexOf(line, at);
      assert.ok(found >= 0, `${label}: Listen spoke "${line}", which the feedback had not announced in that order: ${fed}`);
      at = found + line.length;
    }
    if (wizards) assert.ok(lines.some((l) => /^Turn \d+: the Wizards\.$/.test(l)), `${label}: Listen speaks the Wizards' turn: ${JSON.stringify(said)}`);
    if (attack) assert.ok(lines.length > 0, `${label}: Listen speaks the attack: ${JSON.stringify(said)}`);
  };
  const step = async (label) => {
    const entry = {label, focus: await focus(), ax: await hear()};
    report.steps.push(entry);
    return entry;
  };
  const usable = (entry, label) => assert.ok(entry.focus.usable && !entry.ax.ignored && entry.ax.name, `${label} left focus on ${entry.focus.id} ("${entry.ax.name}")`);
  const slotOf = (name) => name.match(/^Your slot \d+/)?.[0] ?? null;
  const isTarget = (name) => /^(Wizards' slot \d+: |Wizard Base)/.test(name);

  // 1. Title Camp, then the Camp's Play Boot Hill, by keyboard on a fresh profile.
  await send("Page.navigate", {url: `${page}?seed=0`});
  await wait(`document.readyState==='complete'&&document.getElementById('menu-play')?.checkVisibility()`);
  assert.equal(await evaluate(`localStorage.length`), 0, "fresh Chrome profile has no saved data");
  // The title's CSS uppercases its buttons, and Chrome's accessible name follows text-transform ("CAMP").
  assert.ok(await seek((c) => /^camp$/i.test(c.name)), "Tab reaches a control Chrome names Camp on the title");
  await key("Enter");
  await wait(`!document.getElementById('showdown-camp').hidden&&!!document.getElementById('camp-start-trail')?.checkVisibility()`);
  assert.ok(await seek((c) => /^play boot hill$/i.test(c.name)), "Tab reaches the Camp's Play Boot Hill");
  await key("Enter");
  await wait(`!document.getElementById('showdown').hidden&&document.querySelector('#sd-field[data-battlefield="boot-hill"] canvas.sd-world')?.width>0&&document.getElementById('showdown').classList.contains('sd-diorama')`);
  await sleep(150);
  await recordLive();
  const opened = await step("Play Boot Hill");
  usable(opened, "opening the duel");
  assert.equal(opened.ax.role, "button");
  assert.match(opened.ax.name, /^Play /, `the duel opens on a playable hand card, named by its play: ${opened.ax.name}`);
  assert.match(opened.ax.description, /attack|Cost|orb/, "the hand card describes its rules");
  const feedback = await axOf("#sd-feedback"), status = await axOf("#sd-status");
  assert.ok(feedback && !feedback.ignored && feedback.live === "polite", `#sd-feedback is a polite live region: ${JSON.stringify(feedback)}`);
  assert.ok(status && !status.ignored && status.role === "status", `#sd-status is a status region: ${JSON.stringify(status)}`);
  const status0 = await evaluate(`document.getElementById('sd-status').textContent.trim()`);
  assert.match(status.name || status0, /Boot Hill · turn 1 · your turn/);
  await privacy("opening");
  check("Title Camp and the Camp's Play Boot Hill open the illustrated duel by keyboard, focus on a hand card with its rules, both live regions exposed",
    {focus: opened.focus.id, ax: opened.ax, feedback, status});

  // 2. Hand details: the Hand rules disclosure lists every hand card's rules; Escape closes it onto its summary.
  const marks = await live();
  assert.ok(await seek((c) => /^hand rules$/i.test(c.name)), "Tab reaches Hand rules");
  await key("Enter");
  await wait(`document.querySelector('.table-hand-rules').open`);
  const hand = await evaluate(`[...document.querySelectorAll('#sd-hand [data-card]')].map((b)=>b.getAttribute('aria-label').replace(/^Play /,''))`);
  const rules = await evaluate(`[...document.querySelectorAll('.table-hand-rule-list p')].map((p)=>p.textContent.replace(/\\s+/g,' ').trim())`);
  assert.equal(rules.length, hand.length, "one rule entry per hand card");
  hand.forEach((name, i) => assert.ok(rules[i].startsWith(name), `rule ${i} is ${name}'s: ${rules[i]}`));
  await key("Escape");
  await wait(`!document.querySelector('.table-hand-rules').open&&document.activeElement.matches('.table-hand-rules > summary')`, 3000);
  assert.match((await hear()).name, /^hand rules$/i, "Escape returns focus to the Hand rules summary");
  assert.equal(await live(), marks, "opening and closing Hand rules writes nothing to the live regions");
  check("Hand rules lists every hand card's rules by keyboard; Escape closes it and returns focus to its summary", {hand});

  // 3. Listen by keyboard: silent until its button is pressed, then one intro with the public status, inside the key press.
  assert.deepEqual(spoken(await spokenSince(0)), [], "nothing is spoken before Listen is pressed");
  assert.ok(await seek((c) => /^listen$/i.test(c.name)), "Tab reaches the Listen button (it stays hidden without Web Speech)");
  const regions = `document.querySelectorAll('[aria-live],[role=status],[role=alert]').length`;
  const [regions0, beforeListen] = [await evaluate(regions), await live()];
  await key("Enter");
  const intro = (await spokenSince(0)).filter((e) => e.kind === "speak");
  assert.deepEqual(intro.map((e) => e.text), [`Listen is on. ${status0}`], "Listen speaks one intro with the public status");
  assert.equal(intro[0].userActive, true, "the first utterance comes inside the key press");
  assert.match((await hear()).name, /^stop listening$/i, "the button is now named Stop listening");
  assert.deepEqual(await since(beforeListen), [], "Listen writes nothing to the live regions");
  assert.equal(await evaluate(regions), regions0, "Listen adds no live region");
  check("Listen is silent until its button is pressed by keyboard, then speaks one intro inside the key press and leaves the live regions alone",
    {said: intro[0].text});

  // 4. The duel to its result, by ear. Moves come only from what the focus and the live regions say: play each card the
  // hand offers ("Play …"), taking the first choice it moves focus to; attack with each troop whose name says "Can
  // attack", at the first target it moves focus to; then End turn. The first ready troop also tries Escape and Cancel.
  let turns = 0, plays = 0, attacks = 0, cancelled = 0, escaped = 0;
  const pickTroop = async (troop) => {
    assert.match(troop.name, /^Your slot \d: /, `own troop names its slot: ${troop.name}`);
    const [at, said] = [await live(), await voiced()];
    await key("Enter");
    const aimed = await step(`turn ${turns + 1}: pick ${slotOf(troop.name)}`);
    assert.ok(!aimed.ax.ignored && isTarget(aimed.ax.name), `a pick focuses its first legal target, not ${aimed.focus.id} ("${aimed.ax.name}")`);
    assert.ok(aimed.ax.description, `the target ${aimed.ax.name} describes its outcome`);
    assert.deepEqual(await since(at), [], "a pick writes nothing to the live regions");
    assert.deepEqual(spoken(await spokenSince(said)), [], "a pick speaks nothing");
    return aimed.ax;
  };
  while (!(await verdict()) && turns < 20) {
    for (let played = 0; played < 4; played += 1) {
      const card = await seek((c) => /^Play /.test(c.name));
      if (!card) break;
      const [at, said] = [await live(), await voiced()];
      await key("Enter");
      if (!(await since(at)).length) {
        // A card with a choice (Billy's tribute, Deadeye's target) announces nothing yet and focuses its first choice.
        const choice = await hear();
        assert.match(choice.name, /^(Your slot \d+: .*(Tribute|Give it the gear)|Wizards' slot \d+: |Wizard Base)/, `${card.name} focuses its first choice, not "${choice.name}"`);
        await key("Enter");
      }
      const after = await step(`turn ${turns + 1}: ${card.name}`);
      usable(after, card.name);
      const heard = await since(at);
      assert.equal(heard.filter((l) => l.region === "sd-feedback").length, 1, `${card.name} is written to the feedback once: ${JSON.stringify(heard)}`);
      assert.ok(heard.every((l) => l.region === "sd-feedback"), `${card.name} leaves the turn status alone`);
      spokenFrom(card.name, await spokenSince(said), heard[0].text);
      plays += 1;
    }
    const tried = new Set();
    for (let n = 0; n < 3; n += 1) {
      const troop = await seek((c) => /^Your slot \d+: .*Can attack/.test(c.name) && !tried.has(slotOf(c.name)));
      if (!troop && n === 0) {
        const visibleReady = await evaluate(`[...document.querySelectorAll('#sd-board [data-own] .sd-note')]
          .some((note) => note.textContent === 'Can attack' && note.getClientRects().length > 0)`);
        assert.equal(visibleReady, false, "a visually ready troop has no keyboard-accessible Can attack cue");
      }
      if (!troop) break;
      tried.add(slotOf(troop.name));
      let aimed = await pickTroop(troop);
      if (!escaped || !cancelled) {
        const [at, said] = [await live(), await voiced()];
        if (!escaped) {
          await key("Escape");
          escaped += 1;
        } else {
          assert.ok(await seek((c) => /^cancel$/i.test(c.name)), "Tab reaches Cancel during a pick");
          await key("Enter");
          cancelled += 1;
        }
        const back = await step(`turn ${turns + 1}: ${cancelled ? "Cancel" : "Escape"} on ${slotOf(troop.name)}`);
        assert.equal(slotOf(back.ax.name), slotOf(troop.name), `cancelling returns focus to the troop that opened the pick, not ${back.focus.id} ("${back.ax.name}")`);
        assert.match(back.ax.name, /Can attack/, "the troop is ready again after the cancel");
        assert.deepEqual(await since(at), [], "Escape or Cancel writes nothing to the live regions");
        assert.deepEqual(spoken(await spokenSince(said)), [], "Escape or Cancel speaks nothing");
        aimed = await pickTroop(back.ax);
      }
      const [at, said] = [await live(), await voiced()];
      await key("Enter");
      await settled();
      const hit = await step(`turn ${turns + 1}: ${slotOf(troop.name)} attacks ${aimed.name.split(":")[0].split(" ").slice(0, 2).join(" ")}`);
      const heard = await since(at);
      const fed = heard.find((l) => l.region === "sd-feedback");
      assert.ok(fed && /attacked|struck|was defeated|sprang/.test(fed.text), `the attack is reported: ${JSON.stringify(heard)}`);
      attacks += 1;
      const over = await verdict();
      spokenFrom(`attack ${attacks}`, await spokenSince(said), fed.text, {over, attack: true});
      if (over) break;
      usable(hit, `the attack from ${slotOf(troop.name)}`);
    }
    if (await verdict()) break;
    await privacy(`turn ${turns + 1}`);
    assert.ok(await seek((c) => /^end turn$/i.test(c.name)), "Tab reaches End turn");
    const [at, said] = [await live(), await voiced()];
    await key("Enter");
    await wait(`window.__live.slice(${at}).some((l)=>l.region==='sd-status'&&/your turn$|^You (win|lose)|^Draw/.test(l.text))`);
    await sleep(60);
    const next = await step(`turn ${turns + 1}: End turn`);
    const heard = await since(at);
    const fed = heard.filter((l) => l.region === "sd-feedback"), told = heard.filter((l) => l.region === "sd-status" && l.text !== "Saving duel result…");
    assert.equal(fed.length, 1, `End turn writes the feedback once: ${JSON.stringify(heard)}`);
    assert.match(fed[0].text, /Turn \d+: the Wizards\./, "the feedback reports the Wizards' turn");
    assert.equal(told.length, 1, `End turn writes the turn status once: ${JSON.stringify(heard)}`);
    assert.match(told[0].text, /turn \d+ · your turn$|^You (win|lose)|^Draw/, "the status names whose turn it is");
    const over = await verdict();
    spokenFrom(`End turn ${turns + 1}`, await spokenSince(said), fed[0].text, {over, wizards: true});
    if (!over) usable(next, "End turn");
    turns += 1;
  }
  await sleep(200);
  const finish = await step("result");
  const over = await verdict();
  assert.ok(over, `the duel reached a result within ${turns} turns`);
  assert.equal(over, "You win: the Wizard Base fell.", "the keyboard player won");
  assert.equal(await evaluate(`document.getElementById('sd-status').textContent.trim()`), over, "the status still holds the verdict");
  assert.ok(await evaluate(`window.__regions[0]===document.getElementById('sd-status')&&window.__regions[1]===document.getElementById('sd-feedback')&&window.__regions.every((n)=>n.isConnected)`),
    "the live regions are the same nodes from the first turn to the result");
  usable(finish, "the result");
  assert.ok(await evaluate(`document.getElementById('sd-result').contains(document.activeElement)`), `after the result focus is on a result control, not ${finish.focus.id}`);
  assert.ok(escaped && cancelled, "Escape and Cancel were both tried");
  await privacy("result");
  check("Boot Hill is won by ear: every move chosen from the focused control's name and description and the live regions; picks, Escape and Cancel stay silent and restore focus; each play, attack and Wizard turn is written once; the winner is in the status",
    {turns, plays, attacks, escaped, cancelled, verdict: over, focus: finish.focus.id, ax: finish.ax, liveWrites: await live(), keys: report.keys, tabs: report.tabs});

  // 5. Listen through the duel, then off by keyboard: Stop listening cancels speech and says nothing more.
  assert.ok(await seek((c) => /^stop listening$/i.test(c.name)), "Tab reaches Stop listening after the result");
  const quiet = await voiced();
  await key("Enter");
  const off = await spokenSince(quiet);
  assert.ok(off.some((e) => e.kind === "cancel"), `Stop listening cancels speech: ${JSON.stringify(off)}`);
  assert.deepEqual(spoken(off), [], "Stop listening speaks nothing");
  assert.match((await hear()).name, /^listen$/i, "the button is named Listen again");
  report.listen = {intro: intro[0].text, lines: listened};
  report.logs = await evaluate(LOGS);
  check("Listen spoke only lines the feedback had announced, never a draw, an arrival, a tribute or a set card; it spoke each Wizard turn and the verdict; Stop listening by keyboard cancelled",
    {lines: listened.length, verdict: listened.at(-1)});

  // 6. The win is saved in the career: Back to camp shows the next Trail stop.
  assert.ok(await seek((c) => /^back to camp$/i.test(c.name)), "Tab reaches Back to camp");
  await key("Enter");
  await wait(`!document.getElementById('showdown-camp').hidden`);
  const stop = await evaluate(`document.getElementById('camp-current-stop')?.textContent.trim()`);
  assert.notEqual(stop, "Boot Hill", "the Camp moved past Boot Hill");
  assert.ok(await evaluate(`Object.keys(localStorage).includes('cvw-showdown-save-v2')`), "the career save is written");
  check("The keyboard win is saved: the Camp's next stop is no longer Boot Hill", {stop});

  // 7. Mouse: a pointer still plays a card and an attack, and a click never moves focus.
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
  const slot = await evaluate(`[...document.querySelectorAll('#sd-board [data-side=cowboy] [data-own]')].find((b)=>/Can attack/.test(b.textContent))?.dataset.own??null`);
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
  if (!report.logs && pageEval) report.logs = await pageEval(LOGS).catch(() => null);
  cdp.close();
  await chrome.close();
  await writeFile(path.join(out, `browser-showdown-play-by-ear${control ? `-${control}` : ""}.json`), `${JSON.stringify(report, null, 2)}\n`);
}
if (control) {
  const hit = Boolean(failed) && CONTROLS[control].expect.test(failed.message);
  console.log(`${hit ? "ok" : "not ok"} - control ${control}: ${hit ? "failed as intended" : failed ? "failed elsewhere" : "passed with the fault in place"}${failed ? `: ${failed.message.split("\n")[0]}` : ""}`);
  process.exit(hit ? 0 : 1);
}
if (failed) { console.error(failed); process.exit(1); }
console.log(`${report.checks.length} checks passed; report in ${path.relative(process.cwd(), path.join(out, "browser-showdown-play-by-ear.json"))}`);
