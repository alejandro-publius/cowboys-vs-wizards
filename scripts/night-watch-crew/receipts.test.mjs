// KNA-05: the conductor's receipt check retains valid results and lists only stale items for rerun.
// Data and git reads, plus one worker run against stub-chrome.mjs; no real browser. That run builds
// the candidate graybox, so it needs npm ci. Run: node --test scripts/night-watch-crew/receipts.test.mjs
import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {mkdtemp, readFile, rm, writeFile} from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import {test} from "node:test";
import {fileURLToPath} from "node:url";
import {RECEIPT_SCHEMA, checkReceipts, compareObservations, git, loadOrder, sha256, sourcesAt, workerDigest} from "./receipts.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = git(here, ["rev-parse", "--show-toplevel"]);
const orderFile = path.join(here, "boot-hill-cancel.order.json");
const loaded = loadOrder(orderFile);
const worker = workerDigest();
const observation = {repeatsTurnAnnouncement: true, statusMutations: 1, statusBefore: "Practice: Boot Hill · turn 3 · your turn",
  statusAfter: "Practice: Boot Hill · turn 3 · your turn", cancelHiddenAfter: true, promptAfter: "First play cards"};

const receipt = (item, overrides = {}) => {
  const commit = overrides.commit ?? loaded.order.items[item].commit;
  return {schema: RECEIPT_SCHEMA, item, case: loaded.order.case.id, commit, order: {sha256: loaded.digest},
    worker: {sha256: worker}, sources: sourcesAt(repo, commit), observation, ...overrides};
};
const entries = (base, cand) => ({
  ...(base && {baseline: {bytes: typeof base === "string" ? base : JSON.stringify(base)}}),
  ...(cand && {candidate: {bytes: typeof cand === "string" ? cand : JSON.stringify(cand)}}),
});
const decide = (base, cand) => checkReceipts(entries(base, cand), loaded, {repo, worker});

test("two receipts on the intended commits are complete and need no rerun", () => {
  const d = decide(receipt("baseline"), receipt("candidate"));
  assert.equal(d.complete, true);
  assert.deepEqual(d.rerun, []);
});

test("a candidate played on a stale commit is the only item listed for rerun; the baseline is retained as is", () => {
  const base = JSON.stringify(receipt("baseline"));
  const d = decide(base, receipt("candidate", {commit: loaded.order.trial.staleCandidate}));
  assert.deepEqual(d.rerun, ["candidate"]);
  assert.equal(d.items.baseline.verdict, "valid");
  assert.equal(d.items.baseline.sha256, sha256(base));
  assert.match(d.items.candidate.reasons[0], /^played efe72344783/);
});

test("a receipt from another order, case or worker version is stale", () => {
  for (const overrides of [{order: {sha256: "0".repeat(64)}}, {case: "other-case"}, {worker: {sha256: "f".repeat(64)}}]) {
    assert.deepEqual(decide(receipt("baseline"), receipt("candidate", overrides)).rerun, ["candidate"], JSON.stringify(overrides));
  }
});

test("a worker error or a missing receipt is stale", () => {
  assert.deepEqual(decide(receipt("baseline"), receipt("candidate", {observation: {error: "timed out"}})).rerun, ["candidate"]);
  assert.deepEqual(decide(receipt("baseline"), null).rerun, ["candidate"]);
});

test("a receipt filed under the other item is stale for the slot it was filed in", () => {
  const d = decide(receipt("baseline"), receipt("baseline"));
  assert.deepEqual(d.rerun, ["candidate"]);
});

test("sources that disagree with git block the result instead of being rerun", () => {
  const sources = {...sourcesAt(repo, loaded.order.items.candidate.commit), "src/ui/showdown-screen.js": "0".repeat(40)};
  const d = decide(receipt("baseline"), receipt("candidate", {sources}));
  assert.equal(d.items.candidate.verdict, "rejected");
  assert.deepEqual(d.blocked, ["candidate"]);
  assert.equal(d.complete, false);
});

test("unreadable receipts are malformed", () => {
  const d = decide("{not json", receipt("candidate"));
  assert.equal(d.items.baseline.verdict, "malformed");
  assert.deepEqual(d.blocked, ["baseline"]);
});

test("the order refuses equal or abbreviated commits", async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "nw-crew-order-"));
  const bad = (items) => { const f = path.join(dir, `${Object.keys(items).length}-${Math.random()}.json`); return writeFile(f, JSON.stringify({...loaded.order, items})).then(() => f); };
  const same = loaded.order.items.baseline;
  await assert.rejects(async () => loadOrder(await bad({baseline: same, candidate: same})), /must differ/);
  await assert.rejects(async () => loadOrder(await bad({baseline: {commit: "1b2136f"}, candidate: loaded.order.items.candidate})), /full SHA/);
});

test("observations are compared on the player-facing fields", () => {
  assert.deepEqual(compareObservations(observation, {...observation}), {same: true, differences: []});
  assert.deepEqual(compareObservations(observation, {...observation, repeatsTurnAnnouncement: false, statusMutations: 0}).differences,
    ["repeatsTurnAnnouncement", "statusMutations"]);
});

test("a receipt on the right revision still needs the observed interaction", () => {
  const incomplete = receipt("candidate", {observation: {}});
  const decision = decide(receipt("baseline"), incomplete);
  assert.equal(decision.complete, false);
  assert.deepEqual(decision.blocked, ["candidate"]);
  assert.match(decision.items.candidate.reasons[0], /measured cancel interaction/);
});

// Both native replacement workers ended with Node exit 13 at night-watch-crew.mjs:156 and no receipt.
// A browser that goes away during a DevTools command must still leave a receipt the check can act on.
test("a worker whose browser exits mid-command writes an error receipt instead of exiting 13", async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "nw-crew-stub-"));
  try {
    const quote = (s) => `'${s.replaceAll("'", "'\\''")}'`;
    const chrome = path.join(dir, "chrome");
    await writeFile(chrome, `#!/bin/sh\nexec ${quote(process.execPath)} ${quote(path.join(here, "stub-chrome.mjs"))} "$@"\n`, {mode: 0o755});
    const out = path.join(dir, "candidate.receipt.json");
    // TMPDIR keeps the worker's build and browser profile inside dir, even if the worker dies.
    const run = spawnSync(process.execPath, [path.join(here, "night-watch-crew.mjs"), "work", "--order", orderFile, "--item", "candidate", "--out", out],
      {encoding: "utf8", env: {...process.env, CHROME: chrome, TMPDIR: dir}, timeout: 60000});
    assert.equal(run.status, 1, `worker exit ${run.status ?? run.signal}: ${run.stderr.trim()}`);
    const bytes = await readFile(out, "utf8");
    assert.match(JSON.parse(bytes).observation.error, /^Target\.createTarget: DevTools WebSocket closed/);
    assert.deepEqual(decide(receipt("baseline"), bytes).rerun, ["candidate"]);
  } finally {
    await rm(dir, {recursive: true, force: true});
  }
});
