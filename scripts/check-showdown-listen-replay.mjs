// Listen mode browser QA (src/ui/showdown-listen.js, wired in src/ui/showdown-screen.js): one bounded run of the
// ordinary player flow in the built illustrated page, on a desktop and a phone viewport, in headless Chrome.
//   npm run build -- --diorama --contest
//   node scripts/check-showdown-listen-replay.mjs dist/cowboys-vs-wizards-showdown-3d.html \
//     --playwright /path/to/node_modules/playwright/index.mjs [--out .artifacts/showdown-listen-replay] [--no-controls]
// The repo has no Playwright package, so its module path is required (--playwright or PLAYWRIGHT_MODULE). Chrome is
// the installed Google Chrome (CHROME overrides the path). Fresh profile per run, file:// page, ?seed=0.
//
// Each viewport plays two flows through trusted clicks (desktop) or taps (phone):
//   solo   Title Camp > Play Boot Hill. Silent until Listen; the first utterance comes inside the player's gesture;
//          End turn speaks exactly listenLines() of the engine's own events for the same seed and action (a Node
//          fixture over createShowdownSession), so draws, summons and the hidden hand stay unspoken; Stop listening
//          cancels and the next End turn says nothing.
//   two    Camp > Open range > Two players, one screen. Listen under the handoff curtain says only its intro; I'm
//          ready speaks the public #sd-status turn line; End turn raises the curtain, which cancels and speaks none of
//          the engine's eligible lines; the next I'm ready speaks the next turn line; after Stop nothing is spoken.
// Speech is recorded at the Web Speech boundary: an init script replaces speechSynthesis.speak and cancel with a
// recorder and never calls the real synthesizer, so nothing is audible. Then negative controls rerun the desktop
// flows with a harness fault injected by the init script only (no source change) and must fail at the named check.
// This is an automated check. It is not a VoiceOver, screen-reader or human listening test.
import assert from "node:assert/strict";
import {mkdir, writeFile} from "node:fs/promises";
import path from "node:path";
import {pathToFileURL} from "node:url";
import {listenLines, SPOKEN_EVENTS} from "../src/ui/showdown-listen.js";
import {bootHill, createShowdownSession, twoPlayers} from "../src/match/showdown-session.js";

const argv = process.argv.slice(2);
const option = (name) => { const at = argv.indexOf(name); return at < 0 ? null : argv[at + 1] ?? null; };
const htmlArg = argv[0] && !argv[0].startsWith("--") ? argv[0] : null;
const playwrightPath = option("--playwright") ?? process.env.PLAYWRIGHT_MODULE ?? null;
if (!htmlArg || !playwrightPath) {
  console.error("usage: node scripts/check-showdown-listen-replay.mjs <built illustrated html> --playwright <playwright/index.mjs> [--out dir] [--no-controls]");
  process.exit(2);
}
const page = pathToFileURL(path.resolve(htmlArg)).href;
const out = path.resolve(option("--out") ?? ".artifacts/showdown-listen-replay");
const runControls = !argv.includes("--no-controls");
const CHROME = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const SEED = 0;
const STEP_MS = 20000, RUN_MS = 240000;
const {chromium} = await import(pathToFileURL(path.resolve(playwrightPath)).href);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const watchdog = setTimeout(() => { console.error(`not ok - run exceeded ${RUN_MS / 1000} s`); process.exit(1); }, RUN_MS);

const VIEWPORTS = {
  desktop: {viewport: {width: 1440, height: 900}, deviceScaleFactor: 1, isMobile: false, hasTouch: false},
  phone: {viewport: {width: 390, height: 844}, deviceScaleFactor: 3, isMobile: true, hasTouch: true},
};

// Engine fixtures: the same deal and action the page plays, with every event, outside the browser.
function engineFixture(duel, players) {
  const session = createShowdownSession({seed: SEED, duel, players});
  const view0 = session.view();
  const opening = session.opening;
  const ended = session.act({type: "end"});
  const view1 = session.view();
  return {
    first: view0.first, active0: view0.active, hand0: view0.sides[view0.active].hand.map((c) => c.cardId ?? c),
    openingSpoken: listenLines(opening), endEvents: ended.map((e) => e.type), endSpoken: listenLines(ended),
    withheld: ended.filter((e) => !SPOKEN_EVENTS.includes(e.type)).map((e) => e.type),
    turn1: view1.turn, active1: view1.active, result: view1.result ?? null,
  };
}
const FIXTURE = {solo: engineFixture(bootHill(), 1), two: engineFixture(twoPlayers(), 2)};

