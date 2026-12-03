// Serves a staged Pages tree (node scripts/stage-pages.mjs --commit <sha>) over local HTTP under the
// project path, /cowboys-vs-wizards/, and checks it the way the deployed site is used.
//   node scripts/check-pages-tree.mjs [--dir dist/web] [--commit <40 hex>] [--browser | --replay-only] [--out-dir PATH]
// --replay-only checks just the inspector, including browser/CLI parity.
// --arc-screenshots checks the illustrated gallery and saves the requested views as PNGs.
// Without either browser option (Node only, no Chrome):
//   - build.json, /index.html and the /3d/ alias pass scripts/verify-build-identity.mjs, which
//     hashes the served bytes; with --commit the manifest must name that commit
//   - the tree holds exactly index.html, build.json, graybox/index.html, showdown/index.html,
//     3d/index.html, replay/index.html, showdown-trailer.mp4, the kit downloads and checksums,
//     the One Point player and its assets, the credited battlefield music,
//     and the six Boot Hill Poker browser files under poker/ (index.html with inline
//     CSS, app.js, controls.js, render.js, engine.js and the shared RNG): no other script file, model, image, video or
//     wasm, nothing from the retired 3D lane build, and no poker CLI or tests
//   - the root and /3d/ carry illustrated Showdown; /graybox/ remains lightweight
//   - no page carries the retired lane game
//   - /showdown/ is served
//   - /poker/ (the experimental second game) is served under the project path, byte for byte from
//     experiments/boot-hill-poker/, with no root-absolute links; every script, stylesheet and module
//     import reachable from poker/index.html resolves inside poker/ and is served, and that import
//     graph is exactly the six staged files; the root carries the saloon link
// --browser, native headless Chrome with a fresh profile:
//   - the 30-card index, both Wanted papers, a free scouting win, paid fifth captures and saved deck replacements
//   - the title fits desktop, portrait and short landscape. Play opens Campaign and Boot Hill
//   - the Outrider replay routes open the same playable Bone Fence board, with its
//     "Choose the Outrider" instruction drawn on the first screen (not only screen-reader text)
//   - at 375 x 740 a pointer reaches Ride, Continue to Boot Hill and Boot Hill on the first screen,
//     and Boot Hill's own lesson goes back to screen-reader text
//   - at 740 x 375 (short landscape) Continue to Boot Hill is pressed where the screen shows it: by pointer after
//     the Ride at scroll 0, by Tab and Enter after the Fight; Boot Hill keeps its control row and takes a card
//   - Camp on / opens the Trail; Play on /graybox/ opens the Camp
//   - two players on /: the trap, Raise and cover choices are drawn on the table before the click and described at
//     keyboard focus; seed 5 covers both seats, a cover-only troop at 375 px and an attack on a covered troop
//   - single duels (two players, and Boot Hill at 375 px) draw no best-of-three tally; the tally itself is checked by
//     MODES=bo3,hotseat scripts/browser-showdown-modes-check.mjs on the illustrated build
//   - /showdown/: the reference forecasts Last Stand before the attack and resolves both defeats
//   - the Camp Saloon on / and /3d/ opens Poker. Embedded tables return to the book, and the
//     standalone poker/ page loads all six files and paints the BBS screen.
//   - Saloon home, Billy and Forge at 375×667, 740×375 and 1440×900: short opening copy, docked book
//     replay and two playable outcomes, reached by pointer at their displayed coordinates
//   - /?saloon=review opens the Saloon home with the recorded shift ready at Billy's proposal in the Journal.
//     Playback stays offline, Replay from start hides the decision, and Back retraces the path to Camp.
//   - Chrome exposes the named challenge, Outrider controls, Saloon dialog and balance evidence in its accessibility tree
//   No page error, failed request or HTTP error is allowed anywhere.
import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {createHash} from "node:crypto";
import {mkdir, mkdtemp, readFile, readdir, rm, writeFile} from "node:fs/promises";
import {createServer} from "node:http";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {verifyLive} from "./verify-build-identity.mjs";
import {checkCharacterBook, checkLandscapeBookNotes} from "./check-character-book.mjs";
import {checkShowdownLeaderboard} from "./check-showdown-leaderboard.mjs";
import {checkTitleArt} from "./check-title-art.mjs";
import {checkWantedCollection} from "./check-wanted-collection.mjs";
import {checkReplayInspector} from "../apps/replay-inspector/browser-check.mjs";
import {shuffleDeck, newDeal} from "../experiments/boot-hill-poker/engine.js";
import {SAVE_KEY} from "../src/game/showdown/campaign-store.js";
import {newSave, settle} from "../src/game/showdown/progress.js";
import battlefieldTracks from "../assets/audio/battlefields/tracks.json" with {type: "json"};

const BASE_PATH = "/cowboys-vs-wizards/";
const POKER_FILES = ["app.js", "controls.js", "engine.js", "frontier-kit/seeded-rng.js", "index.html", "render.js"];
const CHROME = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const root = fileURLToPath(new URL("../", import.meta.url));
const args = process.argv.slice(2);
const option = (name, fallback) => { const i = args.indexOf(name); return i < 0 ? fallback : args[i + 1]; };
const dir = path.resolve(root, option("--dir", "dist/web"));
const commit = option("--commit");
const browser = args.includes("--browser");
const arc = option("--arc");
if (args.includes("--arc") && (!browser || !/^[a-z][a-z0-9-]*$/.test(arc ?? ""))) {
  throw new Error("--arc requires --browser and a valid arc ID");
}
const replayOnly = args.includes("--replay-only");
const leaderboardOnly = args.includes("--leaderboard-only");
const arcScreenshots = args.includes("--arc-screenshots");
const outDir = path.resolve(root, option("--out-dir", arcScreenshots ? ".artifacts/update-arc-screenshots"
  : replayOnly ? ".artifacts/replay-inspector" : ".artifacts/pages-tree"));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const types = {".html": "text/html; charset=utf-8", ".js": "text/javascript", ".json": "application/json", ".glb": "model/gltf-binary",
  ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".mp4": "video/mp4", ".mp3": "audio/mpeg", ".css": "text/css",
  ".vtt": "text/vtt", ".woff2": "font/woff2", ".pdf": "application/pdf", ".md": "text/plain; charset=utf-8"};
const report = {dir: path.relative(root, dir), basePath: BASE_PATH, checks: [], errors: []};
const check = (name, detail) => { report.checks.push({name, ...(detail === undefined ? {} : {detail})}); console.log(`ok - ${name}`); };

// A static server like GitHub Pages: only BASE_PATH, directory URLs serve index.html, a directory
// without the trailing slash redirects, nothing outside the tree is readable.
const server = createServer(async (request, response) => {
  const url = new URL(request.url, "http://localhost");
  let rel = decodeURIComponent(url.pathname);
  if (!rel.startsWith(BASE_PATH)) { response.statusCode = 404; return response.end("outside the site"); }
  rel = rel.slice(BASE_PATH.length);
  const file = path.resolve(dir, rel.endsWith("/") || rel === "" ? rel + "index.html" : rel);
  if (!file.startsWith(dir + path.sep)) { response.statusCode = 403; return response.end(); }
  try {
    const body = await readFile(file);
    response.setHeader("content-type", types[path.extname(file)] ?? "application/octet-stream");
    if (file.endsWith(".mp4")) {
      response.setHeader("accept-ranges", "bytes");
      const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.range ?? "");
      if (range && (range[1] || range[2])) {
        const start = range[1] ? Number(range[1]) : Math.max(0, body.length - Number(range[2]));
        const end = range[1] && range[2] ? Math.min(body.length - 1, Number(range[2])) : body.length - 1;
        if (start > end) {
          response.writeHead(416, {"content-range": `bytes */${body.length}`});
          return response.end();
        }
        response.writeHead(206, {"content-range": `bytes ${start}-${end}/${body.length}`, "content-length": end - start + 1});
        return response.end(body.subarray(start, end + 1));
      }
    }
    response.end(body);
  } catch (error) {
    if (error.code === "EISDIR") { response.statusCode = 301; response.setHeader("location", url.pathname + "/"); return response.end(); }
    response.statusCode = 404; response.end("not found");
  }
});
await new Promise((done) => server.listen(0, "127.0.0.1", done));
const site = `http://127.0.0.1:${server.address().port}${BASE_PATH}`;
report.site = site;
const get = async (rel, redirect = "follow") => { const r = await fetch(site + rel, {redirect, signal: AbortSignal.timeout(20000)}); return {status: r.status, location: r.headers.get("location"), bytes: Buffer.from(await r.arrayBuffer())}; };
let failed = null;

try {
  if (!arcScreenshots && !leaderboardOnly) {
    const replay = await get("replay/");
    assert.equal(replay.status, 200, "/replay/ is served under the project path");
    assert.match(replay.bytes.toString("utf8"), /<main id="replay-inspector">/);
    check("/replay/ serves the Replay Inspector");
    if (!replayOnly) await checkStagedTree();
  }
  if (browser || replayOnly || leaderboardOnly || arcScreenshots) await browserChecks();
} catch (error) {
  failed = error;
  report.failure = error.stack ?? String(error);
} finally {
  await new Promise((done) => {
    server.close(done);
    server.closeAllConnections();
  });
}
await mkdir(outDir, {recursive: true});
await writeFile(path.join(outDir, "pages-tree.json"), JSON.stringify(report, null, 2) + "\n");
if (failed) { console.error(failed); process.exit(1); }
console.log(`Pages tree checks passed (${report.checks.length}); report ${path.relative(root, path.join(outDir, "pages-tree.json"))}`);

