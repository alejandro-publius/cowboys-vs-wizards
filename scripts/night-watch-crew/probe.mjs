// KNA-05 / KNA-06 worker case: does Boot Hill repeat its turn announcement when a target pick is cancelled?
//
// Builds the graybox of one commit from a `git archive` snapshot (no checkout, no working-tree files),
// opens ?practice=0 in headless Chrome and plays with real CDP mouse presses at each control's centre,
// only after checking the control is shown, enabled and topmost there. The harness never calls page code.
//
//   1. turn 1: click the first playable hand card, then End turn
//   2. at the next "your turn": click the first Cowboy troop that can act (opens its target pick)
//   3. watch #sd-status (role=status) and #sd-feedback (aria-live) with a MutationObserver, click Cancel
//
// Observed: mutation records in each live region during Cancel and their text before and after.
// repeatsTurnAnnouncement = the status region was rewritten while its text stayed the same. That is a
// DOM-level proxy for a repeated polite announcement; no screen reader is run or observed.
import {execFileSync, spawn} from "node:child_process";
import {existsSync} from "node:fs";
import {mkdtemp, readFile, rm, symlink} from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import {pathToFileURL} from "node:url";
import {sha256} from "./receipts.mjs";

const CHROME = process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const BUILT = "dist/cowboys-vs-wizards-board-duel.html";

export async function buildRevision(repo, commit, nodeModules) {
  const dir = await mkdtemp(path.join(os.tmpdir(), `nw-crew-${commit.slice(0, 8)}-`));
  const tar = execFileSync("git", ["-C", repo, "archive", "--format=tar", commit], {maxBuffer: 1 << 30});
  execFileSync("tar", ["-x", "-C", dir], {input: tar});
  if (!existsSync(nodeModules)) throw new Error(`node_modules not found at ${nodeModules}; run npm ci in the checkout`);
  await symlink(nodeModules, path.join(dir, "node_modules"));
  const log = execFileSync(process.execPath, ["scripts/build-graybox.mjs"], {cwd: dir, encoding: "utf8", timeout: 60000}).trim();
  const html = await readFile(path.join(dir, BUILT));
  return {dir, file: path.join(dir, BUILT), sha256: sha256(html), bytes: html.length, log: log.split("\n").at(-1)};
}

const OPEN_TIMEOUT_MS = 15000;
const REQUEST_TIMEOUT_MS = 30000;

async function launch() {
  const profile = await mkdtemp(path.join(os.tmpdir(), "nw-crew-chrome-"));
  let child = null;
  const exitWatchers = new Set();
  const stop = async () => {
    if (child && child.exitCode === null && child.signalCode === null) {
      const done = new Promise((r) => child.once("exit", r));
      child.kill("SIGTERM");
      await Promise.race([done, sleep(5000)]);
      if (child.exitCode === null && child.signalCode === null) child.kill("SIGKILL");
    }
    await rm(profile, {recursive: true, force: true, maxRetries: 5});
  };
  try {
    child = spawn(CHROME, ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--no-first-run",
      "--no-default-browser-check", "--mute-audio", "--allow-file-access-from-files", "--disable-background-timer-throttling",
      "--disable-renderer-backgrounding", "--window-size=1280,900", "about:blank"], {stdio: ["ignore", "ignore", "pipe"]});
    child.once("exit", (code, signal) => { for (const fn of exitWatchers) fn(code, signal); });
    let stderr = "";
    const url = await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("no DevTools URL from Chrome in 30 s")), 30000);
      child.stderr.on("data", (c) => { stderr += c; const m = stderr.match(/DevTools listening on (ws:\/\/\S+)/); if (m) { clearTimeout(timer); resolve(m[1]); } });
      child.once("error", (error) => { clearTimeout(timer); reject(new Error(`Chrome failed to start: ${error.message}`)); });
      child.once("exit", (code, signal) => { clearTimeout(timer); reject(new Error(`Chrome exited with ${code ?? signal}`)); });
    });
    const version = execFileSync(CHROME, ["--version"], {encoding: "utf8", timeout: 15000}).trim();
    return {url, version, close: stop,
      // Calls fn(code, signal) if Chrome exits; immediately if it already has.
      onExit(fn) {
        if (child.exitCode !== null || child.signalCode !== null) fn(child.exitCode, child.signalCode);
        else exitWatchers.add(fn);
      }};
  } catch (error) {
    await stop();
    throw error;
  }
}

