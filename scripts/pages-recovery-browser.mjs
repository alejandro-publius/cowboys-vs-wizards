// Native Chrome, fresh profile and the same Camp controls used by browser-showdown-modes-check.mjs.
import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {once} from "node:events";
import {readFile} from "node:fs/promises";
import {createServer} from "node:http";
import path from "node:path";
import {setTimeout as delay} from "node:timers/promises";
import {SAVE_KEY} from "../src/game/showdown/campaign-store.js";
import {decodeSaveCode} from "../src/game/showdown/savecode.js";

// Chrome DevTools over its private stdio pipe. Requests and responses have NUL terminators.
function connect(child) {
  const pending = new Map();
  let next = 0, buffer = "", closed, pageError;
  const fail = error => {
    closed = error;
    for (const request of pending.values()) request.reject(error);
    pending.clear();
  };
  child.once("error", fail);
  child.once("exit", (code, signal) => fail(new Error(`Chrome exited (${signal ?? code})`)));
  child.stdio[3].on("error", fail);
  child.stdio[4].setEncoding("utf8").on("data", chunk => {
    buffer += chunk;
    let end;
    while ((end = buffer.indexOf("\0")) >= 0) {
      const msg = JSON.parse(buffer.slice(0, end));
      buffer = buffer.slice(end + 1);
      if (msg.method === "Runtime.exceptionThrown") pageError = new Error(msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text);
      const request = pending.get(msg.id);
      if (!request) continue;
      pending.delete(msg.id);
      if (msg.error) request.reject(new Error(msg.error.message));
      else request.resolve(msg.result);
    }
  });
  return async (method, params = {}, sessionId) => {
    if (closed || pageError) throw closed ?? pageError;
    const id = ++next;
    const result = new Promise((resolve, reject) => {
      pending.set(id, {resolve, reject});
      child.stdio[3].write(JSON.stringify({id, method, params, sessionId}) + "\0");
    });
    const timer = setTimeout(() => pending.get(id)?.reject(new Error(`Chrome timed out: ${method}`)), 20000);
    try { return await result; } finally { clearTimeout(timer); pending.delete(id); }
  };
}

export async function withCampBrowser(profile, run) {
  const base = "/cowboys-vs-wizards/";
  let tree, allowed;
  const server = createServer(async (req, res) => {
    try {
      const pathname = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
      res.setHeader("cache-control", "no-store");
      if (pathname === "/blank.html") { res.setHeader("content-type", "text/html"); return res.end("<title>Fresh profile</title>"); }
      const relative = pathname.slice(base.length);
      const file = relative.endsWith("/") ? relative + "index.html" : relative;
      if (!pathname.startsWith(base) || !allowed?.has(file)) { res.writeHead(404); return res.end(); }
      const types = {".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json"};
      res.setHeader("content-type", types[path.extname(file)] ?? "application/octet-stream");
      res.end(await readFile(path.join(tree, file)));
    } catch { res.writeHead(500); res.end(); }
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const origin = `http://127.0.0.1:${server.address().port}`;
  const executable = process.env.CHROME ?? process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
  const child = spawn(executable, ["--headless=new", "--remote-debugging-pipe", `--user-data-dir=${profile}`,
    "--no-first-run", "--no-default-browser-check", "--mute-audio", "about:blank"], {stdio: ["ignore", "ignore", "inherit", "pipe", "pipe"]});
  const exited = once(child, "close");
  const cdp = connect(child);
  try {
    const {targetId} = await cdp("Target.createTarget", {url: "about:blank"});
    const {sessionId} = await cdp("Target.attachToTarget", {targetId, flatten: true});
    const send = (method, params) => cdp(method, params, sessionId);
    await send("Runtime.enable");
    await send("Page.enable");
    const evaluate = async expression => {
      const r = await send("Runtime.evaluate", {expression, returnByValue: true, awaitPromise: true});
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
      return r.result.value;
    };
    const waitFor = async expression => {
      const end = Date.now() + 15000;
      while (Date.now() < end) {
        try {
          if (await evaluate(expression)) return;
        } catch (error) {
          if (!/execution context was destroyed|cannot find context with specified id/i.test(error.message)) throw error;
        }
        await delay(50);
      }
      throw new Error(`Camp timed out waiting for ${expression}`);
    };
    const click = async selector => {
      const el = `document.querySelector(${JSON.stringify(selector)})`;
      await waitFor(`${el}?.checkVisibility() && !${el}.disabled`);
      await evaluate(`${el}.click()`);
    };
    const game = origin + base + "graybox/";
    await run({
      async seed(entries) {
        await send("Page.navigate", {url: origin + "/blank.html"});
        await waitFor("location.pathname === '/blank.html' && document.readyState === 'complete'");
        await evaluate(`localStorage.clear(); for (const [k,v] of ${JSON.stringify(Object.entries(entries))}) localStorage.setItem(k,v)`);
      },
      async load(dir, manifest) {
        tree = dir;
        allowed = new Set(manifest.files.map(f => f.path));
        const before = await evaluate("performance.timeOrigin");
        if (await evaluate(`location.href === ${JSON.stringify(game)}`)) await send("Page.reload", {ignoreCache: true});
        else await send("Page.navigate", {url: game});
        await waitFor(`performance.timeOrigin !== ${before} && location.href === ${JSON.stringify(game)} && document.readyState === 'complete' && document.querySelector('#menu-play')`);
        await click("#menu-play");
        await waitFor("document.querySelector('#showdown-camp')?.checkVisibility() && document.querySelector('#camp-code')?.value");
        const label = await evaluate("document.querySelector('#camp-practice')?.dataset.build");
        assert.ok([manifest.commit.slice(0, 12), manifest.commit.slice(0, 12) + "+local"].includes(label), `loaded Camp build ${label}; expected ${manifest.commit}`);
        const code = decodeSaveCode(await evaluate("document.querySelector('#camp-code').value"));
        assert.equal(code.ok, true, "Camp exported a readable save");
        assert.equal(await evaluate("document.querySelectorAll('#camp-trail button.won').length"), code.save.wins, "Trail wins on the board");
        return {save: code.save, storage: await evaluate("Object.fromEntries(Object.entries(localStorage))")};
      },
      async editDeck() {
        const before = await evaluate(`localStorage.getItem(${JSON.stringify(SAVE_KEY)})`);
        await click("#camp-build");
        await click('[data-zone="deck"][data-type="cowboy-sheriff"][data-by="-1"]');
        await click('[data-zone="deck"][data-type="cowboy-billy"][data-by="1"]');
        await click('[data-zone="side"][data-type="cowboy-sheriff"][data-by="1"]');
        await click("#builder-save");
        await waitFor(`localStorage.getItem(${JSON.stringify(SAVE_KEY)}) !== ${JSON.stringify(before)}`);
      },
    });
  } finally {
    server.close();
    child.kill("SIGTERM");
    const timer = setTimeout(() => child.kill("SIGKILL"), 4000);
    try { await exited; } finally { clearTimeout(timer); }
  }
}