async function checkStagedTree() {
  // Release identity of the illustrated root and its alias.
  const rootHtml = await get("");
  assert.equal(rootHtml.status, 200, "root index.html");
  const digest = createHash("sha256").update(rootHtml.bytes).digest("hex");
  const manifest = JSON.parse((await get("build.json")).bytes);
  if (commit) assert.equal(manifest.commit, commit, "build.json commit");
  await verifyLive({url: site, commit: manifest.commit, htmlSha256: digest, aliases: ["3d/"], attempts: 1, log() {}});
  check("build.json names the illustrated root; /3d/ serves the same bytes", {commit: manifest.commit, indexHtmlSha256: digest});
  assert.equal((await get("graybox", "manual")).location, `${BASE_PATH}graybox/`, "/graybox redirects to /graybox/");
  const rootText = rootHtml.bytes.toString("utf8");
  assert.match(rootText, /WebGLRenderer/, "root embeds Showdown's diorama");
  assert.match(rootText, /data-showdown-retro/, "root embeds the retro title and Play flow");
  const graybox = await get("graybox/");
  assert.equal(graybox.status, 200);
  const grayboxText = graybox.bytes.toString("utf8");
  assert.match(grayboxText, /id="menu-play"/);
  assert.doesNotMatch(grayboxText, /WebGLRenderer/);
  check("/ and /3d/ use the diorama; /graybox/ gives a lightweight Camp entry");

  const entries = await readdir(dir, {recursive: true, withFileTypes: true});
  const files = entries.filter((e) => e.isFile()).map((e) => path.relative(dir, path.join(e.parentPath, e.name)).split(path.sep).join("/")).sort();
  const recordings = Object.values(battlefieldTracks).flat().flatMap(track => track.loop ? [track.id, track.loop] : [track.id]);
  const music = ["CREDITS.txt", "tracks.json", ...recordings.map(id => id + ".mp3")];
  const onePoint = "docs/submission/one-point/";
  const playerFiles = ["index.html", "One_Point_Landscape.mp4", "One_Point_Portrait.mp4", "One_Point_Landscape.webp",
    "One_Point_Portrait.webp", "One_Point.en.vtt", "One_Point_Prompt.pdf", "One_Point_Prompt.md"].map(name => onePoint + name);
  playerFiles.push("assets/fonts/mek-sans/MEKSans-Regular.woff2");
  assert.deepEqual(files, ["3d/index.html", "build.json", "graybox/index.html", "index.html",
    ...music.map(name => `music/${name}`), ...playerFiles, ...POKER_FILES.map((name) => `poker/${name}`),
    "kit/frontier-kit.tgz", "kit/switchyard-draft.tgz", "kit/SHA256SUMS",
    "playtests/arcs/index.html", "replay/index.html", "showdown-trailer.mp4", "showdown/index.html", "trailer/index.html", "trailer/english.vtt"].sort(), "staged files");
  const arcPlaytest = await get("playtests/arcs/");
  assert.equal(arcPlaytest.status, 200);
  const arcDigest = createHash("sha256").update(arcPlaytest.bytes).digest("hex");
  assert.equal(arcDigest, "73973c56a3de25272af5db3b8cfc5440978c4b933c25cdf5c61f3ebca456d93b");
  check("the standalone three-arc playtest matches its source build and GitHub artifact");
  const checksumLines = [];
  for (const name of ["frontier-kit.tgz", "switchyard-draft.tgz"]) {
    const response = await get(`kit/${name}`);
    assert.equal(response.status, 200, `kit/${name}`);
    const sha = createHash("sha256").update(response.bytes).digest("hex");
    checksumLines.push(`${sha}  ${name}`);
  }
  const sums = await get("kit/SHA256SUMS");
  assert.equal(sums.status, 200);
  assert.equal(sums.bytes.toString("utf8"), checksumLines.join("\n") + "\n");
  check("both Frontier Kit downloads match the published SHA-256 checksums");
  for (const name of music) {
    const served = await get(`music/${name}`);
    assert.equal(served.status, 200);
    assert.ok(served.bytes.equals(await readFile(path.join(root, "assets/audio/battlefields", name))), name);
    if (name.endsWith(".mp3")) assert.ok(!rootText.includes(served.bytes.subarray(0, 90).toString("base64")), name + " stays external");
  }
  check("the battlefield recordings and credits are served separately from the illustrated game");
  const trailer = await get("showdown-trailer.mp4");
  assert.equal(trailer.status, 200);
  assert.ok(trailer.bytes.equals(await readFile(path.join(root, "docs/media/showdown-trailer.mp4"))), "the served trailer matches the master");
  assert.equal(trailer.bytes.toString("ascii", 4, 8), "ftyp", "MP4 container");
  const tail = await fetch(site + "showdown-trailer.mp4", {headers: {Range: "bytes=-16"}, signal: AbortSignal.timeout(20000)});
  assert.equal(tail.status, 206);
  assert.equal(tail.headers.get("content-range"), `bytes ${trailer.bytes.length - 16}-${trailer.bytes.length - 1}/${trailer.bytes.length}`);
  assert.deepEqual(Buffer.from(await tail.arrayBuffer()), trailer.bytes.subarray(-16));
  const trailerPlayer = await get("trailer/");
  assert.equal(trailerPlayer.status, 200);
  assert.ok(trailerPlayer.bytes.equals(await readFile(path.join(root, "docs/submission/trailer/index.html"))));
  const captions = await get("trailer/english.vtt");
  assert.equal(captions.status, 200);
  const webVtt = captions.bytes.toString("utf8");
  assert.ok(webVtt.startsWith("WEBVTT\n\n"));
  const srt = await readFile(path.join(root, "docs/submission/night-shift-demo.en.srt"), "utf8");
  // The browser format differs only in its header and the fractional-second separator in cue times.
  const cueTimes = /^(\d{2}:\d{2}:\d{2})\.(\d{3}) --> (\d{2}:\d{2}:\d{2})\.(\d{3})/gm;
  const timingCount = srt.split("\n").filter(line => line.includes(" --> ")).length;
  assert.ok(timingCount > 0);
  assert.equal([...webVtt.matchAll(cueTimes)].length, timingCount, "all caption timings are browser-readable");
  assert.equal(webVtt.slice("WEBVTT\n\n".length).replace(cueTimes, "$1,$2 --> $3,$4"), srt);
  check("the judge player serves the original film with its English captions");
  for (const file of playerFiles) {
    const served = await get(file === onePoint + "index.html" ? onePoint : file);
    assert.equal(served.status, 200, file);
    assert.ok(served.bytes.equals(await readFile(path.join(root, file))), file + " matches its source");
  }
  check("the One Point review URL serves the player, both edits, posters, English captions, font and prompt files");
  assert.equal((await get("3d", "manual")).location, `${BASE_PATH}3d/`, "/3d redirects to /3d/");
  const showdown = await get("showdown/");
  assert.equal(showdown.status, 200);
  const pages = [["", rootText], ["graybox/", grayboxText], ["showdown/", showdown.bytes.toString("utf8")]];
  const descriptions = new Set();
  for (const [route, html] of pages) {
    assert.doesNotMatch(html, /chunks\/lanes-|id="arena"|id="menu-lanes"|id="earlier-build"|<script id="models"|rapier_wasm|rapier3d/, `${route} has no retired lane engine`);
    const head = html.slice(0, html.indexOf("</head>"));
    const url = `https://alejandro-publius.github.io/cowboys-vs-wizards/${route}`;
    const description = head.match(/<meta name="description" content="([^"]+)"/)?.[1];
    assert.ok(description && head.includes(`property="og:description" content="${description}"`), `${route} describes the page and its preview`);
    descriptions.add(description);
    assert.ok(head.includes(`rel="canonical" href="${url}"`) && head.includes(`property="og:url" content="${url}"`));
    assert.match(head, /property="og:title" content="[^"]+"/);
    assert.match(head, /property="og:image" content="https:\/\/[^"]+\.png"/);
    assert.match(head, /property="og:image:alt" content="[^"]+"/);
    assert.ok(head.includes('name="twitter:card" content="summary_large_image"'));
  }
  assert.equal(descriptions.size, pages.length, "the three playable pages have distinct descriptions");
  check("the four game pages contain Showdown and the staged files match the allowlist", {files});
  check("the published game pages expose their own canonical URLs, descriptions and screenshot previews before JavaScript runs");

  // Boot Hill Poker, the experimental second game, staged as its six browser files.
  assert.equal((await get("poker", "manual")).location, `${BASE_PATH}poker/`, "/poker redirects to /poker/");
  for (const name of POKER_FILES) {
    const served = await get(`poker/${name}`);
    assert.equal(served.status, 200, `poker/${name} is served under ${BASE_PATH}`);
    const sourceDir = name.startsWith("frontier-kit/") ? "src/game" : "experiments/boot-hill-poker";
    assert.ok(served.bytes.equals(await readFile(path.join(root, sourceDir, name))), `poker/${name} matches its source`);
  }
  const pokerText = (await get("poker/")).bytes.toString("utf8");
  assert.doesNotMatch(pokerText, /\b(?:src|href)\s*=\s*["']\/(?!\/)/, "poker/ uses no root-absolute links, so it works under the project path");
  assert.doesNotMatch(pokerText, /<link\b[^>]*\bstylesheet\b/i, "poker/ keeps its CSS inline");
  const graph = await pokerImportGraph(pokerText);
  assert.deepEqual(graph, POKER_FILES, "the poker/ runtime import graph is exactly the staged files");
  assert.match(rootText, /outpost-poker-link/, "the illustrated root carries the saloon's poker link");
  check("/poker/ serves the experimental Boot Hill Poker files under the project path; every runtime import resolves", {graph});
}

// Follows poker/index.html's <script src> and <link href> and every static or dynamic module
// specifier in the served JavaScript, resolved the way the browser resolves them under BASE_PATH.
// Each must be relative, stay inside poker/ and return 200. Returns the reached files, sorted.
async function pokerImportGraph(html) {
  const pokerBase = `${site}poker/`;
  const importMap = JSON.parse(html.match(/<script type="importmap">([\s\S]*?)<\/script>/)?.[1] ?? "{}");
  const aliases = new Map(Object.entries(importMap.imports ?? {}).map(([from, to]) => [new URL(from, pokerBase).href, new URL(to, pokerBase)]));
  const reached = new Set(["index.html"]);
  const queue = [];
  const follow = (spec, from) => {
    assert.match(spec, /^\.{1,2}\//, `${from} references ${spec} relatively, so it works in a nested project`);
    const resolved = new URL(spec, pokerBase + from);
    const url = aliases.get(resolved.href) ?? resolved;
    assert.ok(url.href.startsWith(pokerBase) && !url.search && !url.hash, `${from} -> ${spec} stays inside poker/`);
    const rel = url.href.slice(pokerBase.length);
    if (!reached.has(rel)) { reached.add(rel); queue.push(rel); }
  };
  for (const [, spec] of html.matchAll(/<(?:script|link)\b[^>]*\b(?:src|href)\s*=\s*["']([^"']+)["']/gi)) follow(spec, "index.html");
  while (queue.length) {
    const rel = queue.shift();
    const served = await get(`poker/${rel}`);
    assert.equal(served.status, 200, `poker/${rel} is served under ${BASE_PATH}`);
    if (!rel.endsWith(".js")) continue;
    const source = served.bytes.toString("utf8");
    for (const [, spec] of source.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*)["']([^"']+)["']/g)) follow(spec, rel);
  }
  return [...reached].sort();
}

