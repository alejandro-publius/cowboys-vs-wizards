// Invoked by the Pages CDP harness, both with --browser and on its own with --replay-only.
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {readFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {gunzipSync} from "node:zlib";
import {record} from "../../scripts/billy-replay-engine.mjs";
import {EVENTS} from "../../src/game/showdown/contract.js";

const root = fileURLToPath(new URL("../../", import.meta.url));
const fixture = fileURLToPath(new URL("../../proof/replays/billy-attack.json", import.meta.url));
const sides = ["baseline", "candidate"];

function checkSeat(view) {
  assert.equal(view.viewer, "cowboy");
  assert.ok(!("seed" in view));
  for (const side of ["cowboy", "wizard"]) assert.ok(!("deck" in view.sides[side]));
  for (const zone of ["hand", "traps"]) assert.ok(!(zone in view.sides.wizard));
}

async function checkBalanceLab({open, evaluate, wait, activateByKey, send}, recorded) {
  const resultVisible = "document.querySelector('#lab-result')?.hidden === false";
  const sampleLink = "document.querySelector('#lab-sample a')?.href";
  await open("replay/?lab=showdown");
  const shot = await evaluate(sampleLink);
  assert.ok(shot, "the Billy sample link is shown before the result");
  assert.equal(shot, await evaluate("document.querySelector('#replay-link').href"),
    "the Billy sample opens the canonical Replay Inspector link");
  assert.equal(new URL(shot).hash, "#move=23");
  await activateByKey("#lab-form button");
  await wait(resultVisible);
  await activateByKey("#lab-example a");
  await wait("document.querySelector('#source-name')?.textContent === 'Seed 726421019 · Cowboy first'");
  assert.deepEqual(await evaluate("window.showdownReplayComparison"), recorded,
    "a newly simulated duel reproduces every move and both outcomes of the pinned fixture");

  const displayedPairs = () => evaluate(`Array.from(document.querySelectorAll('.lab-pairs tbody tr'), row =>
    Array.from(row.cells, cell => cell.textContent.toLowerCase().replace(/^(cowboy|wizard)s$/, '$1')))`);
  const archive = gunzipSync(readFileSync(new URL("../../docs/evidence/billy-seat-audit/outcomes.csv.gz", import.meta.url)));
  const expected = archive.toString("utf8").split("\n").slice(1, 33).map(line => line.split(",").slice(0, 4));
  await open("replay/?lab=showdown&seed=901010000");
  await wait(resultVisible);
  assert.deepEqual(await displayedPairs(), expected, "both opening seats match the archived Billy audit on all 16 seeds");
  assert.equal(await evaluate("document.querySelector('#lab-finding').textContent"), "5 of 32 matchups changed winner");

  await open("replay/?lab=poker&seed=501");
  const sampleHand = new URL(await evaluate(sampleLink));
  assert.ok(sampleHand.pathname.endsWith("/poker/"), "the sample hand opens Poker before the result");
  assert.equal(sampleHand.searchParams.get("seed"), "501");
  assert.equal(sampleHand.searchParams.get("first"), "cowboy");
  await wait(resultVisible);
  const poker = JSON.parse(execFileSync(process.execPath, ["apps/boot-hill-poker/balance-evidence.mjs", "standard"],
    {cwd: root, encoding: "utf8"})).holdout.slice(0, 32);
  assert.deepEqual(await displayedPairs(), poker.map(row =>
    [String(row.seed), row.first, row.baseline.winner, row.candidate.winner]), "Poker matches its CLI producer row for row");
  const firstChange = poker.find(row => row.baseline.winner !== row.candidate.winner);
  const hand = new URL(await evaluate("document.querySelector('#lab-example a').href"));
  assert.ok(hand.pathname.endsWith("/poker/"));
  assert.equal(hand.searchParams.get("seed"), String(firstChange.seed));
  assert.equal(hand.searchParams.get("first"), firstChange.first);
  await send("Emulation.setDeviceMetricsOverride", {width: 375, height: 667, deviceScaleFactor: 1, mobile: true});
  assert.ok(await evaluate("document.documentElement.scrollWidth <= innerWidth"), "the comparison fits a phone viewport");
  await send("Emulation.setDeviceMetricsOverride", {width: 1440, height: 900, deviceScaleFactor: 1, mobile: false});

  await open("replay/?lab=showdown&seed=4294967295");
  await wait("document.querySelector('#lab-status')?.textContent.includes('4294967280')");
  assert.ok(await evaluate("document.querySelector('#lab-result').hidden && !document.querySelector('#lab-seed').disabled"),
    "a batch that would wrap around the 32-bit seeds can be corrected");
}

export async function checkReplayInspector({open, evaluate, wait, send, press, tabTo, activateByKey, axTree, requests}) {
  const cli = JSON.parse(execFileSync(process.execPath, ["scripts/showdown-replay.mjs", "--billy"],
    {cwd: root, encoding: "utf8", maxBuffer: 32 * 1024 * 1024}));
  const expected = cli.comparison ?? cli;
  const start = requests.length;
  await open("replay/#move=0");
  const documentUrl = await evaluate("location.origin + location.pathname");
  const httpRequests = requests.slice(start).filter(url => /^https?:/.test(url)).map(url => url.split("#")[0]);
  assert.deepEqual([...new Set(httpRequests)], [documentUrl], "the HTML contains the engines, sample and UI");
  const result = await evaluate("window.showdownReplayComparison");
  assert.ok(result, "the browser ran the bundled Billy pair");
  assert.deepEqual(result.firstDivergence, expected.firstDivergence && {
    index: expected.firstDivergence.index, kind: expected.firstDivergence.kind,
  });
  assert.ok(result.firstDivergence?.index >= 0, "the Billy pair diverges on a recorded action");
  const {index} = result.firstDivergence;
  const move = index + 1;
  const outcomes = {};
  for (const side of sides) {
    const arm = result[side], reference = expected[side];
    const {initialView, steps, result: ending} = reference;
    assert.deepEqual(arm, {initialView, steps: steps.map(({turn, actionType, events, view}) =>
      ({turn, actionType, events, view})), result: ending}, `${side} matches the CLI at every move`);
    checkSeat(arm.initialView);
    for (const step of arm.steps) {
      checkSeat(step.view);
      for (const event of step.events) {
        const spec = EVENTS[event.type];
        assert.ok(Object.keys(event).every(key => key === "type" || (spec.fields.includes(key) && !spec.hidden?.includes(key))),
          `public ${event.type} fields`);
      }
    }
    const step = arm.steps[index];
    const hit = step.events.find(event => event.type === "attack");
    assert.deepEqual([step.turn, hit?.cardId, hit?.target, hit?.targetLeft],
      [record.turn, record.attackerId, record.targetId, record[side].targetOrbsAfter], `${side} Billy attack`);
    outcomes[side] = {winner: arm.result.winner, endTurn: arm.steps.at(-1).view.turn};
    assert.deepEqual(outcomes[side], {winner: record[side].winner, endTurn: record[side].endTurn});
    const faction = arm.result.winner === "cowboy" ? "Cowboys" : "Wizards";
    assert.equal(await evaluate(`document.querySelector('#${side} .ending strong').innerText`),
      `${faction} win · Turn ${outcomes[side].endTurn}`);
  }
  const tree = await axTree();
  for (const [role, name] of [["region", "Baseline"], ["region", "Candidate"], ["slider", "Replay move"]]) {
    assert.ok(tree.some(node => node.role?.value === role && node.name?.value === name), `${role} named ${name}`);
  }
  assert.ok(await evaluate("document.querySelector('#previous').disabled && document.querySelector('#move').value === '0'"));
  await activateByKey("#jump");
  await wait(`location.hash === '#move=${move}'`);
  const before = result.baseline.steps[index - 1]?.view ?? result.baseline.initialView;
  const slot = before.sides.wizard.board.findIndex(troop => troop?.cardId === record.targetId);
  assert.ok(slot >= 0, "Bone Wall occupied a slot before Billy attacked");
  const change = await evaluate(`(() => {
    const sheet = document.querySelector("#difference");
    const row = [...sheet.querySelectorAll("tbody tr")].find(tr => tr.cells[0].textContent === "Wizards · Slot ${slot + 1}");
    return sheet.hidden || !row ? [] : [...row.cells].slice(1).map(cell => cell.innerText);
  })()`);
  assert.equal(change[0], "Empty", "the original rule clears Bone Wall in the first-divergence comparison");
  assert.match(change[1], /Bone Wall\s+1 orb\b/, "the proposed rule keeps Bone Wall in that same comparison");
  for (const side of sides) {
    const panel = `document.querySelector('#${side}')`;
    assert.match(await evaluate(`${panel}.querySelector('.events').innerText`), /Billy.*Bone Wall/i);
    const troop = await evaluate(`${panel}.querySelector('tbody').rows[${slot + 1}].cells[2].innerText`);
    assert.match(troop, side === "baseline" ? /^Empty$/ : /Bone Wall\s+1 orb\b/);
    assert.deepEqual(await evaluate(`JSON.parse(${panel}.querySelector('pre').textContent).events`), result[side].steps[index].events);
  }
  await activateByKey("#previous");
  await wait(`location.hash === '#move=${move - 1}'`);
  assert.ok(await evaluate("document.querySelector('#difference').hidden"), "stepping back clears the first-divergence comparison");
  await tabTo("#move");
  await press("Home", 36);
  await press("ArrowRight", 39);
  await press("ArrowRight", 39);
  assert.equal(await evaluate("location.hash"), "#move=2", "ordinary keys update the share link immediately");
  const scrub = await evaluate(`(async () => {
    const range = document.querySelector("#move");
    const original = history.replaceState;
    let writes = 0;
    history.replaceState = function (...args) { writes++; return original.apply(this, args); };
    const go = n => { range.value = n; range.dispatchEvent(new Event("input")); };
    try {
      for (let i = 0; i < 300; i++) go(i % 2);
      go(7);
      await new Promise(resolve => setTimeout(resolve, 650));
      return {writes, shown: range.value, hash: location.hash};
    } finally { history.replaceState = original; }
  })()`);
  assert.equal(scrub.shown, "7");
  assert.equal(scrub.hash, "#move=7", "a copied link opens the move shown after scrubbing");
  assert.ok(scrub.writes < 50, "rapid slider input is grouped before writing browser history");
  await open(`replay/#move=${move}`);
  await wait(`Number(document.querySelector('#move').value) === ${move}`);
  await tabTo("#move");
  await press("End", 35);
  const last = Math.max(result.baseline.steps.length, result.candidate.steps.length);
  await wait(`location.hash === '#move=${last}' && document.querySelector('#next').disabled`);
  const shorter = result.baseline.steps.length < last ? "baseline" : "candidate";
  assert.equal(await evaluate(`document.querySelector('#${shorter} .events').innerText`), "No further recorded actions.");

  const networkStart = requests.length;
  const {root: doc} = await send("DOM.getDocument");
  const {nodeId} = await send("DOM.querySelector", {nodeId: doc.nodeId, selector: "#pair-file"});
  await send("DOM.setFileInputFiles", {nodeId, files: [fixture]});
  await wait(`document.querySelector('#source-name').textContent === 'billy-attack.json' && location.hash === '#move=${move}&source=local'`);
  assert.deepEqual(await evaluate("window.showdownReplayComparison"), result, "imported fixture replays identically");
  const loadJson = pair => evaluate(`(() => {
    const input = document.querySelector('#pair-file'), files = new DataTransfer();
    files.items.add(new File([${JSON.stringify(JSON.stringify(pair))}], 'test-replay.json'));
    input.files = files.files;
    input.dispatchEvent(new Event('change'));
  })()`);
  await evaluate("location.hash = '#move=7&source=local'");
  await wait("document.querySelector('#pending-file').hidden === false && window.showdownReplayComparison === null");
  const shorterPair = JSON.parse(readFileSync(fixture, "utf8"));
  for (const side of sides) shorterPair[side].actions = shorterPair[side].actions.slice(0, 12);
  await loadJson(shorterPair);
  await wait("document.querySelector('#move').value === '7' && document.querySelector('#move').max === '12'");
  await send("DOM.setFileInputFiles", {nodeId, files: [fixture]});
  await wait("document.querySelector('#source-name').textContent === 'billy-attack.json'");
  const invalid = JSON.parse(readFileSync(fixture, "utf8"));
  invalid.baseline.setup = null;
  await loadJson(invalid);
  await wait("document.querySelector('#import-error').innerText.includes('setup and accepted actions')");
  await loadJson({baseline: {schemaVersion: 1, ruleset: "unbundled"}});
  await wait("document.querySelector('#import-error').innerText.includes('baseline ruleset')");
  assert.deepEqual(await evaluate("window.showdownReplayComparison"), result, "a rejected file preserves the loaded replay");
  assert.deepEqual(requests.slice(networkStart).filter(url => /^https?:/.test(url)), [], "imports stay browser-local");
  await send("Page.reload");
  await wait("document.querySelector('#pending-file')?.hidden === false && window.showdownReplayComparison === null");
  await activateByKey("#restore");
  await wait(`location.hash === '#move=${move}' && !document.querySelector('#comparison').hidden`);
  // A broken deal link still accepts a local file. Restoring must then open the real bundled sample.
  await open("replay/?deal=bad#move=3");
  await wait("document.querySelector('#source-name').textContent === 'Replay unavailable'");
  assert.equal(await evaluate("document.querySelector('#restore').hidden"), false, "the failed deal offers the bundled sample");
  await loadJson(JSON.parse(readFileSync(fixture, "utf8")));
  await wait("window.showdownReplayComparison !== null && location.hash === '#move=3&source=local'");
  await activateByKey("#restore");
  await wait("window.showdownReplayComparison != null && document.querySelector('#source-name').textContent === 'Billy and Bone Wall' && !location.search");
  assert.deepEqual(await evaluate("window.showdownReplayComparison"), result, "recovered the sample from an invalid deal URL");

  await checkBalanceLab({open, evaluate, wait, activateByKey, send}, result);
  return {firstDivergence: result.firstDivergence, move, ...outcomes};
}