// The speech recorder, plus an optional harness fault for a negative control.
function initScript({fault}) {
  const log = [];
  window.__listenLog = log;
  const curtainUp = () => { const c = document.getElementById("sd-curtain"); return Boolean(c && !c.hidden); };
  const note = (kind, text) => log.push({kind, text, at: Math.round(performance.now()), userActive: navigator.userActivation?.isActive ?? null, curtain: curtainUp()});
  if (fault === "no-speech") {
    delete window.speechSynthesis; delete window.SpeechSynthesisUtterance;
    Object.defineProperty(window, "speechSynthesis", {value: undefined, configurable: true});
    return;
  }
  const proto = Object.getPrototypeOf(window.speechSynthesis);
  proto.speak = function speak(utterance) { note("speak", String(utterance?.text ?? "")); };
  proto.cancel = function cancel() { if (fault !== "drop-cancel") note("cancel", null); };
  if (fault === "speak-on-load") {
    addEventListener("load", () => setTimeout(() => window.speechSynthesis.speak(new SpeechSynthesisUtterance("Turn 1: the Cowboys.")), 300));
  }
  if (fault === "speak-under-curtain") {
    let fired = false;
    new MutationObserver(() => {
      if (!fired && curtainUp() && log.some((e) => e.kind === "speak")) { fired = true; window.speechSynthesis.speak(new SpeechSynthesisUtterance("Leaked line under the curtain.")); }
    }).observe(document, {subtree: true, attributes: true, attributeFilter: ["hidden"]});
  }
}

const browser = await chromium.launch({executablePath: CHROME, headless: true,
  args: ["--mute-audio", "--allow-file-access-from-files", "--disable-background-timer-throttling", "--disable-renderer-backgrounding"]});
const report = {page, chrome: CHROME, playwright: playwrightPath, seed: SEED, fixture: FIXTURE, runs: [], controls: [],
  scope: "Headless Chrome; speech recorded at speechSynthesis.speak/cancel, real synthesis never called. Not a VoiceOver, screen-reader or human test."};

