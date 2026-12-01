// Invoked by the Pages CDP harness, both with --browser and on its own with --replay-only.
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {readFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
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
    files.items.add(new File([${JSON.stringify(JSON.stringify(pair))}], 'incompatible.json'));
    input.files = files.files;
    input.dispatchEvent(new Event('change'));
  })()`);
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
  return {firstDivergence: result.firstDivergence, move, ...outcomes};
}
