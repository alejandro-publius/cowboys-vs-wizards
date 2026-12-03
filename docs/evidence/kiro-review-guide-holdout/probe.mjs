import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {spawn} from "node:child_process";
import {mkdtemp, readFile, rm, writeFile} from "node:fs/promises";
import {createServer} from "node:http";
import {tmpdir} from "node:os";
import {join, resolve} from "node:path";
import {pathToFileURL} from "node:url";

const base = "7d3df2bab010b19debe3f9fa1952de5ba5b3ed8b";
const archived = "eedab9385931e093e156fdb7885c470eb2ec64eb";
const load = filename => import(pathToFileURL(resolve(filename)));
const sha = value => createHash("sha256").update(value).digest("hex");
const temp = await mkdtemp(join(tmpdir(), "showdown-holdout-"));

function node(args, {input = "", env = process.env} = {}) {
  return new Promise((done, fail) => {
    const child = spawn(process.execPath, args, {env, stdio: ["pipe", "pipe", "pipe"]});
    let stdout = "", stderr = "";
    child.stdout.setEncoding("utf8").on("data", chunk => { stdout += chunk; });
    child.stderr.setEncoding("utf8").on("data", chunk => { stderr += chunk; });
    child.on("error", fail);
    child.on("close", code => done({code, stdout, stderr}));
    child.stdin.end(input);
  });
}

async function bytes() {
  const {writeBuildIdentity} = await load("scripts/write-build-identity.mjs");
  const result = [];
  for (const html of [Buffer.from("<title>Café</title>"), Buffer.from('<meta charset="windows-1252"><title>Café</title>', "latin1")]) {
    await writeFile(join(temp, "index.html"), html);
    const receipt = await writeBuildIdentity({dir: temp, commit: base});
    result.push(receipt.indexHtmlSha256 === sha(html));
  }
  return result;
}

async function commit() {
  await writeFile(join(temp, "index.html"), "<title>Showdown</title>");
  const run = args => node(["scripts/write-build-identity.mjs", "--dir", temp, ...args], {env: {...process.env, GITHUB_SHA: archived}});
  async function recorded(args) {
    const result = await run(args);
    assert.equal(result.code, 0, result.stderr);
    return JSON.parse(await readFile(join(temp, "build.json"), "utf8")).commit;
  }
  return [await recorded(["--commit", base]) === base, await recorded([]) === archived, (await run(["--commit", ""])).code];
}

async function aliases() {
  const html = "<title>Showdown</title>", stale = "<title>Earlier build</title>";
  const manifest = {version: 1, commit: base, builtAt: "2026-12-02T00:00:00.000Z", indexHtmlSha256: sha(html)};
  let stalePath = null;
  const server = createServer((req, res) => {
    const path = new URL(req.url, "http://localhost").pathname;
    const body = path === "/game/build.json"
      ? JSON.stringify({...manifest, indexHtmlSha256: stalePath === path ? sha(stale) : manifest.indexHtmlSha256})
      : stalePath === path ? stale : html;
    res.end(body);
  });
  await new Promise(done => server.listen(0, "127.0.0.1", done));
  try {
    const vector = [];
    for (stalePath of [null, "/game/3d/index.html", "/game/second/index.html", "/game/index.html", "/game/build.json"]) {
      const r = await node(["scripts/verify-build-identity.mjs", "--url", "http://127.0.0.1:" + server.address().port + "/game/",
        "--commit", base, "--html-sha256", sha(html), "--alias", "3d/", "--alias", "second/", "--attempts", "1"]);
      if (r.code) assert.match(r.stderr, /did not match the expected release/);
      vector.push(r.code);
    }
    return vector;
  } finally {
    await new Promise(done => server.close(done));
  }
}

async function rng() {
  const {engineIds, provenance} = await load("scripts/balance-evidence.mjs");
  const modern = engineIds(base), historical = engineIds(archived);
  assert.ok(modern.rngBlob && historical.rngBlob === undefined);
  const {rngBlob, ...without} = modern;
  return [[base, modern], [base, without], [base, {...modern, rngBlob: "0".repeat(40)}], [archived, historical]]
    .map(([commitId, engine]) => provenance({commit: commitId, engine}).problems.length);
}

async function witness() {
  const {checkFieldTrial} = await load("src/ui/field-trial-replay.js");
  const {TYPES} = await load("src/game/showdown/cards.js");
  const card = "cowboy-billy", from = TYPES[card].attack;
  const change = {card, field: "attack", from, to: from + 1};
  const id = "7d3df2b" + "0".repeat(33), matching = "a".repeat(64), other = "b".repeat(64);
  const inputs = {deals: [7], bot: "test"};
  const line = (label, winner) => ({winner, endTurn: 3, events: [{turn: 1, label}]});
  const fresh = {base: id, pass: true, inputs, change, blocks: [], recordSha256: matching};
  const saved = {schema: 1, base: id, inputs, change, seed: 7, first: "cowboy", turn: 1, matchedEvents: 0,
    baseline: line("Original attack", "cowboy"), candidate: line("Candidate attack", "wizard")};
  const patches = [{}, {base: "7d3df2b" + "1".repeat(33)}, {base: "1".repeat(40)}, {fresh: matching},
    {fresh: {recordSha256: matching}}, {fresh: other}, {fresh: {recordSha256: "malformed"}}];
  return patches.map(patch => {
    const result = checkFieldTrial({fresh, witness: {...saved, ...patch}});
    return result.ok ? "shown" : result.reason;
  });
}

async function registry() {
  const {resolveReplayEngines} = await load("src/game/showdown/replay-schema.js");
  const original = {commit: base, variant: "original"};
  const proposal = {commit: base, variant: "test-card-test-only", cardSha256: "a".repeat(64), proposalSeal: "b".repeat(64)};
  const reordered = Object.fromEntries(Object.entries(proposal).reverse());
  const engines = {first: {ruleset: original, tag: "original"}, second: {ruleset: proposal, tag: "candidate"}};
  function recording(ruleset) {
    return {schemaVersion: 1, ruleset, setup: {seed: 1, options: {}, deckIds: {cowboy: "starter-cowboy", wizard: "starter-wizard"}}, actions: []};
  }
  return [proposal, reordered, original, {...proposal, cardSha256: "c".repeat(64)}].map(ruleset => {
    try { return resolveReplayEngines({baseline: recording(original), candidate: recording(ruleset)}, engines).candidate.tag; }
    catch (error) { assert.match(error.message, /Unsupported ruleset at candidate/); return "rejected"; }
  });
}

async function billy() {
  const replay = (args, input) => node(["scripts/showdown-replay.mjs", ...args], {input});
  const shrink = await replay(["--billy", "--minimize"]);
  assert.equal(shrink.code, 0, shrink.stderr);
  const pair = JSON.parse(shrink.stdout);
  const repeat = await replay(["--pair", "-", "--rulesets", "billy"], JSON.stringify(pair));
  assert.equal(repeat.code, 0, repeat.stderr);
  return [pair.baseline.ruleset.variant, pair.candidate.ruleset.variant, pair.baseline.actions.length, pair.candidate.actions.length,
    JSON.parse(repeat.stdout).firstDivergence];
}

const probes = {bytes, commit, aliases, rng, witness, registry, billy};
try {
  assert.ok(Object.hasOwn(probes, process.argv[2]));
  console.log(JSON.stringify(await probes[process.argv[2]]()));
} finally {
  await rm(temp, {recursive: true, force: true});
}