async function browserChecks() {
  const profile = await mkdtemp("/tmp/kiro-pages-chrome-");
  const child = spawn(CHROME, ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--no-first-run",
    "--no-default-browser-check", "--mute-audio", "--hide-scrollbars", "--window-size=1440,900", "about:blank"], {stdio: ["ignore", "ignore", "pipe"]});
  let stderr = "", cdp;
  try {
    const ws = await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`no DevTools URL from Chrome in 30 s:\n${stderr}`)), 30000);
      child.stderr.on("data", (chunk) => { stderr += chunk; const m = stderr.match(/DevTools listening on (ws:\/\/\S+)/); if (m) { clearTimeout(timer); resolve(m[1]); } });
      child.once("exit", (code) => { clearTimeout(timer); reject(new Error(`Chrome exited with ${code}`)); });
    });
    cdp = await connect(ws);
    const {targetId} = await cdp.send("Target.createTarget", {url: "about:blank"});
    const {sessionId} = await cdp.send("Target.attachToTarget", {targetId, flatten: true});
    const send = (method, params) => cdp.send(method, params, sessionId);
    const responses = [], requests = [];
    cdp.on(({method, params, sessionId: id}) => {
      if (id !== sessionId) return;
      if (method === "Network.requestWillBeSent") requests.push(params.request.url);
      if (method === "Runtime.exceptionThrown") report.errors.push(params.exceptionDetails.exception?.description ?? params.exceptionDetails.text);
      if (method === "Runtime.consoleAPICalled" && params.type === "error") report.errors.push(params.args.map((a) => a.value ?? a.description).join(" "));
      if (method === "Network.responseReceived") responses.push({url: params.response.url, status: params.response.status, type: params.type});
      if (method === "Network.loadingFailed" && !params.canceled) report.errors.push(`request failed: ${params.errorText} (${params.requestId})`);
    });
    await send("Page.enable"); await send("Runtime.enable"); await send("Network.enable");
    await send("Emulation.setDeviceMetricsOverride", {width: 1440, height: 900, deviceScaleFactor: 1, mobile: false});
    const evaluate = async (expression) => {
      const r = await send("Runtime.evaluate", {expression, returnByValue: true, awaitPromise: true});
      if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
      return r.result.value;
    };
    const wait = async (expression, ms = 20000) => {
      const stop = Date.now() + ms;
      while (Date.now() < stop) { if (await evaluate(expression)) return; await sleep(100); }
      throw Error(`Timed out: ${expression}`);
    };
    const hitPoint = (selector) => evaluate(`(()=>{const n=document.querySelector(${JSON.stringify(selector)});if(!n)throw Error('Missing: '+${JSON.stringify(selector)});
        n.scrollIntoView({block:'center'});const b=n.getBoundingClientRect();const x=b.x+b.width/2,y=b.y+b.height/2;
        if(!n.contains(document.elementFromPoint(x,y)))throw Error('Covered: '+${JSON.stringify(selector)});return{x,y};})()`);
    const click = async (selector) => {
      const p = await hitPoint(selector);
      for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", {type, button: "left", clickCount: 1, ...p});
    };
    const tap = async (selector) => {
      await send("Input.dispatchTouchEvent", {type: "touchStart", touchPoints: [await hitPoint(selector)]});
      await send("Input.dispatchTouchEvent", {type: "touchEnd", touchPoints: []});
    };
    const open = async (rel) => {
      await send("Page.navigate", {url: site + rel});
      await wait(`document.readyState==='complete'&&location.href===${JSON.stringify(site + rel)}`);
    };
    const press = async (key, keyCode) => {
      for (const type of ["keyDown", "keyUp"]) {
        const text = key === "Enter" && type === "keyDown" ? {text: "\r"} : {};
        await send("Input.dispatchKeyEvent", {type, key, code: key, windowsVirtualKeyCode: keyCode,
          nativeVirtualKeyCode: keyCode, ...text});
      }
    };
    const tabTo = async (selector) => {
      for (let tabs = 0; tabs < 45; tabs++) {
        if (await evaluate(`document.activeElement?.matches(${JSON.stringify(selector)})`)) return;
        await press("Tab", 9);
      }
      const focus = await evaluate(`document.activeElement?.id || document.activeElement?.tagName`);
      assert.fail(`Tab could not reach ${selector} (last focus: ${focus})`);
    };
    const activateByKey = async (selector) => {
      await tabTo(selector);
      await press("Enter", 13);
    };
    const shown = (id) => `!!document.getElementById('${id}')&&!document.getElementById('${id}').hidden`;
    await send("Accessibility.enable");
    await send("Emulation.setFocusEmulationEnabled", {enabled: true});
    const axTree = async () => (await send("Accessibility.getFullAXTree")).nodes.filter((node) => !node.ignored);
    const axProperty = (node, key) => node.properties?.find((p) => p.name === key)?.value?.value;
    const axNamed = (nodes, role, name, predicate = () => true) => nodes.some((node) =>
      node.role?.value === role && name.test(node.name?.value ?? "") && predicate(node));
    const enabled = (node) => axProperty(node, "disabled") !== true;
    const focused = (node) => enabled(node) && axProperty(node, "focused") === true;
    // Chromium's default favicon probe: a page without <link rel="icon"> (the experimental poker/ page) makes
    // Chrome request the origin-root /favicon.ico. On GitHub Pages that path belongs to the owner's root site,
    // outside BASE_PATH, so it is not a project asset. Only that exact URL with CDP type "Other" is exempt and
    // each exempt probe is kept in the report; every in-project error still fails.
    const faviconProbe = new URL("/favicon.ico", site).href;
    const isFaviconProbe = (r) => r.url === faviconProbe && r.type === "Other";
    const clean = () => {
      report.allowedFaviconProbes = responses.filter((r) => r.status >= 400 && isFaviconProbe(r));
      const bad = responses.filter((r) => r.status >= 400 && !isFaviconProbe(r));
      assert.deepEqual(bad, [], "no HTTP errors");
      assert.deepEqual(report.errors, [], "no page errors or failed requests");
    };

    const seen = (selector) => evaluate(`(() => { const n = document.querySelector(${JSON.stringify(selector)});
      if (!n?.checkVisibility({opacityProperty: true, visibilityProperty: true}) || n.matches(':disabled')) return null;
      const r = n.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2;
      let scrolled = false;
      for (let parent = n; parent; parent = parent.parentElement) scrolled ||= !!(parent.scrollLeft || parent.scrollTop);
      return {top: Math.round(r.top), bottom: Math.round(r.bottom), left: Math.round(r.left), right: Math.round(r.right), x, y, scrollY: Math.round(scrollY), scrolled,
        onScreen: r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth && n.contains(document.elementFromPoint(x, y))}; })()`);
    const pressSeen = async (selector) => {
      const at = await seen(selector);
      assert.ok(at?.onScreen, `${selector} is on screen and on top where it is pressed: ${JSON.stringify(at)}`);
      for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", {type, button: "left", clickCount: 1, x: at.x, y: at.y});
    };
    const visibleWithoutScroll = async (selector) => {
      const at = await seen(selector);
      return at?.onScreen && !at.scrolled;
    };
    const arcPosterUses = property => evaluate(`(() => {
      const art = document.querySelector('.ag-arc-poster .ag-arc-image');
      if (!art?.checkVisibility()) return false;
      const style = getComputedStyle(art);
      const painting = style.getPropertyValue(${JSON.stringify(property)}).trim();
      return painting.startsWith('url(') && style.backgroundImage === painting;
    })()`);

    if (arcScreenshots) {
      await mkdir(outDir, {recursive: true});
      const capture = async (name) => {
        const {data} = await send("Page.captureScreenshot", {format: "png"});
        await writeFile(path.join(outDir, name), Buffer.from(data, "base64"));
      };
      const frostcrown = '[data-arc="frostcrown-divide"]';
      for (const [width, height, name] of [
        [1440, 900, "Showdown_Update_Arcs_Desktop.png"],
        [375, 667, "Showdown_Update_Arcs_Portrait.png"],
        [740, 375, "Showdown_Update_Arcs_Landscape.png"],
      ]) {
        await send("Emulation.setDeviceMetricsOverride", {width, height, deviceScaleFactor: 1, mobile: false});
        await open("?gallery=arcs");
        await wait("document.querySelector('.sd-attack-gallery[open][data-panel=arcs]')?.checkVisibility()");
        await evaluate("document.fonts.ready.then(() => true)");
        for (const arc of ["sundown-mesa", "veiled-coast", "frostcrown-divide"]) {
          assert.ok(await visibleWithoutScroll(`[data-arc="${arc}"]`), `${width} x ${height}: ${arc} fits on the first screen`);
          const portraits = `Array.from(document.querySelectorAll('[data-arc="${arc}"] .arc-recruit-portrait'))`;
          await wait(`${portraits}.length === 4 && ${portraits}.every(image => image.complete && image.naturalWidth > 0)`);
        }
        await capture(name);
        for (const [motion, colors, poster] of [
          ["no-preference", "none", "--ag-sundown-loop"],
          ["reduce", "none", "--ag-arc-art"],
          ["no-preference", "active", "--ag-arc-art"],
          ["no-preference", "none", "--ag-sundown-loop"],
        ]) {
          await send("Emulation.setEmulatedMedia", {features: [
            {name: "prefers-reduced-motion", value: motion}, {name: "forced-colors", value: colors},
          ]});
          assert.ok(await arcPosterUses(poster), `${width} x ${height}: Sundown Mesa respects ${motion} motion and ${colors} forced colors`);
        }
        await send("Emulation.setEmulatedMedia", {features: []});
        if (width === 1440) {
          await pressSeen(frostcrown);
          assert.ok(await arcPosterUses("--ag-arc-art"), "Frostcrown keeps its own still illustration");
          await pressSeen(".ag-arc-preview-toggle");
          await wait("document.querySelector('#ag-arc-preview')?.checkVisibility()");
          await capture("Showdown_Frostcrown_Preview.png");
        }
        await pressSeen(".ag-arc-play");
        const guideImages = "Array.from(document.querySelectorAll('.acp[open] .acp-recruit img'))";
        await wait(`${guideImages}.length === 4 && ${guideImages}.every(image => image.alt && image.complete && image.naturalWidth > 0)`);
        await press("Escape", 27);
        await wait("!document.querySelector('.acp')?.open");
        clean();
        check(`${width} x ${height}: all twelve roster portraits fit and the selected recruit guide opens`);
      }
      return;
    }

    if (leaderboardOnly || (!replayOnly && !arc)) {
      await checkShowdownLeaderboard({open, click, press, evaluate, wait});
      clean();
      check("The Camp leaderboard ranks saved wins in both builds and restores keyboard focus");
      if (leaderboardOnly) return;
    }
    const replay = await checkReplayInspector({open, evaluate, wait, send, press, tabTo, activateByKey, axTree, requests});
    clean();
    check("Replay Inspector matches the Billy CLI on every move, the first divergence and both endings", replay);
    if (replayOnly) return;

    if (arc) {
      const world = `document.querySelector('#showdown:not([hidden]) #sd-field[data-battlefield="${arc}"] canvas.sd-world')?.width > 0`;
      for (const [width, height] of [[1440, 900], [390, 844]]) {
        await send("Emulation.setDeviceMetricsOverride", {width, height, deviceScaleFactor: 1, mobile: width < 600});
        await open(`?arc-preview=${arc}&seed=0`);
        await wait(shown("sd-curtain"));
        const opening = await evaluate("document.getElementById('sd-curtain-text').textContent");
        await activateByKey("#sd-ready");
        await wait(world);
        for (const side of ["cowboy", "wizard"]) {
          const slots = await evaluate(`document.querySelectorAll('#sd-board [data-slot^="${side}-"]').length`);
          assert.equal(slots, 3, `${side} gets the full board on ${arc}`);
        }
        await activateByKey("#sd-end");
        await wait(shown("sd-curtain"));
        assert.notEqual(await evaluate("document.getElementById('sd-curtain-text').textContent"), opening);
        await activateByKey("#sd-ready");
        await wait(world);
        await wait("document.querySelector('#sd-hand button[data-card]:not(:disabled)')");
        clean();
        check(`${arc} renders at ${width} × ${height}, with three pads per side and a keyboard handoff`);
      }
      return;
    }

    await open("playtests/arcs/");
    const careerBeforeArc = await evaluate("JSON.stringify(localStorage)");
    const regionDecks = [
      ["Sundown Mesa", "cowboy-express-quartermaster", "wizard-mirage-scribe"],
      ["The Veiled Coast", "cowboy-wreck-diver", "wizard-drowned-bellkeeper"],
      ["Frostcrown Divide", "cowboy-cinder-stoker", "wizard-witchfire-ticket"],
    ];
    for (const [index, [region, cowboy, wizard]] of regionDecks.entries()) {
      for (const [seat, starter] of [cowboy, wizard].entries()) {
        await click(`.acp-nav button:nth-of-type(${index + 1})`);
        assert.equal(await evaluate("document.querySelector('#acp-title').textContent"), region);
        assert.equal(await evaluate("document.querySelectorAll('.acp-recruit').length"), 4);
        await click(".acp-duel-options summary");
        await click(`.acp-duel-options .acp-buttons button:nth-of-type(${seat + 1})`);
        const card = `.acp-hand [data-card="${starter}"]`;
        await click(card);
        assert.equal(await evaluate(`document.querySelector(${JSON.stringify(card)}).getAttribute('aria-pressed')`), "true");
        await click(".acp-head button");
      }
    }
    assert.equal(await evaluate("JSON.stringify(localStorage)"), careerBeforeArc);
    check("the standalone playtest opens both factions on three maps, selects a card in each hand and keeps career storage intact");

    await open("trailer/");
    assert.equal(await evaluate("document.querySelector('video[controls]')?.currentSrc"), site + "showdown-trailer.mp4");
    await send("Page.bringToFront");
    const english = "document.querySelector('video track[srclang=en]').track";
    assert.deepEqual(await evaluate(`[${english}.kind, ${english}.language, ${english}.label]`), ["captions", "en", "English"]);
    await evaluate(`${english}.mode = "showing"`);
    await wait(`${english}.cues?.length > 0`);
    const playback = await send("Runtime.evaluate", {userGesture: true, awaitPromise: true, returnByValue: true,
      expression: `(async () => {
        const video = document.querySelector('video');
        video.muted = true;
        const timeout = new Promise((_, reject) => setTimeout(() => reject(Error(
          'Playback did not start. readyState=' + video.readyState + ', networkState=' + video.networkState +
          ', error=' + (video.error?.message || 'none') + ', visibility=' + document.visibilityState
        )), 15000));
        await Promise.race([video.play(), timeout]);
      })()`});
    if (playback.exceptionDetails) throw Error(playback.exceptionDetails.exception?.description ?? playback.exceptionDetails.text);
    await wait(`${english}.activeCues?.[0] === ${english}.cues[0]`);
    await evaluate("document.querySelector('video').pause()");
    clean();
    check("the judge film exposes English captions and shows the opening cue");

    const saloonRoom = "#room-for-night-shift-saloon";
    const homeBook = '[data-saloon-page="home"] .character-book';
    const waitForSaloonHome = () => wait(`document.querySelector('${saloonRoom}')?.open &&
      document.querySelector('${homeBook} .book-portrait[aria-pressed="true"]')?.checkVisibility() &&
      document.querySelector('${homeBook} .book-watch')?.checkVisibility()`);
    const waitForTitle = () => wait("document.querySelector('#title-screen #menu-challenge')?.checkVisibility()");
    const waitForChallenge = () => wait(`document.querySelector('#showdown[data-contest-challenge]:not([hidden]) #sd-field[data-battlefield="bone-fence"] canvas.sd-world')?.width > 0`);
    const selectOutrider = async (activate) => {
      const slots = '[data-slot^="cowboy-"]';
      const rider = await evaluate(`[...document.querySelectorAll(${JSON.stringify(slots)})].find(x => x.textContent.includes('Outrider'))?.dataset.slot`);
      assert.ok(rider, "the Outrider is on the board");
      assert.ok(axNamed(await axTree(), "button", /\bOutrider\b/, enabled), "Outrider is an enabled named choice");
      await activate(`[data-slot="${rider}"]`);
      await wait(`document.querySelector('[data-base="wizard"]')?.dataset.enemy === 'base' && !!document.querySelector('[data-slot^="wizard-"][data-enemy]')`);
    };
    const shotShown = async (eventText, replayLabel) => {
      await wait(`document.getElementById('sd-restart').textContent === ${JSON.stringify(replayLabel)}`);
      const shot = await evaluate(`({report: document.getElementById('sd-lesson').innerText,
        event: [...document.querySelectorAll('#sd-log li')].findLast((line) => line.textContent.includes(${JSON.stringify(eventText)}))?.textContent})`);
      assert.ok(shot.event, eventText);
      assert.equal(shot.report, shot.event, "the illustrated board reports the move that actually landed");
    };

    const waitForBootHill = () => wait(`document.querySelector('#showdown:not([hidden]) #sd-field[data-battlefield="boot-hill"] canvas.sd-world')?.width > 0`);
    await open("?board=1");
    await waitForBootHill();
    check("The direct board route opens a fresh Trail at Boot Hill");
    assert.ok(!requests.some(url => url.startsWith(site + "music/")), "fresh boards load no soundtrack");
    await pressSeen(".sd-battlefield-music");
    const playingScore = id => wait(`(() => {
      const a = document.querySelector("#showdown audio");
      return a && !a.paused && a.currentTime > 0 && a.currentSrc.endsWith("/music/" + ${JSON.stringify(id)} + ".mp3");
    })()`);
    await playingScore("boot-hill-band");
    await pressSeen("#sd-restart");
    await playingScore("boot-hill-chip");
    await pressSeen(".sd-battlefield-music");
    await wait("document.querySelector('#showdown audio').paused");
    check("Boot Hill starts music on request, changes arrangement on a new deal, and mutes independently");

    const checkOpeningAt = async (width, height) => {
      await send("Emulation.setDeviceMetricsOverride", {width, height, deviceScaleFactor: 1, mobile: width < 1000});
      await open("");
      await waitForTitle();
      await evaluate("document.fonts.ready.then(() => true)");
      assert.deepEqual(await evaluate("[innerWidth, innerHeight]"), [width, height], "title viewport");
      await evaluate(`(${checkTitleArt})()`);
      for (const [selector, label] of [
        ["#menu-challenge", "Play"], ["#menu-modes", "Modes"], ["#menu-saloon", "Saloon"], ["#menu-play", "Camp"], ["nav .sd-open-attacks", "Attacks"],
      ]) {
        const control = "#title-screen " + selector;
        assert.equal(await evaluate(`document.querySelector('${control}').innerText.trim().toLowerCase()`), label.toLowerCase());
        assert.ok(await visibleWithoutScroll(control), `${width} x ${height}: ${label} receives the first-screen hit`);
      }
    };
    await checkOpeningAt(320, 568);
    await checkOpeningAt(568, 320);
    check("The wordmark, both characters and the menu fit a 320-pixel phone in either orientation");

    const arcPlan = JSON.parse(await readFile(path.join(root, "tasks/showdown-updates/arcs/plan.json"), "utf8"));
    const formatArcDate = new Intl.DateTimeFormat("en-US", {dateStyle: "medium", timeZone: "UTC"});
    const dates = arcPlan.map(({releaseDate}) => releaseDate ? formatArcDate.format(new Date(`${releaseDate}T00:00:00Z`)) : "Date TBA");
    for (const [width, height] of [[375, 667], [740, 375], [1440, 900]]) {
      await checkOpeningAt(width, height);
      await pressSeen("#menu-challenge");
      await waitForChallenge();
      assert.ok(await evaluate("!document.querySelector('#frontier-play').open"), "Play on a fresh save skips the mode picker");
      assert.equal(await evaluate("document.getElementById('sd-home').getAttribute('aria-label')"), "Back to title");
      await pressSeen("#sd-home");
      await waitForTitle();
      assert.equal(await evaluate("document.activeElement.id"), "menu-challenge", "Back to title restores focus to Play");
      await pressSeen("#menu-modes");
      await wait(`document.querySelector('#frontier-play[open] [data-mode="campaign"]')?.checkVisibility({opacityProperty:true})`);
      await pressSeen('#frontier-play [data-mode="campaign"]');
      await wait(`document.querySelector('#frontier-play [data-stage="boot-hill"]')?.checkVisibility({opacityProperty:true})`);
      await pressSeen('#frontier-play [data-stage="boot-hill"]');
      await waitForBootHill();
      check(`${width} x ${height}: Play opens Ride or Fight and returns to the title, and Modes opens Boot Hill`);

      await open("?outrider=case-e");
      await waitForChallenge();
      await selectOutrider(pressSeen);
      const stamp = await evaluate(`document.querySelector('#sd-hand [data-card^="cowboy-billy-"] .hand-frame-name')?.checkVisibility()`);
      assert.equal(stamp, width >= 1000, "Billy's compact hand shows the type symbol and leaves his hat visible");
      await pressSeen('[data-base="wizard"]');
      await shotShown("Outrider struck the Wizards' Base for 1", "Try fighting instead");
      check(`${width} x ${height}: the Outrider challenge opens Bone Fence and Ride hits the Base`);

      await open("?menu=1");
      await waitForTitle();
      const attacks = "#title-screen nav .sd-open-attacks";
      await pressSeen(attacks);
      await wait("document.querySelector('.sd-attack-gallery')?.open");
      await pressSeen('[data-filter="arcs"]');
      await wait("document.querySelector('.ag-arc-card[data-arc=\"frostcrown-divide\"]')?.checkVisibility()");
      assert.equal(await evaluate("document.querySelector('.ag-arc-trial').href"), site + "playtests/arcs/");
      assert.ok(await evaluate("document.querySelector('.ag-arc-trial').checkVisibility()"), "gallery playtest link is visible");
      assert.deepEqual(await evaluate("[...document.querySelectorAll('.ag-arc-number')].map(el => el.textContent)"), arcPlan.map(arc => arc.numeral));
      assert.deepEqual(await evaluate("[...document.querySelectorAll('.ag-arc-date')].map(el => el.textContent)"), dates);
      const movingPoster = await evaluate("matchMedia('(prefers-reduced-motion: no-preference) and (forced-colors: none)').matches");
      assert.ok(await arcPosterUses(movingPoster ? "--ag-sundown-loop" : "--ag-arc-art"), "Sundown Mesa respects the motion preference");
      await pressSeen('[data-arc="frostcrown-divide"]');
      await wait("document.querySelector('.ag-arc-inspector .ag-name')?.textContent === 'Frostcrown Divide'");
      await pressSeen(".ag-arc-preview-toggle");
      await wait("document.querySelector('#ag-arc-preview')?.checkVisibility() && document.querySelector('#ag-arc-scene-name')?.textContent === 'Frostcrown Divide'");
      await evaluate("document.querySelector('.ag-arc-preview-toggle').focus()");
      await press("Enter", 13);
      await wait("document.querySelector('.ag-arc-roster')?.checkVisibility()");
      check(`${width} x ${height}: Update Arcs shows the three rosters and opens the Frostcrown landscape preview`);
      await press("Escape", 27);
      await wait(`!document.querySelector('.sd-attack-gallery').open && document.activeElement.matches('${attacks}')`);
      if (width === 1440) {
        await open("?gallery=arcs");
        await wait("document.querySelector('.sd-attack-gallery[open][data-panel=arcs]')?.checkVisibility()");
        assert.equal(await evaluate("document.querySelector('.ag-arc-atlas').getAttribute('href')"), "?atlas=1");
        await open("?atlas=1");
        await wait("document.querySelector('.frontier-atlas[open]')?.checkVisibility()");
        check("The Update Arcs and Frontier Atlas deep links open the corresponding screens");
        await open("?gallery=1");
        await wait("document.querySelector('.character-book[open]')?.checkVisibility()");
        check("The Card gallery deep link opens the Character Book");
        await open("?menu=1");
        await waitForTitle();
      }
      const more = "#title-screen summary[data-title-more]";
      const gallery = "#title-screen details .sd-open-gallery";
      assert.ok(await evaluate(`document.querySelector('${more}')?.closest('details:not([open])')?.contains(document.querySelector('${gallery}'))`),
        "More starts closed with the card gallery inside");
      await pressSeen(more);
      assert.ok(await visibleWithoutScroll("#title-screen details[open] .book-launch"), "More reveals the book on the first screen");
      await pressSeen(gallery);
      await wait("document.querySelector('.character-book[open]')?.checkVisibility()");
      assert.ok(axNamed(await axTree(), "dialog", /^Character book$/i), "Card gallery opens the Character Book");
      await press("Escape", 27);
      await wait(`!document.querySelector('.character-book').open && document.activeElement.matches('${gallery}')`);
      await pressSeen(more);
      await pressSeen("#menu-saloon");
      await waitForSaloonHome();
      await evaluate("document.fonts.ready.then(() => true)");
      const firstView = async (page, selectors) => {
        const panel = `[data-saloon-page="${page}"]`;
        await wait(`document.querySelector('${panel}')?.checkVisibility()`);
        const state = await evaluate(`(() => {
          const room = document.querySelector('${saloonRoom}');
          return {width: innerWidth, height: innerHeight,
            pages: [...room.querySelectorAll('[data-saloon-page]')].filter(n => n.checkVisibility()).map(n => n.dataset.saloonPage),
            words: room.innerText.trim().split(/\\s+/).length};
        })()`);
        const label = `${width} x ${height} Saloon ${page}`;
        assert.deepEqual([state.width, state.height], [width, height], label);
        assert.deepEqual(state.pages, [page], `${label} is the only visible station`);
        // Count the rendered room, including control labels. Closed reports are optional reading.
        assert.ok(state.words <= 75, `${label} shows ${state.words} words on entry (budget 75)`);
        for (const selector of selectors) {
          const at = await seen(selector);
          assert.ok(at?.onScreen && !at.scrolled, `${label}: ${selector} receives the hit without scrolling: ${JSON.stringify(at)}`);
        }
        return state.words;
      };
      const watch = `${homeBook} .book-watch`;
      const tableButton = '[data-saloon-show="table"]';
      const forgeButton = '[data-saloon-show="forge"]';
      const homeWords = await firstView("home", [`${homeBook} .book-portrait[aria-pressed="true"]`, watch, tableButton,
        forgeButton, '[data-saloon-show="journal"]', "[data-saloon-wanted]", ".outpost-poker-link"]);
      await pressSeen(watch);
      await wait(`(() => { const status = document.querySelector('.sd-gallery.book-replay[open] [role="status"]');
        return status?.checkVisibility() && status.innerText.trim(); })()`);
      await press("Escape", 27);
      await wait("!document.querySelector('.sd-gallery').open");
      await waitForSaloonHome();

      await pressSeen(tableButton);
      const tableWords = await firstView("table", ['[data-shot="baseline"]', '[data-shot="candidate"]']);
      await pressSeen('[data-shot="candidate"]');
      await pressSeen('[data-reply="cover"]');
      assert.match(await evaluate("document.querySelector('.saloon-reply-result').innerText"), /Cowboys won on turn 21/);
      assert.ok(await visibleWithoutScroll(".saloon-reply-result"), "Billy’s outcome is visible where the move was played");
      await pressSeen("[data-saloon-back]");
      await waitForSaloonHome();

      await pressSeen(forgeButton);
      const forgeWords = await firstView("forge", ['.forge-hellfire button[value="all"]', '.forge-hellfire button[value="enemy"]']);
      await pressSeen('.forge-hellfire button[value="enemy"]');
      assert.match(await evaluate("document.querySelector('.forge-hellfire [data-verdict]').innerText"), /matches this cast/);
      assert.ok(await visibleWithoutScroll(".forge-hellfire [data-verdict]"), "the cast verdict is visible on the Forge board");
      await pressSeen("[data-saloon-back]");
      await waitForSaloonHome();
      await pressSeen("[data-saloon-back]");
      await wait(`!document.querySelector('${saloonRoom}').open && ${shown("showdown-camp")}`);
      check(`${width} x ${height}: book replay, Billy's cover and Hellfire are playable from the first screen`, {homeWords, tableWords, forgeWords});
    }

    await send("Storage.clearDataForOrigin", {origin: new URL(site).origin, storageTypes: "all"});
    let bookIndex;
    for (const width of [1440, 390]) {
      await send("Emulation.setDeviceMetricsOverride", {width, height: width === 390 ? 844 : 900, deviceScaleFactor: 1, mobile: false});
      bookIndex = await checkCharacterBook({open, click, press, evaluate, wait});
    }
    clean();
    check("The field guide opens every painted card, shows its rules and tribute cost, and returns from a replay to the selected entry");
    for (const [width, height] of [[667, 375], [844, 390]]) {
      await send("Emulation.setDeviceMetricsOverride", {width, height, deviceScaleFactor: 1, mobile: true});
      const layout = await checkLandscapeBookNotes({open, click, evaluate, wait}, width);
      await click(".character-book .book-details > summary");
      await wait("!document.querySelector('.character-book .book-details').open");
      clean();
      check(`${width} x ${height}: opening Character Book details uses the landscape sidebar`, layout);
    }

    await send("Storage.clearDataForOrigin", {origin: new URL(site).origin, storageTypes: "all"});
    await send("Emulation.setDeviceMetricsOverride", {width: 390, height: 844, deviceScaleFactor: 1, mobile: true});
    await send("Emulation.setTouchEmulationEnabled", {enabled: true});
    await send("Emulation.setEmulatedMedia", {features: [{name: "prefers-reduced-motion", value: "reduce"}]});
    await checkWantedCollection({open, click, tap, press, activateByKey, evaluate, wait, bookIndex});
    clean();
    check("390 px Wanted papers scout without saving, award both fifth captures separately from bonuses, and reopen the earned cards after a 16-card deck replacement");

    const openRecordedShift = async () => {
      await open("?saloon=review");
      await waitForSaloonHome();
      await click('[data-saloon-show="journal"]');
      await click('[data-saloon-show="shift"]');
      await wait(`document.querySelector('[data-saloon-page="shift"] .saloon-decision')?.checkVisibility()`);
    };

    await open("?saloon=review");
    const witness = ".forge-hellfire";
    const career = () => evaluate(`localStorage.getItem(${JSON.stringify(SAVE_KEY)})`);
    const savedBeforeForge = await career();
    await waitForSaloonHome();
    await tap('[data-saloon-show="forge"]');
    await wait(`document.querySelector("${witness} [data-cowboy]")?.textContent.includes("3 orbs")`);
    const forgeOrbs = () => evaluate(`Array.from(document.querySelectorAll("${witness} .forge-troop-state"), troop => troop.textContent)`);
    const paintedForgeCards = await evaluate(`[...document.querySelectorAll("${witness} [data-painting][aria-hidden=true] .table-card-face")].map(face => face.querySelector(".table-card-title").textContent.trim())`);
    assert.deepEqual(paintedForgeCards, ["Hellfire", "Hellfire", "Sheriff", "Skeleton"]);
    const openingTroops = ["Cowboys · Sheriff · 3 orbs", "Wizards · Skeleton · 3 orbs"];
    const afterHellfire = ["Cowboys · Sheriff · 3 → 2 orbs", "Wizards · Skeleton · 3 → 3 orbs"];
    assert.deepEqual(await forgeOrbs(), openingTroops);
    await tap(`${witness} button[value="all"]`);
    const verdict = `document.querySelector("${witness} [data-verdict]")`;
    await wait(`document.activeElement === ${verdict} && ${verdict}.textContent.includes("fails on this board")`);
    assert.deepEqual(await forgeOrbs(), afterHellfire);
    await press("Tab", 9);
    assert.ok(await evaluate(`document.activeElement.matches("${witness} [data-retry]")`));
    await press("Enter", 13);
    await wait(`document.activeElement.matches('${witness} button[value="enemy"]')`);
    assert.deepEqual(await forgeOrbs(), openingTroops);
    await press("Enter", 13);
    await wait(`${verdict}.textContent.includes("matches this cast")`);
    assert.deepEqual(await forgeOrbs(), afterHellfire);
    assert.equal(await career(), savedBeforeForge);
    clean();
    check("390 px Forge casts Hellfire twice from the same deal with touch and keyboard, preserves the career, and returns focus to the other wording");
    await send("Emulation.setEmulatedMedia", {features: []});
    await send("Emulation.setTouchEmulationEnabled", {enabled: false});
    await send("Emulation.setDeviceMetricsOverride", {width: 1440, height: 900, deviceScaleFactor: 1, mobile: false});

    const openCampFromTitle = async () => {
      await click("#menu-play");
      await wait(`${shown("showdown-camp")}&&document.getElementById('title-screen').hidden`);
      const tile = await evaluate(`document.querySelector('#camp-trail button strong')?.textContent??null`);
      assert.equal(tile, "Boot Hill");
    };

    const mainLandmarks = async () => (await axTree())
      .filter((node) => node.role?.value === "main")
      .map((node) => node.name?.value);
    for (const rel of ["?menu=1", "graybox/"]) {
      await send("Storage.clearDataForOrigin", {origin: new URL(site).origin, storageTypes: "all"});
      await open(rel);
      if (rel === "graybox/") assert.equal(await evaluate(`Boolean(document.getElementById('menu-challenge'))`), false);
      assert.deepEqual(await mainLandmarks(), ["Main menu"], `${BASE_PATH}${rel} exposes only the title's main landmark`);
      await openCampFromTitle();
      assert.deepEqual(await mainLandmarks(), ["Camp"], `${BASE_PATH}${rel} exposes only the Camp's main landmark after entry`);
      clean();
      check(`${BASE_PATH}${rel}: ${rel === "graybox/" ? "Play" : "Camp"} on a clean profile opens the Camp (first Trail duel Boot Hill)`);
      check(`${BASE_PATH}${rel}: Chrome exposes one named main landmark for the title and then the Camp`);
    }
    // A returning player opens the illustrated Camp with a real, unclaimed first Trail reward.
    const rewardSave = settle(newSave(), "trail", true).save;
    const reward = rewardSave.offer[0];
    const storedCareer = `localStorage.getItem(${JSON.stringify(SAVE_KEY)})`;
    await evaluate(`localStorage.setItem(${JSON.stringify(SAVE_KEY)}, ${JSON.stringify(JSON.stringify(rewardSave))})`);
    await open("?menu=1");
    await click("#menu-play");
    await click(`#camp-claim [data-choose="${reward}"]`);
    await wait(`!!document.querySelector('#camp-claim [data-build-reward]')`);
    const claimedCareer = await evaluate(storedCareer);
    await click("#camp-claim [data-build-reward]");
    assert.equal(await evaluate(`document.activeElement?.dataset.type`), reward, "the illustrated builder opens on the claimed card");
    assert.equal(await evaluate(`document.activeElement?.dataset.by`), "1", "the card's add control is ready");
    await activateByKey("#builder-cancel");
    await wait(shown("showdown-camp"));
    assert.equal(await evaluate(storedCareer), claimedCareer, "cancelling keeps the claimed card and the equipped deck");
    clean();
    check("A returning player can claim a Trail reward in the illustrated Camp and open its deck row directly");

    // Seed 18 deals the Cowboys a Bear Trap and the Wizards a Quickdraw Imp.
    // Both players act through the real table. Before committing, the second seat can know only the public risk.
    await open("?seed=18");
    await click("#menu-play");
    await click('[data-camp-destination="camp-open-title"]');
    await click('[data-two="1"]');
    await click("#sd-ready");
    assert.equal(await evaluate(`document.querySelector('#sd-field .table-series').checkVisibility()`), false, "a single two-player duel draws no series tally");
    await click('[data-card^="cowboy-bear-trap-"]');
    await click("#sd-end");
    await wait(shown("sd-curtain"));
    assert.ok(await evaluate("!document.querySelector('.table-hand-rules').checkVisibility() && !document.querySelector('.table-hand-rules p')"),
      "passing the screen removes the previous player's hand rules before the next seat sees the table");
    await click("#sd-ready");
    const zoneSummary = "#sd-zone-rails [data-board-zone-details] > summary";
    assert.ok(await visibleWithoutScroll(zoneSummary), "the board-zone inspector is reachable on the first screen");
    await activateByKey(zoneSummary);
    const publicZones = await evaluate(`[...document.querySelectorAll('#sd-zone-rails [data-board-zone-details][open] section')]
      .map(side => side.innerText.replace(/\\s+/g, ' ').trim())`);
    assert.deepEqual(publicZones, [
      "Cowboys Base 5/5 orbs · Hand 3 · Deck 12 Traps 1 · Graveyard 0",
      "Wizards Base 5/5 orbs · Hand 6 · Deck 10 Traps 0 · Graveyard 0",
    ], "the next seat can inspect both sides' exact public counts without revealing the face-down card");
    await press("Escape", 27);
    await wait(`!document.querySelector('#sd-zone-rails [data-board-zone-details][open]') && document.activeElement.matches('${zoneSummary}')`);
    await click('[data-card^="wizard-imp-"]');
    await activateByKey('[data-slot="wizard-0"]');
    const trapRisk = "A face-down trap springs before damage.";
    const coverRule = "cover: until your next turn it keeps extra damage off your Base, but it will not hit back.";
    const baseOrbs = () => evaluate(`document.querySelector('[data-base="cowboy"] .sd-orbs').getAttribute('aria-label')`);
    const beforeAttack = await baseOrbs();
    const trapStacks = await evaluate(`[...document.querySelectorAll('#sd-field [data-zone-title="Traps"]')]
      .map(n => [n.dataset.zoneCount, n.dataset.zoneMax, n.textContent, n.hidden]).sort()`);
    assert.deepEqual(trapStacks, [["0", "2", "", true], ["1", "2", "▲ 1", false]],
      "only the occupied trap stack draws a count, and both stacks report their public capacity");
    const threat = await evaluate(`(() => {
      const painted = document.querySelector('#sd-field .table-selection');
      const note = document.querySelector('.table-forecast-note');
      return {prompt: document.getElementById('sd-prompt').textContent, visible: painted.checkVisibility() ? painted.innerText : '',
        preview: document.getElementById('sd-preview-base').textContent,
        note: note?.checkVisibility({opacityProperty: true, visibilityProperty: true}) ? [note.querySelector('strong').innerText, note.querySelector('.table-target-outcome').innerText] : []};
    })()`);
    assert.equal(threat.prompt, `No enemy troops: strike the Base. ${trapRisk} Or take ${coverRule}`, "the accessible prompt retains trap timing and the full cover rule");
    assert.equal(threat.visible, "Strike Base · trap before damage · or take cover", "the table draws both choices and the trap timing");
    assert.equal(threat.preview, "Without trap effects: Hit the Base for 3", "the Imp's printed damage is conditional while a trap is set");
    assert.deepEqual(threat.note, ["Cowboy Base", threat.preview], "the single legal target's conditional forecast is shown before attacking");
    assert.doesNotMatch(Object.values(threat).join(" "), /Bear Trap|Hex/, "the forecast keeps the trap's identity private");
    assert.ok(axNamed(await axTree(), "button", /Cowboy Base/, (node) => enabled(node) && node.description?.value?.includes(trapRisk)), "the legal target carries the trap warning");
    await activateByKey('[data-base="cowboy"]');
    await wait(`document.getElementById('sd-feedback').textContent.includes('defeated before it struck')`);
    assert.equal(await baseOrbs(), beforeAttack, "the trap stopped the Imp before it damaged the Base");
    assert.equal(await evaluate("document.querySelector('.table-forecast-note').checkVisibility()"), false, "the spent attack clears the drawn forecast");
    assert.equal(await evaluate(`document.getElementById('sd-prompt').textContent.includes(${JSON.stringify(trapRisk)})`), false, "the spent trap no longer warns");
    clean();
    check("The illustrated table warns before a hidden trap, keeps its identity private, and reports the Imp falling before it strikes");

    // Seed 5: the Wizards' Skeleton can strike the empty Base or take cover. Both are drawn before the click, and Take
    // cover carries the rule at keyboard focus. The Cowboys see it in cover, their new Sheriff can only take cover, and
    // the Sheriff's attack on the covered Skeleton lands as forecast.
    {
      const painted = () => evaluate(`(() => { const p = document.querySelector('#sd-field .table-selection'); return p.checkVisibility() ? p.innerText : ''; })()`);
      const orbsOf = (selector) => evaluate(`document.querySelector('${selector} .sd-orbs').getAttribute('aria-label')`);
      const feedback = (text) => wait(`document.getElementById('sd-feedback').textContent.includes(${JSON.stringify(text)})`);
      const pass = async () => { await click("#sd-end"); await wait(shown("sd-curtain")); await click("#sd-ready"); };
      const fight = "Pick attack target · or take cover";
      await open("?seed=5");
      await click("#menu-play");
      await click('[data-camp-destination="camp-open-title"]');
      await click('[data-two="1"]');
      await click("#sd-ready");
      await click('[data-card^="wizard-skeleton-"]');
      await pass();
      await pass();
      await click('[data-slot="wizard-0"]');
      const strike = `No enemy troops: strike the Base. Or take ${coverRule}`;
      assert.equal(await painted(), "Strike Base · or take cover", "the illustrated table draws both choices before the click");
      await click("#sd-cancel");
      assert.equal(await painted(), "", "Cancel clears the drawn choice");
      await activateByKey('[data-slot="wizard-0"]');
      assert.ok(axNamed(await axTree(), "button", /Cowboy Base/, (node) => focused(node) && node.description?.value === `Hit the Base for 1 ${strike}`),
        "keyboard focus lands on the Base with its forecast and the cover choice");
      await tabTo("#sd-cover");
      assert.ok(axNamed(await axTree(), "button", /^Take cover$/, (node) => focused(node) && node.description?.value === strike), "Take cover describes the rule at keyboard focus");
      assert.equal(await evaluate("document.getElementById('sd-cover').title"), strike, "the cover button offers the same full rule on hover");
      const untouched = await orbsOf('[data-base="cowboy"]');
      await press("Enter", 13);
      await feedback("The Wizards' Skeleton took cover.");
      assert.equal(await orbsOf('[data-base="cowboy"]'), untouched, "taking cover leaves the Cowboy Base untouched");
      assert.equal(await painted(), "", "the choice clears once the troop has acted");

      await pass();
      assert.ok(axNamed(await axTree(), "button", /Skeleton[\s\S]*In cover/), "the Cowboys see the Skeleton in cover");
      await click('[data-card^="cowboy-sheriff-"]');
      await feedback("Sheriff arrived");
      await send("Emulation.setDeviceMetricsOverride", {width: 375, height: 740, deviceScaleFactor: 1, mobile: true});
      await activateByKey('[data-slot="cowboy-0"]');
      const only = `This troop cannot attack now. Take ${coverRule}`;
      assert.ok(axNamed(await axTree(), "button", /^Take cover$/, (node) => focused(node) && node.description?.value === only), "375 px: a troop that cannot attack focuses Take cover, which says why and what it does");
      assert.equal(await painted(), "Cannot attack · Take cover", "375 px: the cover-only choice is drawn");
      const layout = await evaluate(`(() => {
        const box = (n) => { const r = n.getBoundingClientRect(); return {top: r.top, bottom: r.bottom, left: r.left, right: r.right}; };
        const text = box(document.querySelector('#sd-field .table-selection'));
        const crossed = [...document.querySelectorAll('#sd-actions button, #sd-hand button')].filter((n) => n.checkVisibility())
          .map((n) => ({id: n.id || n.dataset.card, ...box(n)})).filter((c) => c.left < text.right && c.right > text.left && c.top < text.bottom && c.bottom > text.top);
        const cover = document.getElementById('sd-cover'), r = cover.getBoundingClientRect();
        return {text, crossed, fits: text.left >= 0 && text.right <= innerWidth,
          coverOnTop: r.left >= 0 && r.right <= innerWidth && cover.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))};
      })()`);
      assert.ok(layout.fits && layout.crossed.length === 0 && layout.coverOnTop, `375 px: the drawn choice fits and crosses no control; Take cover is on top: ${JSON.stringify(layout)}`);
      await press("Escape", 27);
      assert.equal(await painted(), "", "Escape clears the drawn choice");
      await send("Emulation.setDeviceMetricsOverride", {width: 1440, height: 900, deviceScaleFactor: 1, mobile: false});

      await pass();
      await click('[data-slot="wizard-0"]');
      assert.equal(await painted(), fight, "out of cover again, the Skeleton has both choices against the Sheriff");
      assert.ok(axNamed(await axTree(), "button", /Sheriff/, (node) => enabled(node) && node.description?.value?.startsWith("Survives on 2 and hits back: yours drops to 2")),
        "the attack forecast names the hit back");
      await click("#sd-cover");
      await feedback("The Wizards' Skeleton took cover.");

      await pass();
      await click('[data-slot="cowboy-0"]');
      assert.equal(await painted(), fight, "the Cowboy seat sees the same two choices");
      assert.ok(axNamed(await axTree(), "button", /Skeleton/, (node) => enabled(node) && node.description?.value?.startsWith("Survives on 2. It is in cover and does not hit back.")),
        "the Cowboys' forecast reads the public cover");
      const sheriff = await orbsOf('[data-slot="cowboy-0"]');
      await click('[data-slot="wizard-0"]');
      await feedback("left it on 2; it was in cover and did not hit back");
      assert.equal(await orbsOf('[data-slot="cowboy-0"]'), sheriff, "the covered Skeleton did not hit back, as forecast");
      assert.equal(await orbsOf('[data-slot="wizard-0"]'), "2 of 3 orbs", "the Skeleton dropped to 2, as forecast");
    }
    clean();
    check("Seed 5: both seats see attack and cover drawn before the click; Take cover carries the rule at keyboard focus, including a troop that can only take cover at 375 px; the covered Skeleton's forecast matches the Sheriff's attack");

    // Same opening deal, two legal payments. Watch the actual summon and the opposite seat's pile.
    for (const [slot, tribute] of [[0, "Skeleton"], [1, "Imp"]]) {
      await open("?seed=5");
      await click("#menu-play");
      await click('[data-camp-destination="camp-open-title"]');
      await click('[data-two="1"]');
      await click("#sd-ready");
      for (const type of ["skeleton", "imp"]) {
        await click(`[data-card^="wizard-${type}-"]`);
        for (let pass = 0; pass < 2; pass++) {
          await click("#sd-end");
          await click("#sd-ready");
        }
      }
      await click('[data-card^="wizard-wizard-"]');
      const forecast = "Pay Skeleton: Skeleton returns with 1 orb. Pay Imp: no Undead to return.";
      assert.ok(await evaluate(`document.querySelector('.table-selection').checkVisibility() &&
        document.querySelector('.table-selection').innerText === "Wizard tribute · Skeleton → Skeleton (1 orb) · Imp → no Undead"`),
        "the illustrated table distinguishes both payments before commitment");
      assert.ok(axNamed(await axTree(), "button", new RegExp(tribute),
        (node) => enabled(node) && node.description?.value?.includes(forecast)), "the tribute button describes the choice");
      await activateByKey(`[data-slot="wizard-${slot}"]`);
      await wait(`document.getElementById('sd-feedback').textContent.includes('Wizard arrived')`);
      const result = await evaluate("document.getElementById('sd-feedback').textContent");
      assert.equal(result.includes("Skeleton returned from the graveyard with 1 orb"), slot === 0);
      if (slot === 1) {
        await click('[data-graveyard="wizard"]');
        await wait("document.querySelector('#sd-graveyard-sheet').matches(':modal')");
        assert.equal(await evaluate("document.activeElement.dataset.graveyardCard"), "0", "focus starts on the newest discard");
        await press("Enter", 13);
        assert.match(await evaluate("document.querySelector('.sd-graveyard-text').textContent"), /Imp/);
        await press("Escape", 27);
        await wait("document.activeElement.dataset.graveyard === 'wizard' && !document.querySelector('[data-graveyard-card]')");
      }
      await click("#sd-end");
      await wait(shown("sd-curtain"));
      assert.equal(await evaluate("document.querySelector('.table-selection').textContent"), "", "the pass clears the forecast");
      assert.equal(await evaluate("document.querySelectorAll('[data-zone-side], #sd-graveyard-sheet[open], [data-graveyard-card]').length"), 0,
        "the pass removes the zones and pile contents from the page");
      await click("#sd-ready");
      assert.equal(await evaluate("document.getElementById('sd-wizard-graveyard').textContent"), slot === 0 ? "empty" : "Imp");
    }
    clean();
    check("Both tribute forecasts match the resolved summon and the other seat's public graveyard");

    await open("showdown/?seed=0");
    await click('[data-two="1"]');
    await click("#ready");
    for (const type of ["wizard-jack-o-lantern", "cowboy-sheriff"]) {
      await click(`[data-card^="${type}-"]:enabled`);
      await click("#end");
      await click("#ready");
    }
    await click('[data-card^="wizard-hellfire-"]:enabled');
    await click('[data-own="0"]');
    assert.match(await evaluate(`document.querySelector('[data-enemy="0"]').textContent`), /Last Stand defeats Sheriff too/);
    await click('[data-enemy="0"]');
    assert.match(await evaluate("document.getElementById('cowboy-graveyard').textContent"), /Sheriff/);
    assert.match(await evaluate("document.getElementById('wizard-graveyard').textContent"), /Jack-o'-Lantern/);
    clean();
    check(`${BASE_PATH}showdown/: the Last Stand forecast matches both cards going to the graveyard`);

    for (const rel of ["?menu=1", "3d/?menu=1"]) {
      await send("Storage.clearDataForOrigin", {origin: new URL(site).origin, storageTypes: "all"});
      await open(rel);
      await openCampFromTitle();
      await click('[data-camp-destination="night-shift-saloon"]');
      await waitForSaloonHome();
      const link = `${saloonRoom} .outpost-poker-link`;
      const pokerURL = await evaluate(`document.querySelector('${link}').href`);
      assert.equal(pokerURL, `${site}poker/`, `${rel || "/"} links the one poker/ page`);
      const standalone = `document.readyState === "complete" && location.href.startsWith(${JSON.stringify(pokerURL)})`;
      const embedded = `document.querySelector('[data-saloon-page="poker"] iframe')?.contentDocument?.querySelector('#screen')?.textContent.includes('Five-card draw')`;
      let mark = responses.length;
      await click(link);
      await wait(`${embedded} || (${standalone})`);
      const inRoom = await evaluate(embedded);
      if (inRoom) {
        await click("[data-saloon-back]");
        await waitForSaloonHome();
        mark = responses.length;
        await send("Page.navigate", {url: pokerURL});
        await wait(standalone);
      }
      await wait(`!!document.getElementById('screen')&&!document.getElementById('screen').textContent.startsWith('Dialing Boot Hill')`);
      await sleep(500);
      clean();
      const loaded = POKER_FILES.filter((name) => responses.slice(mark).some((r) => r.status === 200 && new URL(r.url).pathname === `${BASE_PATH}poker/${name === "index.html" ? "" : name}`));
      assert.deepEqual(loaded, POKER_FILES, `${rel || "/"} -> poker/ loads all six browser files`);
      check(`${BASE_PATH}${rel} opens Poker from the Saloon. The standalone page loads all six files and paints the BBS screen`, {entry: inRoom ? "embedded table and Back" : "standalone page"});
    }

    const pokerSeeds = [0, 17, -1, "boot hill", "0x10"];
    const samples = await evaluate(`import("./engine.js").then(({shuffleDeck, newDeal}) =>
      ${JSON.stringify(pokerSeeds)}.map(seed => [shuffleDeck(seed), newDeal({seed, first: "wizard", human: "wizard"})]))`);
    assert.deepEqual(samples, pokerSeeds.map(seed => [shuffleDeck(seed), newDeal({seed, first: "wizard", human: "wizard"})]));
    check("the staged Poker deck and dealt state match Node for five numeric and text seeds");

    // The title leads to two real engine continuations of one shot. Replaying cannot advance the other arm or the career.
    {
      const table = "#room-for-night-shift-saloon .saloon-billy-table";
      const before = JSON.stringify(rewardSave);
      await evaluate(`localStorage.setItem(${JSON.stringify(SAVE_KEY)}, ${JSON.stringify(before)})`);
      await send("Emulation.setDeviceMetricsOverride", {width: 740, height: 375, deviceScaleFactor: 1, mobile: true});
      await open("?menu=1");
      await waitForTitle();
      await activateByKey("#menu-saloon");
      await waitForSaloonHome();
      assert.ok(axNamed(await axTree(), "dialog", /^Night Shift Saloon$/), "the Saloon home has a dialog name");
      await activateByKey('[data-saloon-show="table"]');
      await wait(`document.querySelector("${table}")?.checkVisibility()`);
      assert.ok(await evaluate(`(() => { const r = document.querySelector('${table} [data-shot="baseline"]').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; })()`), "the Saloon shot is in view on a short phone");
      const result = `document.querySelector("${table} .saloon-shot-result").textContent`;
      assert.equal(await evaluate(result), "");
      const comparison = `document.querySelector("${table} .saloon-bot-finish")`;
      for (const [line, orbs, finish] of [
        ["candidate", 1, /Bone Wall holds with 1 orb/],
        ["baseline", 0, /Bone Wall falls.*Cowboys won on turn 13/],
        ["candidate", 1, /Bone Wall holds with 1 orb/],
      ]) {
        const button = `${table} [data-shot="${line}"]`;
        await activateByKey(button);
        assert.match(await evaluate(result), finish);
        assert.equal(await evaluate(`document.querySelector("${table} .saloon-shot-orbs").textContent`), `${orbs} of 2 orbs`);
        assert.equal(await evaluate(`document.querySelectorAll("${table} .saloon-life > :not([data-spent])").length`), orbs);
        assert.equal(await evaluate(`document.querySelectorAll("${table} .saloon-life > [data-spent]").length`), 2 - orbs);
        assert.equal(await evaluate(`document.querySelector('${button}').getAttribute("aria-pressed")`), "true");
        assert.equal(await evaluate(`document.querySelector("${table} .saloon-shot-reply").hidden`), line !== "candidate");
        assert.equal(await evaluate(`${comparison}.hidden`), line !== "candidate");
        if (line === "candidate") {
          assert.doesNotMatch(await evaluate(result), /won on turn/);
          assert.equal(await evaluate(`${comparison}.open`), false);
          await activateByKey(`${table} .saloon-bot-finish summary`);
          assert.match(await evaluate(`${comparison}.innerText`), /Wizards won on turn 20/);
        }
      }
      const reply = `document.querySelector("${table} .saloon-reply-result").textContent`;
      const vitals = `document.querySelector("${table} .saloon-duel-orbs").textContent`;
      const beforeMove = await evaluate(vitals);
      for (const [move, finish] of [["cover", /Cowboys won on turn 21/], ["attack", /Wizards won on turn 18/], ["cover", /Cowboys won on turn 21/]]) {
        await activateByKey(`${table} [data-reply="${move}"]`);
        assert.match(await evaluate(reply), finish);
        if (move === "cover") assert.equal(await evaluate(vitals), beforeMove);
        else assert.notEqual(await evaluate(vitals), beforeMove);
      }
      assert.equal(await evaluate(storedCareer), before);
      await click("[data-saloon-back]");
      await waitForSaloonHome();
      await press("Escape", 27);
      await wait(`!document.querySelector('${saloonRoom}').open && ${shown("showdown-camp")}`);
      await send("Emulation.setDeviceMetricsOverride", {width: 1440, height: 900, deviceScaleFactor: 1, mobile: false});
      check("the title opens the Night Shift Saloon; both Billy shots reproduce their finishes, and Billy can attack or take cover to change the result without changing the career");
    }

    // The review link primes the Billy decision for the Journal's recorded shift.
    {
      const room = saloonRoom;
      const decision = `document.querySelector('${room} .saloon-decision')`;
      const feedRequests = () => requests.filter((url) => url.includes("/night-shift/events"));
      await send("Storage.clearDataForOrigin", {origin: new URL(site).origin, storageTypes: "all"});
      const mark = requests.length;
      await openRecordedShift();
      assert.ok(await evaluate(shown("showdown-camp")), "?saloon=review opens over the Camp");
      assert.equal(await evaluate(`document.querySelector('${room} .saloon-mode-label').textContent`), "Recorded Kiro shift");
      assert.match(await evaluate(`${decision}.querySelector('h5').textContent`), /^Review of Kiro's proposal: Billy\b.* attack 2 → 1$/);
      assert.match(await evaluate(`${decision}.textContent`), /Passed the written balance rule/);
      assert.match(await evaluate(`document.querySelector('${room} .saloon-target-stat').textContent`), /^Billy\b.*: attack 2 → 1/);
      const at = await evaluate(`document.querySelector('${room} .saloon-progress').textContent`);
      const recording = JSON.parse(await readFile(new URL("../src/ui/night-shift-recording.json", import.meta.url), "utf8"));
      const index = recording.events.findIndex(event => event.kind === "cast" && event.card === "cowboy-billy" && event.field === "attack");
      assert.ok(index >= 0, "the recording contains Billy’s proposal");
      assert.equal(at, `· step ${index + 1} of ${recording.events.length}`, "the review link opens at the recorded proposal");
      const audit = `${decision}.querySelector(".saloon-audit")`;
      assert.equal(await evaluate(`${audit}.open`), false);
      await evaluate(`${audit}.querySelector("summary").focus()`);
      await press("Enter", 13);
      await wait(`${audit}.open`);
      const saloonAx = await axTree();
      assert.ok(axNamed(saloonAx, "dialog", /^Shift recording$/), "the recorded room has a dialog name");
      assert.ok(axNamed(saloonAx, "button", /^Replay from start$/, enabled), "the archived decision can be replayed");
      assert.ok(axNamed(saloonAx, "heading", /^Review of Kiro's proposal: Billy attack 2 → 1$/), "the balance review has a heading");
      const noticeText = saloonAx.filter((node) => node.role?.value === "StaticText").map((node) => node.name?.value).join(" ");
      for (const detail of ["59.792%", "51.920%", "100,000", "awaits design approval"]) {
        assert.ok(noticeText.includes(detail), `the review exposes ${detail}`);
      }
      await hitPoint(`${room} .saloon-decision-note`);
      assert.ok(await visibleWithoutScroll(`${room} [data-saloon-back]`), "reading the end of the archived decision keeps Back on screen");
      await sleep(3500); // longer than the slowest live poll interval
      // Keyboard: a real Enter on the focused control; keyboard focus must land on Play, not <body>.
      const total = Number(at.match(/ of (\d+)$/)[1]);
      const focusOn = async (name) => {
        await evaluate(`document.querySelector('${room} .saloon-${name}').focus()`);
        assert.ok(await evaluate(`document.activeElement===document.querySelector('${room} .saloon-${name}')`), `${name} holds focus before Enter`);
      };
      const onPlay = `document.activeElement===document.querySelector('${room} .saloon-play')&&!document.activeElement.disabled`;
      await focusOn("replay");
      await press("Enter", 13);
      await wait(`${decision}.hidden&&/^· step 0 of /.test(document.querySelector('${room} .saloon-progress').textContent)`);
      assert.ok(await evaluate(onPlay), "Replay from start by Enter moves focus to the enabled Play button");
      assert.ok(axNamed(await axTree(), "button", /^Play$/, focused), "Chrome exposes Play as focused after restart");
      for (let n = 0; n < total - 1; n++) await click(`${room} .saloon-step`);
      await wait(`document.querySelector('${room} .saloon-progress').textContent==='· step ${total - 1} of ${total}'`);
      const playbackAx = await axTree();
      for (const label of [/^Play$/, /^Step$/, /^Replay from start$/]) {
        assert.ok(axNamed(playbackAx, "button", label, enabled), `${label} is an enabled playback control`);
      }
      await focusOn("step");
      await press("Enter", 13);
      await wait(`document.querySelector('${room} .saloon-progress').textContent==='· step ${total} of ${total}'`);
      assert.equal(await evaluate(`document.querySelector('${room} .saloon-step').disabled`), true, "Step is disabled at the last event");
      assert.ok(await evaluate(onPlay), "Step by Enter at the last event moves focus to the enabled Replay button");
      assert.equal(await evaluate(`document.activeElement.textContent`), "Replay");
      assert.ok(axNamed(await axTree(), "button", /^Replay$/, focused), "Chrome exposes Replay as focused after the last event");
      await click("[data-saloon-back]");
      await wait(`document.querySelector('[data-saloon-page="journal"] [data-saloon-show="shift"]')?.checkVisibility()`);
      await click("[data-saloon-back]");
      await waitForSaloonHome();
      await click("[data-saloon-back]");
      await wait(`!document.querySelector('${room}').open&&${shown("showdown-camp")}`);
      assert.deepEqual(feedRequests(), [], "?saloon=review makes no /night-shift/events request");
      assert.ok(requests.length > mark, "the review page made its own requests");
      clean();
      check(`${BASE_PATH}?saloon=review opens the Saloon home with the Journal at Billy's proposal (${at.slice(2)}). Playback stays offline, Replay and the final Step return focus to Play/Replay, and Back retraces the Journal and home before returning to Camp`);
    }

    // Follow the actual evidence link, then open the copied URL in the lightweight build.
    await openRecordedShift();
    const replayLink = '.saloon-decision a[href="?replay=billy"]';
    await wait(`document.querySelector('${replayLink}')?.getClientRects().length > 0`);
    const campDocument = await evaluate("performance.timeOrigin");
    await click(replayLink);
    const currentBilly = '[data-billy-line="baseline"]';
    const replayFocused = `document.getElementById('camp-ledger')?.open && document.activeElement?.matches('${currentBilly}')`;
    const inReplayRoom = `document.querySelector('#room-for-camp-collection-room')?.open && ${replayFocused}`;
    await wait(inReplayRoom);
    assert.equal(await evaluate("performance.timeOrigin"), campDocument, "the Saloon opens the replay in the same Camp session");
    await press("Enter", 13);
    await wait(`document.querySelector('${currentBilly}').getAttribute('aria-pressed') === 'true'`);
    await click('[data-billy-line="candidate"]');
    for (let step = 0; step < 3; step++) await click('[data-billy-step="next"]');
    assert.match(await evaluate(`document.getElementById('ledger-billy-now').textContent`), /Wizards win on turn 20/);
    await press("Escape", 27);
    await wait(`!document.querySelector('#room-for-camp-collection-room').open && document.activeElement.matches('[data-camp-destination="camp-collection-room"]')`);
    await open("?replay=billy");
    await wait(inReplayRoom);
    await open("graybox/?replay=billy");
    await wait(replayFocused);
    await open("?outrider=case-e&replay=billy");
    await waitForChallenge();
    clean();
    check("The Saloon links directly to Billy's playable replay; the copied URL opens in graybox and respects duel links");

    // The challenge's one-line instruction is drawn, not just clipped to a 1 px screen-reader box, and it sits
    // on the first screen without covering the header or pushing End turn below the fold.
    const instructionShown = async () => {
      const at = await evaluate(`(() => {
        const box = (n) => { const r = n.getBoundingClientRect(); return {top: r.top, bottom: r.bottom, left: r.left, right: r.right, width: r.width, height: r.height}; };
        const lesson = document.getElementById('sd-lesson'), style = getComputedStyle(lesson);
        return {text: lesson.textContent.trim(), clip: style.clipPath, visibility: style.visibility, opacity: Number(style.opacity), lesson: box(lesson),
          above: [...document.querySelectorAll('#showdown > header button, #sd-field > .table-turn')].filter((n) => n.getClientRects().length).map(box),
          end: box(document.getElementById('sd-end')), width: innerWidth, height: innerHeight, scrollY};
      })()`);
      const label = `${at.width} px: the challenge instruction`;
      assert.equal(at.text, "Select the Outrider.", label);
      assert.ok(at.clip === "none" && at.visibility === "visible" && at.opacity === 1 && at.lesson.width >= 110 && at.lesson.height >= 18,
        `${label} is drawn, not screen-reader-only: ${JSON.stringify(at)}`);
      assert.ok(at.scrollY === 0 && at.lesson.top >= 0 && at.lesson.bottom <= at.height && at.lesson.left >= 0 && at.lesson.right <= at.width,
        `${label} is on the first screen: ${JSON.stringify(at.lesson)}`);
      for (const other of at.above) assert.ok(other.bottom <= at.lesson.top || other.top >= at.lesson.bottom || other.right <= at.lesson.left || other.left >= at.lesson.right,
        `${label} does not cover the header or turn line: ${JSON.stringify({lesson: at.lesson, other})}`);
      assert.ok(at.end.bottom <= at.height, `${label} leaves End turn on the first screen: ${JSON.stringify(at.end)}`);
    };
    const challengeOpens = async (activate) => {
      await waitForChallenge();
      assert.match(await evaluate(`document.getElementById('sd-status').textContent`), /^Ride or Fight\?/);
      await instructionShown();
      await selectOutrider(activate);
      clean();
    };
    await open("?menu=1");
    await waitForTitle();
    assert.ok(axNamed(await axTree(), "button", /^Play Showdown$/, enabled), "the primary title button names the game");
    const currentSave = await evaluate(storedCareer);
    await evaluate(`localStorage.setItem(${JSON.stringify(SAVE_KEY)}, ${JSON.stringify(JSON.stringify(settle(newSave(), "trail", true).save))})`);
    await open("?menu=1");
    await waitForTitle();
    assert.ok(await evaluate("document.querySelector('#menu-modes').hidden"), "a returning player needs one Modes opener");
    await activateByKey("#menu-challenge");
    await wait("document.querySelector('#frontier-play')?.open");
    check("Play on a returning career opens Campaign and Even Fight");
    await evaluate(currentSave === null ? `localStorage.removeItem(${JSON.stringify(SAVE_KEY)})`
      : `localStorage.setItem(${JSON.stringify(SAVE_KEY)}, ${JSON.stringify(currentSave)})`);
    await open("?menu=1");
    await waitForTitle();
    await activateByKey(await evaluate("document.querySelector('#menu-modes').hidden") ? "#menu-challenge" : "#menu-modes");
    await wait("document.querySelector('#frontier-play')?.open");
    await activateByKey('#frontier-play [data-mode="campaign"]');
    await wait(`document.querySelector('#frontier-play [data-stage="boot-hill"]')?.checkVisibility()`);
    await activateByKey('#frontier-play [data-stage="boot-hill"]');
    await waitForBootHill();
    // Seed zero deals two Sheriffs. On turn three the first can attack and the recruit can only cover.
    await open("?practice=0");
    const sheriffCard = '#sd-hand [data-card*="sheriff"]:enabled';
    await wait(`document.querySelector('${sheriffCard}')`);
    await click(sheriffCard);
    await click("#sd-end");
    await wait(`document.querySelector('${sheriffCard}')`);
    await click(sheriffCard);
    const beforePick = await evaluate("document.getElementById('sd-log').textContent");
    await click('[data-own="1"]');
    const guideTop = () => evaluate("document.querySelector('.table-ride-guide').style.top");
    const recruitRow = await guideTop();
    assert.equal(await evaluate("document.querySelector('#sd-board [data-enemy]')"), null);
    assert.match(await evaluate("document.querySelector('.table-selection').textContent"), /Take cover or switch troops/);
    await activateByKey('[data-own="0"]');
    assert.ok(await evaluate(`document.activeElement.matches('#sd-board [data-enemy]')`));
    assert.notEqual(await guideTop(), recruitRow, "the forward arrow follows the selected Sheriff");
    await click('[data-own="1"]');
    assert.equal(await guideTop(), recruitRow);
    assert.equal(await evaluate(`document.querySelector('#sd-board .sd-pick').dataset.slot`), "cowboy-1");
    assert.equal(await evaluate("document.getElementById('sd-log').textContent"), beforePick);
    await press("Escape", 27);
    assert.ok(await evaluate(`!document.querySelector('#sd-board .sd-pick') && document.querySelector('.table-ride-guide').hidden`));
    check("Two Sheriffs can trade selection without acting. Targets and the brass arrow follow the active troop.");

    await open("?outrider=case-e");
    await challengeOpens(activateByKey);
    const openingPosition = () => evaluate(`({
      board: [...document.querySelectorAll('#sd-board button')].map((button) => button.textContent),
      hand: [...document.querySelectorAll('#sd-hand [data-card]')].map((button) => button.dataset.card),
      log: document.getElementById('sd-log').textContent,
      status: document.getElementById('sd-status').textContent
    })`);
    const firstPosition = await openingPosition();
    assert.ok(firstPosition.hand.length > 0, "the Outrider challenge has a hand to inspect");
    const boardGuide = await evaluate(`({
      bases: [...document.querySelectorAll('[data-base-health]')].map((orb) => [orb.dataset.baseHealth, Number(orb.textContent)]),
      fight: document.querySelector('[data-fight-destination]')?.textContent,
      ride: document.querySelector('[data-ride-destination]')?.dataset.baseHealth,
      lesson: document.querySelector('#sd-lesson').textContent,
      singlePrompt: document.querySelector('.table-selection').hidden,
      guide: (() => {
        const arrow = document.querySelector('.table-ride-guide');
        return arrow?.checkVisibility() && arrow.offsetWidth === 48 && arrow.offsetHeight === 36;
      })(),
      aiming: document.querySelector('[data-rider-aiming]')?.textContent,
      selectionOutline: getComputedStyle(document.querySelector('#sd-board .sd-pick')).outlineStyle,
    })`);
    assert.deepEqual(boardGuide, {
      bases: [["cowboy", 5], ["wizard", 4]], fight: "Skeleton", ride: "wizard", guide: true,
      lesson: "Fight the Skeleton or ride past to the Wizard Base.", singlePrompt: true,
      aiming: "Outrider", selectionOutline: "none",
    });
    check("The illustrated board shows the Ride past arrow, both Outrider choices, and both Base totals", boardGuide);
    const inspectHand = ".table-hand-rules > summary";
    assert.ok(await visibleWithoutScroll(inspectHand), "the hand inspector is reachable while aiming");
    await activateByKey(inspectHand);
    assert.deepEqual(await evaluate(`[...document.querySelectorAll(".table-hand-rules p")].filter(p => p.checkVisibility()).map(p => p.textContent)`),
      await evaluate(`[...document.querySelectorAll("#sd-hand .table-card-original")].map(c => c.textContent)`),
      "the challenge exposes the complete rules of each card in the viewing player's hand");
    await press("Escape", 27);
    await wait(`!document.querySelector('.table-hand-rules').open && document.activeElement.matches('${inspectHand}')`);
    assert.deepEqual(await openingPosition(), firstPosition, "inspecting the hand preserves the Outrider choice");
    const aim = await evaluate(`({
      prompt: document.getElementById('sd-prompt')?.textContent.trim() ?? '',
      base: document.querySelector('[data-base="wizard"] [id^="sd-preview-"]')?.textContent.trim() ?? '',
      skeleton: [...document.querySelectorAll('[data-slot^="wizard-"][data-enemy]')].find((b) => b.textContent.includes('Skeleton'))?.querySelector('[id^="sd-preview-"]')?.textContent.trim() ?? ''
    })`);
    assert.equal(aim.base, "Ride past: Hit the Base for 1", "Base shows its Ride past preview");
    assert.ok(aim.skeleton && aim.skeleton !== aim.base, "Skeleton shows its own distinct preview");
    assert.equal(aim.prompt, `Choose what to attack. Or take ${coverRule}`, "the Outrider still explains attack and cover after inspecting the hand");
    const targets = await axTree();
    const describes = (preview, other) => (node) => {
      const description = node.description?.value ?? "";
      return enabled(node) && !(node.name?.value ?? "").includes(preview)
        && description.includes(preview) && description.includes(aim.prompt) && !description.includes(other);
    };
    assert.ok(axNamed(targets, "button", /\bBase\b/, describes(aim.base, aim.skeleton)), "the Base description carries its own preview and the aiming prompt");
    assert.ok(axNamed(targets, "button", /\bSkeleton\b/, describes(aim.skeleton, aim.base)), "the Skeleton description carries its own preview and the aiming prompt");
    check("Chrome exposes distinct Base and Skeleton attack previews as accessible descriptions");
    await activateByKey(".table-compare");
    const attackRows = ".table-forecast-dialog[open] .table-target-list button";
    assert.deepEqual(await evaluate(`[...document.querySelectorAll('${attackRows}')].map(b => [b.querySelector('strong').innerText, b.querySelector('.table-target-outcome').innerText])`),
      [["Wizard Base", aim.base], ["Skeleton", aim.skeleton]], "the target picker shows each legal attack with its own public forecast");
    await press("Escape", 27);
    assert.ok(await evaluate("!document.querySelector('.table-forecast-dialog').open && document.activeElement.matches('.table-compare')"),
      "Escape returns to the comparison button with the Outrider still aimed");
    await activateByKey('[data-base="wizard"]');
    await shotShown("Outrider struck the Wizards' Base for 1", "Try fighting instead");
    await activateByKey("#sd-restart");
    assert.ok(await evaluate(`document.activeElement?.matches('[data-own]') && document.activeElement.textContent.includes('Outrider')`), "replay returns keyboard focus to the Outrider");
    await press("Enter", 13);
    assert.deepEqual(await openingPosition(), firstPosition, "replay restores the same hand, board, history and targets");
    await activateByKey(".table-compare");
    await activateByKey(attackRows + ":last-child");
    await shotShown("Outrider attacked Skeleton", "Try riding instead");
    check("Ride and Fight from the same opening deal show their own combat result and offer the other move");
    await activateByKey("#sd-home");
    await wait(shown("showdown-camp"));
    check("Keyboard opens the title Play flow, then the Outrider replay supports attack and return to Camp");
    check("Chrome exposes the challenge and targets, recorded Saloon dialog and results, and replay keyboard focus in its accessibility tree");

    await open("?outrider=case-e");
    await challengeOpens(activateByKey);
    assert.equal(await evaluate(`document.getElementById('sd-boot-hill')?.hidden`), true, "Continue to Boot Hill starts hidden");
    await activateByKey('[data-base="wizard"]');
    await wait(`/Outrider struck the Wizards' Base for 1/.test(document.getElementById('sd-log').textContent) && document.getElementById('sd-boot-hill') && !document.getElementById('sd-boot-hill').hidden`);
    assert.ok(axNamed(await axTree(), "button", /Continue to Boot Hill/, enabled), "Continue to Boot Hill is an enabled named button");
    await activateByKey("#sd-boot-hill");
    await wait(`document.querySelector('#sd-field[data-battlefield="boot-hill"] canvas.sd-world')?.width > 0 && /Boot Hill/.test(document.getElementById('sd-status').textContent) && document.getElementById('sd-boot-hill')?.hidden !== false`);
    assert.equal(await evaluate(`!!document.getElementById('showdown')?.hasAttribute('data-contest-challenge')`), false, "challenge marker no longer applies");
    assert.equal(await evaluate(`!!document.activeElement?.closest('#showdown button:not(:disabled), #showdown [tabindex="0"]:not([aria-disabled="true"])')`), true, "focus is on a usable duel control");
    const bhStatus = await evaluate(`document.getElementById('sd-status').textContent`);
    await activateByKey("#sd-end");
    await wait(`document.getElementById('sd-status').textContent !== ${JSON.stringify(bhStatus)}`);
    clean();
    check("Continue to Boot Hill opens from the finished challenge via keyboard, moves focus to a usable duel control, clears the challenge marker and advances status on End turn");

    await open("3d/?outrider=case-a");
    await challengeOpens(click);
    const enemy = await evaluate(`document.querySelector('[data-slot^="wizard-"][data-enemy]').dataset.slot`);
    await click(`[data-slot="${enemy}"]`);
    await wait(`document.getElementById('sd-log').textContent.includes('Outrider attacked')`);
    check("the /3d/ deep link opens the second case and accepts an attack on a troop");

    // A phone-width challenge replay by pointer: Ride, then Boot Hill, each control on the first screen.
    await send("Emulation.setDeviceMetricsOverride", {width: 375, height: 740, deviceScaleFactor: 1, mobile: true});
    await send("Storage.clearDataForOrigin", {origin: new URL(site).origin, storageTypes: "all"});
    await open("?outrider=case-e&seed=0"); // Use a playable Boot Hill card on turn one.
    await challengeOpens(click);
    await click('[data-base="wizard"]');
    await wait(`/Outrider struck the Wizards' Base for 1/.test(document.getElementById('sd-log').textContent) && !document.getElementById('sd-boot-hill').hidden`);
    const firstScreen = (selector) => evaluate(`(() => { const n = document.querySelector(${JSON.stringify(selector)}), r = n.getBoundingClientRect();
      return scrollY === 0 && r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth && n.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)); })()`);
    for (const control of ["#sd-boot-hill", "#sd-end"]) assert.ok(await firstScreen(control), `375 px: ${control} is on the first screen and on top after the Ride`);
    await click("#sd-boot-hill");
    await wait(`document.querySelector('#sd-field[data-battlefield="boot-hill"] canvas.sd-world')?.width > 0 && document.getElementById('sd-status').textContent === 'Boot Hill · turn 1 · your turn'`);
    assert.equal(await evaluate(`document.getElementById('showdown').hasAttribute('data-contest-challenge')`), false, "375 px: the challenge marker is cleared on Boot Hill");
    assert.equal(await evaluate(`getComputedStyle(document.getElementById('sd-lesson')).clipPath`), "inset(50%)", "375 px: Boot Hill keeps its lesson as screen-reader text");
    assert.ok(await firstScreen("#sd-hand [data-card]:not(:disabled)"), "375 px: a playable Boot Hill hand card is on the first screen");
    assert.equal(await evaluate(`document.querySelector('#sd-field .table-series').checkVisibility()`), false, "375 px: a single solo duel draws no series tally");
    clean();
    await send("Emulation.setDeviceMetricsOverride", {width: 1440, height: 900, deviceScaleFactor: 1, mobile: false});
    check("375 px pointer: the challenge instruction is drawn, Ride shows Continue to Boot Hill on the first screen, and Boot Hill opens with a playable card in view");

    // On a short landscape phone the board, hand and action row share the first screen.
    // Press each control at its actual viewport coordinates.
    await send("Emulation.setDeviceMetricsOverride", {width: 740, height: 375, deviceScaleFactor: 1, mobile: true});
    const shortChallenge = async (activate) => {
      await send("Storage.clearDataForOrigin", {origin: new URL(site).origin, storageTypes: "all"});
      await open("?outrider=case-e&seed=0");
      await waitForChallenge();
      const end = await evaluate(`document.getElementById('sd-end').getBoundingClientRect().top + scrollY`);
      await selectOutrider(activate);
      return end;
    };
    // After the attack has played: Continue to Boot Hill sits under the instruction, clear of the header, turn
    // line, targets, action row and hand as they are on screen now, and stays on screen at the current scroll.
    const handoff = async (attack) => {
      await wait(`document.getElementById('sd-log').textContent.includes(${JSON.stringify(attack)}) && ${shown("sd-boot-hill")}`);
      const at = await evaluate(`(() => {
        const box = (n) => { const r = n.getBoundingClientRect(); return {top: r.top, bottom: r.bottom, left: r.left, right: r.right}; };
        const visible = (n) => n.getClientRects().length && !n.hidden && n.getBoundingClientRect().bottom > 0 && n.getBoundingClientRect().top < innerHeight;
        return {go: box(document.getElementById('sd-boot-hill')), lesson: box(document.getElementById('sd-lesson')),
          others: [...document.querySelectorAll('#showdown > header button, #sd-field > .table-turn, #sd-board button:not(:disabled), #sd-actions button:not(#sd-boot-hill), #sd-hand [data-card]')].filter(visible).map(box)};
      })()`);
      assert.ok(at.go.top >= at.lesson.bottom, `740 x 375: Continue to Boot Hill is below the instruction: ${JSON.stringify(at)}`);
      for (const other of at.others) assert.ok(other.bottom <= at.go.top || other.top >= at.go.bottom || other.right <= at.go.left || other.left >= at.go.right,
        `740 x 375: Continue to Boot Hill covers no control: ${JSON.stringify({go: at.go, other})}`);
    };
    // Boot Hill keeps its own layout: no challenge marker, Continue gone and no longer pinned, the lesson back to
    // screen-reader text, End turn back in its row where the challenge had it. Then one card from the hand is played.
    const bootHill = async (end) => {
      await wait(`document.querySelector('#sd-field[data-battlefield="boot-hill"] canvas.sd-world')?.width > 0 && document.getElementById('sd-status').textContent === 'Boot Hill · turn 1 · your turn'`);
      const layout = await evaluate(`({challenge: document.getElementById('showdown').hasAttribute('data-contest-challenge'), hidden: document.getElementById('sd-boot-hill').hidden,
        position: getComputedStyle(document.getElementById('sd-boot-hill')).position, lesson: getComputedStyle(document.getElementById('sd-lesson')).clipPath,
        end: document.getElementById('sd-end').getBoundingClientRect().top + scrollY})`);
      assert.deepEqual(layout, {challenge: false, hidden: true, position: "static", lesson: "inset(50%)", end}, "740 x 375: Boot Hill returns to its normal control layout");
      assert.equal(await evaluate(`document.getElementById('sd-restart').textContent`), "Restart this duel", "Boot Hill restores its ordinary restart control");
    };
    const played = (hand) => wait(`document.querySelectorAll('#sd-hand [data-card]').length === ${hand - 1} && document.getElementById('sd-status').textContent === 'Boot Hill · turn 1 · your turn'`);
    const handCount = () => evaluate(`document.querySelectorAll('#sd-hand [data-card]').length`);

    // Pointer: Ride from the first screen, then Continue where it is drawn, at scroll 0.
    let end = await shortChallenge(pressSeen);
    await pressSeen('[data-base="wizard"]');
    await handoff("Outrider struck the Wizards' Base for 1");
    const pointer = await seen("#sd-boot-hill");
    assert.ok(pointer.scrollY === 0 && pointer.onScreen, `740 x 375 pointer: after the Ride, Continue to Boot Hill is on the first screen: ${JSON.stringify(pointer)}`);
    await pressSeen("#sd-boot-hill");
    await bootHill(end);
    let hand = await handCount();
    for (const selector of ["#sd-end", "#sd-hand [data-card]:not(:disabled)"]) {
      assert.ok(await firstScreen(selector), `740 x 375: ${selector} is on top and reachable before scrolling`);
    }
    await pressSeen("#sd-hand [data-card]:not(:disabled)");
    await played(hand);
    clean();
    check(`740 x 375 pointer: after the Ride, Continue to Boot Hill is on the first screen (y ${pointer.top}-${pointer.bottom}, scroll 0), under the instruction and clear of every control; Boot Hill keeps its control row and takes a card on the first screen`);

    // Keyboard: Fight, then Tab to Continue, which is on screen while focused; Enter on the focused card plays it.
    end = await shortChallenge(activateByKey);
    await activateByKey(`[data-slot="${await evaluate(`document.querySelector('[data-slot^="wizard-"][data-enemy]').dataset.slot`)}"]`);
    await handoff("Outrider attacked");
    await tabTo("#sd-boot-hill");
    const keyed = await seen("#sd-boot-hill");
    assert.ok(keyed?.onScreen, `740 x 375 keyboard: focused Continue to Boot Hill is on screen: ${JSON.stringify(keyed)}`);
    await press("Enter", 13);
    await bootHill(end);
    assert.ok(await evaluate(`document.activeElement?.matches('#sd-hand [data-card]:not(:disabled)')`), "740 x 375 keyboard: Boot Hill focuses a playable card");
    hand = await handCount();
    await press("Enter", 13);
    await played(hand);
    clean();
    await send("Emulation.setDeviceMetricsOverride", {width: 1440, height: 900, deviceScaleFactor: 1, mobile: false});
    check(`740 x 375 keyboard: after the Fight, Tab reaches Continue to Boot Hill on screen (y ${keyed.top}-${keyed.bottom}, scroll ${keyed.scrollY}); Boot Hill keeps its control row and Enter plays the focused card`);

    // Wider landscape phones (up to 960 x 480) get the same compact layout, so the duel starts with the hand in view.
    for (const [width, height] of [[844, 390], [932, 430]]) {
      await send("Emulation.setDeviceMetricsOverride", {width, height, deviceScaleFactor: 1, mobile: true});
      await open("?practice=0");
      await wait("document.querySelector('#sd-hand [data-card]:not(:disabled)')?.checkVisibility() && !document.querySelector('#showdown .sd-world')?.dataset.motion");
      for (const selector of ["#sd-end", "#sd-hand [data-card]:not(:disabled)"]) {
        assert.ok(await firstScreen(selector), `${width} x ${height}: ${selector} is on top and reachable before scrolling`);
      }
    }
    clean();
    await send("Emulation.setDeviceMetricsOverride", {width: 1440, height: 900, deviceScaleFactor: 1, mobile: false});
    check("844 x 390 and 932 x 430: End turn and a playable hand card are on the first screen, as at 740 x 375");
  } finally {
    cdp?.close();
    // Chrome helpers can inherit stderr and keep Node alive after the browser exits.
    child.stderr.destroy();
    if (child.exitCode === null) {
      const exited = new Promise((resolve) => child.once("exit", resolve));
      child.kill("SIGTERM");
      await Promise.race([exited, sleep(5000)]);
      if (child.exitCode === null) child.kill("SIGKILL");
    }
    await rm(profile, {recursive: true, force: true, maxRetries: 5});
  }
}

function connect(url) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url);
    const waiting = new Map(), listeners = new Set();
    let next = 0, closed;
    const opening = setTimeout(() => disconnect(new Error("Chrome DevTools did not connect in 20 s")), 20000);
    function disconnect(error) {
      if (closed) return;
      closed = error;
      clearTimeout(opening);
      reject(error);
      for (const entry of waiting.values()) entry.reject(error);
      waiting.clear();
      ws.close();
    }
    ws.addEventListener("message", ({data}) => {
      const message = JSON.parse(data);
      if (message.id === undefined) { for (const listener of listeners) listener(message); return; }
      const entry = waiting.get(message.id);
      if (message.error) entry?.reject(new Error(`${entry.method}: ${message.error.message}`));
      else entry?.resolve(message.result);
    });
    ws.addEventListener("error", () => disconnect(new Error("Chrome DevTools WebSocket failed")));
    ws.addEventListener("close", () => disconnect(new Error("Chrome DevTools disconnected")));
    ws.addEventListener("open", () => {
      if (closed) return;
      clearTimeout(opening);
      resolve({
        async send(method, params = {}, sessionId) {
          if (closed) throw closed;
          const id = ++next;
          const response = new Promise((ok, fail) => {
            waiting.set(id, {resolve: ok, reject: fail, method});
            ws.send(JSON.stringify({id, method, params, ...(sessionId ? {sessionId} : {})}));
          });
          const timer = setTimeout(() => waiting.get(id)?.reject(new Error(`Chrome timed out: ${method}`)), 20000);
          try { return await response; } finally { clearTimeout(timer); waiting.delete(id); }
        },
        on: (listener) => listeners.add(listener),
        close: () => disconnect(new Error("Chrome DevTools connection closed by the Pages check")),
      });
    });
  });
}
