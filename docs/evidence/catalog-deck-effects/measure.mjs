// Compare whole-deck match outcomes, pairing both seats and both arms by seed.
import assert from "node:assert/strict";
import {readFileSync, readdirSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {reportProblems} from "../../../scripts/balance-evidence.mjs";

const receipts = new URL("../../../reports/balance/", import.meta.url);
function readArm(file) {
  const arm = JSON.parse(readFileSync(new URL(file, receipts), "utf8"));
  assert.deepEqual(reportProblems(arm), []);
  return arm;
}
const control = readArm("catalog-drawn-control.json");
const rows = [];
for (const file of readdirSync(fileURLToPath(receipts)).sort()) {
  if (!file.startsWith("catalog-drawn-") || file === "catalog-drawn-control.json" || !file.endsWith(".json")) continue;
  const arm = readArm(file);
  for (const key of ["commit", "bot", "seeds", "seatOrder"]) assert.deepEqual(arm[key], control[key]);
  const card = arm.cardStudy.focus, owner = arm.perCard[card].side;
  const changes = [];
  for (let i = 0; i < control.games; i += 2) {
    let delta = 0;
    for (const seat of [i, i + 1]) {
      delta += Number(arm.outcomes[seat] === owner[0]) - Number(control.outcomes[seat] === owner[0]);
    }
    changes.push(delta / 2);
  }
  const n = changes.length;
  const mean = changes.reduce((sum, x) => sum + x, 0) / n;
  const squaredErrors = changes.reduce((sum, x) => sum + (x - mean) ** 2, 0);
  const se = Math.sqrt(squaredErrors / (n * (n - 1)));
  assert.equal(Math.round(mean * control.games), arm.results[owner] - control.results[owner]);
  const pp = share => Number((100 * share).toFixed(2));
  rows.push({card, seeds: n, ownerWinChangePP: pp(mean), low95: pp(mean - 1.96 * se), high95: pp(mean + 1.96 * se)});
}
assert.equal(rows.length, 8);
console.log(JSON.stringify(rows, null, 2));