// One flow in a fresh context. Throws an Error whose .check names the failing check.
async function runFlow(flow, device, fault = null) {
  const context = await browser.newContext({...VIEWPORTS[device]});
  await context.addInitScript(initScript, {fault});
  const p = await context.newPage();
  p.setDefaultTimeout(STEP_MS);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const run = {flow, device, fault, checks: [], errors};
  let current = "load";
  const check = async (name, fn) => { current = name; const detail = await fn(); run.checks.push({name, passed: true, ...(detail === undefined ? {} : {detail})}); };
  const press = (selector) => (VIEWPORTS[device].hasTouch ? p.tap(selector) : p.click(selector));
  const log = () => p.evaluate(() => window.__listenLog?.slice() ?? []);
  const text = (id) => p.evaluate((i) => document.getElementById(i)?.textContent.trim() ?? null, id);
  const settle = async () => { // speech is written synchronously after render; wait for the log to stop growing
    let n = -1;
    for (let i = 0; i < 40; i += 1) { const m = (await log()).length; if (m === n) return; n = m; await sleep(120); }
  };
  const batch = async (selector) => { const at = (await log()).length; current = `press ${selector}`; await press(selector); await settle(); return (await log()).slice(at); };
  const spoken = (entries) => entries.filter((e) => e.kind === "speak").map((e) => e.text);
  try {
    await p.goto(`${page}?seed=${SEED}`);
    await p.waitForFunction(() => document.getElementById("menu-play")?.checkVisibility());
    await press("#menu-play");
    await p.waitForFunction(() => document.getElementById("camp-start-trail")?.checkVisibility());
    if (fault === "no-speech") {
      await press("#camp-start-trail");
      await p.waitForFunction(() => document.getElementById("sd-end")?.checkVisibility());
      await check("without Web Speech the Listen button stays hidden", async () => {
        const hidden = await p.evaluate(() => document.getElementById("sd-listen").hidden && !document.getElementById("sd-listen").checkVisibility());
        assert.equal(hidden, true, "Listen is offered without Web Speech");
      });
      return run;
    }
    if (flow === "solo") {
      await press("#camp-start-trail");
      await p.waitForFunction(() => document.getElementById("sd-end")?.checkVisibility() && !document.getElementById("sd-end").disabled
        && document.querySelector("#sd-field canvas.sd-world")?.width > 0);
      await settle();
      const hand = await p.evaluate(() => [...document.querySelectorAll("#sd-hand [data-card]")].map((b) => b.dataset.card));
      await check("the page deals the engine fixture's Boot Hill seed 0 hand", () => { assert.deepEqual(hand, FIXTURE.solo.hand0); return {hand}; });
      await check("silent default: nothing is spoken before the player presses Listen", async () => {
        assert.deepEqual(spoken(await log()), [], "speech before Listen");
        assert.equal(await p.evaluate(() => document.getElementById("sd-listen").checkVisibility()), true, "the Listen button is visible");
        return {engineOpeningLines: FIXTURE.solo.openingSpoken};
      });
      const live0 = await p.evaluate(() => document.querySelectorAll("[aria-live],[role=status],[role=alert]").length);
      const status = await text("sd-status");
      const on = await batch("#sd-listen");
      await check("the player's gesture enables Listen: one intro inside the gesture, with the public status", () => {
        const said = on.filter((e) => e.kind === "speak");
        assert.equal(said.length, 1, JSON.stringify(on));
        assert.equal(said[0].text, `Listen is on. ${status}`);
        assert.equal(said[0].userActive, true, "the first utterance is outside a user activation");
        return {said: said[0].text};
      });
      await check("Listen relabels its button and adds no live region", async () => {
        assert.equal(await text("sd-listen"), "Stop listening");
        assert.equal(await p.evaluate(() => document.querySelectorAll("[aria-live],[role=status],[role=alert]").length), live0);
      });
      const turn = await batch("#sd-end");
      await check("End turn speaks exactly the engine's public lines for the same seed and action", () => {
        assert.equal(FIXTURE.solo.result, null, "the fixture duel is still running after one End turn");
        assert.deepEqual(spoken(turn), FIXTURE.solo.endSpoken);
        assert.ok(FIXTURE.solo.withheld.length > 0, "the fixture has hidden events to withhold");
        return {spoken: spoken(turn), withheld: FIXTURE.solo.withheld};
      });
      await p.waitForFunction(() => !document.getElementById("sd-end").disabled);
      const off = await batch("#sd-listen");
      await check("Stop listening cancels speech and relabels the button", async () => {
        assert.ok(off.some((e) => e.kind === "cancel"), JSON.stringify(off));
        assert.deepEqual(spoken(off), []);
        assert.equal(await text("sd-listen"), "Listen");
      });
      const after = await batch("#sd-end");
      await check("after Stop, End turn speaks nothing", () => { assert.deepEqual(spoken(after), []); });
    } else {
      await p.getByRole("button", {name: "Open range"}).first()[VIEWPORTS[device].hasTouch ? "tap" : "click"]();
      await p.waitForFunction(() => document.querySelector('[data-two="1"]')?.checkVisibility());
      await press('[data-two="1"]');
      await p.waitForFunction(() => document.getElementById("sd-ready")?.checkVisibility());
      await settle();
      const faction = FIXTURE.two.active0 === "wizard" ? "Wizard" : "Cowboy";
      await check("two seats open behind the handoff curtain for the engine fixture's first seat, silent", async () => {
        assert.equal(await text("sd-curtain-text"), `Pass the screen to the ${faction} player.`);
        assert.deepEqual(spoken(await log()), [], "speech before Listen");
      });
      const on = await batch("#sd-listen");
      await check("Listen under the curtain speaks only its intro, inside the gesture", () => {
        const said = on.filter((e) => e.kind === "speak");
        assert.deepEqual(said.map((e) => e.text), ["Listen is on."]);
        assert.equal(said[0].userActive, true);
      });
      const ready = await batch("#sd-ready");
      const status1 = await text("sd-status");
      const hand = await p.evaluate(() => [...document.querySelectorAll("#sd-hand [data-card]")].map((b) => b.dataset.card));
      await check("I'm ready speaks the public turn line, after the curtain clears", () => {
        assert.deepEqual(hand, FIXTURE.two.hand0, "the active seat's hand is the engine fixture's");
        assert.match(status1, /^Two players · turn 1 · /);
        assert.deepEqual(spoken(ready), [status1]);
        assert.ok(ready.filter((e) => e.kind === "speak").every((e) => !e.curtain));
        return {spoken: spoken(ready)};
      });
      await p.waitForFunction(() => document.getElementById("sd-end")?.checkVisibility() && !document.getElementById("sd-end").disabled);
      const handoff = await batch("#sd-end");
      await check("the handoff curtain cancels and speaks none of the engine's eligible lines", () => {
        assert.ok(FIXTURE.two.endSpoken.length > 0, "the engine fixture has lines Listen would speak without the curtain");
        assert.ok(handoff.some((e) => e.kind === "cancel"), `no cancel at the handoff: ${JSON.stringify(handoff)}`);
        assert.deepEqual(spoken(handoff), [], "speech under the curtain");
        return {suppressed: FIXTURE.two.endSpoken};
      });
      const next = FIXTURE.two.active1 === "wizard" ? "Wizard" : "Cowboy";
      await check("the curtain names the engine fixture's next seat", async () => {
        assert.equal(await text("sd-curtain-text"), `Pass the screen to the ${next} player.`);
      });
      const ready2 = await batch("#sd-ready");
      const status2 = await text("sd-status");
      await check("the next I'm ready speaks the next public turn line", () => {
        assert.match(status2, new RegExp(`^Two players · turn ${FIXTURE.two.turn1} · `));
        assert.deepEqual(spoken(ready2), [status2]);
        return {spoken: spoken(ready2)};
      });
      const off = await batch("#sd-listen");
      await check("Stop listening cancels in a two-seat duel", () => { assert.ok(off.some((e) => e.kind === "cancel")); assert.deepEqual(spoken(off), []); });
      await p.waitForFunction(() => !document.getElementById("sd-end").disabled);
      const quiet = [...await batch("#sd-end"), ...await batch("#sd-ready")];
      await check("after Stop, a handoff and I'm ready speak nothing", () => { assert.deepEqual(spoken(quiet), []); });
    }
    await check("no page errors", () => { assert.deepEqual(errors, []); });
    return run;
  } catch (error) {
    error.check = current;
    error.run = run;
    throw error;
  } finally {
    run.log = await log().catch(() => null);
    await context.close();
  }
}