// Every request settles: with its result, its protocol error, a named rejection when the browser or the
// DevTools connection ends first, or a named timeout. Nothing is left pending for the event loop to drop.
function connect(url) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url);
    const waiting = new Map();
    let next = 0, opened = false, ended = null;
    const settle = (id) => { const entry = waiting.get(id); if (entry) { waiting.delete(id); clearTimeout(entry.timer); } return entry; };
    const end = (reason) => {
      if (ended) return;
      ended = reason;
      clearTimeout(openTimer);
      if (!opened) reject(new Error(`DevTools connection failed: ${reason}`));
      for (const id of [...waiting.keys()]) { const entry = settle(id); entry.reject(new Error(`${entry.method}: ${reason}`)); }
      try { ws.close(); } catch {}
    };
    const openTimer = setTimeout(() => end(`DevTools WebSocket did not open in ${OPEN_TIMEOUT_MS / 1000} s`), OPEN_TIMEOUT_MS);
    ws.addEventListener("message", ({data}) => {
      let m;
      try { m = JSON.parse(data); } catch { return; }
      const entry = m.id !== undefined && settle(m.id);
      if (!entry) return;
      m.error ? entry.reject(new Error(`${entry.method}: ${m.error.message}`)) : entry.resolve(m.result);
    });
    ws.addEventListener("error", () => end("DevTools WebSocket error"));
    ws.addEventListener("close", ({code}) => end(`DevTools connection closed (code ${code})`));
    ws.addEventListener("open", () => {
      if (ended) return;
      opened = true;
      clearTimeout(openTimer);
      resolve({
        send(method, params = {}, sessionId) {
          if (ended) return Promise.reject(new Error(`${method}: ${ended}`));
          const id = ++next;
          return new Promise((ok, fail) => {
            const timer = setTimeout(() => { if (settle(id)) fail(new Error(`${method}: no DevTools reply in ${REQUEST_TIMEOUT_MS / 1000} s`)); }, REQUEST_TIMEOUT_MS);
            waiting.set(id, {resolve: ok, reject: fail, method, timer});
            try { ws.send(JSON.stringify({id, method, params, ...(sessionId ? {sessionId} : {})})); }
            catch (error) { settle(id); fail(new Error(`${method}: ${error.message}`)); }
          });
        },
        // Rejects pending and later requests with a named reason (for example, the browser exited).
        abort: (reason) => end(reason),
        close: () => end("DevTools connection closed by the harness"),
      });
    });
  });
}

// The first shown, enabled, topmost match for selector, scrolled to the centre; null if none.
const LOCATE = (selector) => `(() => {
  for (const el of document.querySelectorAll(${JSON.stringify(selector)})) {
    if (el.disabled || el.hidden || !el.getClientRects().length) continue;
    el.scrollIntoView({block: "center", inline: "center"});
    const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    const top = document.elementFromPoint(x, y);
    if (top && (top === el || el.contains(top))) return {x, y, id: el.id || el.dataset.card || el.dataset.own || ""};
  }
  return null;
})()`;

const ARM = `(() => {
  const regions = {status: document.getElementById("sd-status"), feedback: document.getElementById("sd-feedback")};
  const counts = {status: 0, feedback: 0};
  window.__nwCrew = {counts, observers: Object.entries(regions).map(([name, node]) => {
    const o = new MutationObserver((records) => { counts[name] += records.length; });
    o.observe(node, {childList: true, characterData: true, subtree: true});
    return o;
  })};
  return true;
})()`;