let failed = false;
try {
  for (const device of Object.keys(VIEWPORTS)) {
    for (const flow of ["solo", "two"]) {
      try {
        const run = await runFlow(flow, device);
        report.runs.push({...run, passed: true});
        for (const c of run.checks) console.log(`ok - ${device} ${flow}: ${c.name}`);
      } catch (error) {
        failed = true;
        report.runs.push({...error.run, passed: false, failedCheck: error.check, error: error.message});
        console.log(`not ok - ${device} ${flow}: ${error.check}: ${error.message}`);
      }
    }
  }
  const absent = await runFlow("solo", "desktop", "no-speech").then((run) => ({...run, passed: true}),
    (error) => ({...error.run, passed: false, failedCheck: error.check, error: error.message}));
  report.runs.push(absent);
  if (!absent.passed) failed = true;
  console.log(`${absent.passed ? "ok" : "not ok"} - desktop: without Web Speech the Listen button stays hidden`);
  // Negative controls: each injected harness fault must make the named check fail.
  if (runControls) {
    for (const [fault, flow, expectCheck] of [
      ["speak-on-load", "solo", "silent default: nothing is spoken before the player presses Listen"],
      ["drop-cancel", "two", "the handoff curtain cancels and speaks none of the engine's eligible lines"],
      ["speak-under-curtain", "two", "the handoff curtain cancels and speaks none of the engine's eligible lines"],
    ]) {
      let outcome;
      try { await runFlow(flow, "desktop", fault); outcome = {fault, flow, expectCheck, failedAsIntended: false, note: "the flow passed with the fault injected"}; }
      catch (error) { outcome = {fault, flow, expectCheck, failedCheck: error.check, error: error.message, failedAsIntended: error.check === expectCheck}; }
      report.controls.push(outcome);
      if (!outcome.failedAsIntended) failed = true;
      console.log(`${outcome.failedAsIntended ? "ok" : "not ok"} - control ${fault}: ${outcome.failedAsIntended ? "failed as intended at" : "did not fail at"} "${expectCheck}"${outcome.failedCheck && !outcome.failedAsIntended ? ` (failed at "${outcome.failedCheck}")` : ""}`);
    }
  }
} finally {
  await browser.close();
  clearTimeout(watchdog);
  report.passed = !failed;
  await mkdir(out, {recursive: true});
  await writeFile(path.join(out, "report.json"), `${JSON.stringify(report, null, 2)}\n`);
  console.log(`${failed ? "FAIL" : "PASS"} - report ${path.relative(process.cwd(), path.join(out, "report.json"))}`);
}
process.exit(failed ? 1 : 0);