const READ = `(() => ({
  status: document.getElementById("sd-status").textContent,
  feedback: document.getElementById("sd-feedback").textContent,
  prompt: document.getElementById("sd-prompt").textContent,
  cancelHidden: document.getElementById("sd-cancel").hidden,
  logLines: [...document.querySelectorAll("#sd-log li")].map((li) => li.textContent),
}))()`;

export async function runCase(htmlFile, route, {timeoutMs = 20000} = {}) {
  const chrome = await launch();
  let cdp = null;
  const steps = [];
  try {
    cdp = await connect(chrome.url);
    chrome.onExit((code, signal) => cdp.abort(`Chrome exited with ${code ?? signal}`));
    const {targetId} = await cdp.send("Target.createTarget", {url: "about:blank"});
    const {sessionId} = await cdp.send("Target.attachToTarget", {targetId, flatten: true});
    const evaluate = async (expression) => {
      const {result, exceptionDetails} = await cdp.send("Runtime.evaluate", {expression, returnByValue: true, awaitPromise: true}, sessionId);
      if (exceptionDetails) throw new Error(`page: ${exceptionDetails.exception?.description ?? exceptionDetails.text}`);
      return result.value;
    };
    const until = async (expression, what) => {
      const end = Date.now() + timeoutMs;
      for (;;) {
        const value = await evaluate(expression);
        if (value) return value;
        if (Date.now() > end) throw new Error(`timed out waiting for ${what}`);
        await sleep(100);
      }
    };
    const click = async (selector, what) => {
      const at = await until(LOCATE(selector), `${what} to be clickable`);
      for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) {
        await cdp.send("Input.dispatchMouseEvent", {type, x: at.x, y: at.y, button: type === "mouseMoved" ? "none" : "left", clickCount: 1}, sessionId);
      }
      steps.push({click: what, target: at.id});
      return at;
    };
    await cdp.send("Page.navigate", {url: pathToFileURL(htmlFile).href + route}, sessionId);
    const statusIs = (re) => `(() => { const s = document.getElementById("sd-status"); return !!s && !document.getElementById("showdown").hidden && ${re}.test(s.textContent) && s.textContent; })()`;
    const opening = await until(statusIs(String(/Boot Hill · turn 1 · your turn$/)), "Boot Hill turn 1");
    steps.push({saw: opening});
    await click("#sd-hand button", "first playable hand card");
    await click("#sd-end", "End turn");
    const turn = await until(statusIs(String(/Boot Hill · turn ([2-9]|\d\d+) · your turn$/)), "the Cowboys' next turn");
    steps.push({saw: turn});
    await click("#sd-board [data-own]", "first Cowboy troop that can act");
    await until(`!document.getElementById("sd-cancel").hidden`, "the Cancel button");
    const before = await evaluate(READ);
    await evaluate(ARM);
    await click("#sd-cancel", "Cancel");
    await until(`document.getElementById("sd-cancel").hidden`, "Cancel to close the pick");
    // Let any follow-up render settle: two animation frames, then a short pause.
    await evaluate(`new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 250))))`);
    const counts = await evaluate(`(() => { window.__nwCrew.observers.forEach((o) => o.disconnect()); return window.__nwCrew.counts; })()`);
    const after = await evaluate(READ);
    return {
      chrome: chrome.version,
      steps,
      boardLogSha256: sha256(before.logLines.join("\n")),
      statusBefore: before.status, statusAfter: after.status, statusMutations: counts.status,
      feedbackBefore: before.feedback, feedbackAfter: after.feedback, feedbackMutations: counts.feedback,
      promptBefore: before.prompt, promptAfter: after.prompt, cancelHiddenAfter: after.cancelHidden,
      repeatsTurnAnnouncement: counts.status > 0 && before.status === after.status,
    };
  } finally {
    cdp?.close();
    await chrome.close();
  }
}
