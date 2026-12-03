import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {createHash} from "node:crypto";
import {mkdtempSync, rmSync, writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import test from "node:test";
import {fileURLToPath} from "node:url";

// Field mix input for `frontier-balance --review study.json` (spec EV-5, tasks step 5).
// Every case runs the real CLI. Win rates come from paired files, never from the mix file.

const cli = fileURLToPath(new URL("../../packages/frontier-kit/balance-gate.mjs", import.meta.url));
const sides = ["ember", "tide"];
const DEALS = 50; // 100 games per version per cohort

function plan() {
  return {sides, tune: {firstSeed: 10, deals: DEALS}, holdout: {firstSeed: 10 + DEALS, deals: DEALS}};
}

// Ember wins `wins` of 100 games, then `draws` draws, then Tide wins the rest.
function outcome(index, wins, draws) {
  if (index < wins) return "ember";
  return index < wins + draws ? null : "tide";
}

function pairs({before, after, drawsBefore = 0, drawsAfter = 0, even = false}) {
  const evidence = {};
  for (const [name, {firstSeed, deals}] of [["tune", plan().tune], ["holdout", plan().holdout]]) {
    evidence[name] = [];
    for (let i = 0; i < deals * 2; i++) {
      const alternating = sides[Math.floor(i / 2) % 2];
      const plain = name === "tune" || even;
      const rowBase = plain ? alternating : outcome(i, before, drawsBefore);
      const rowNext = plain ? alternating : outcome(i, after, drawsAfter);
      evidence[name].push({seed: firstSeed + Math.floor(i / 2), first: sides[i % 2],
        baseline: {winner: rowBase, endTurn: 3}, candidate: {winner: rowNext, endTurn: 4}});
    }
  }
  return evidence;
}

function studyDir(t, matchups) {
  const cwd = mkdtempSync(join(tmpdir(), "frontier-field-mix-"));
  t.after(() => rmSync(cwd, {recursive: true, force: true}));
  writeFileSync(join(cwd, "plan.json"), JSON.stringify(plan()));
  writeFileSync(join(cwd, "reference.json"), JSON.stringify(pairs({even: true})));
  const groups = matchups.map(([decks, map, spec], i) => {
    writeFileSync(join(cwd, `m${i}.json`), JSON.stringify(pairs(spec)));
    return {decks, map, plan: "plan.json", evidence: `m${i}.json`};
  });
  const base = {change: "One card", baseline: "Original", candidate: "Replacement", pilots: "Test bots",
    reference: {decks: ["Stock Ember", "Stock Tide"], map: "Depot", plan: "plan.json", evidence: "reference.json"},
    matchups: groups};
  return {
    cwd,
    review(extra = {}, mix) {
      const study = {...base, ...extra};
      if (mix !== undefined) {
        const text = typeof mix === "string" ? mix : JSON.stringify(mix);
        writeFileSync(join(cwd, "mix.json"), text);
        study.expansionEvidence = "mix.json";
        study.studyRevision ??= "rev-1";
      }
      writeFileSync(join(cwd, "study.json"), JSON.stringify(study));
      return spawnSync(process.execPath, [cli, "--review", "study.json"], {cwd, encoding: "utf8"});
    },
  };
}

const observed = (id, role, counts) => ({id, role, kind: "observed", unit: "observed-encounters",
  population: "League ladder games", window: "Week 1", source: "Test match log",
  cells: counts.map(([opponent, count]) => ({opponent, map: "Depot", count}))});
const scenario = (id, role, weights) => ({id, role, kind: "scenario", name: "Rush heavy",
  cells: weights.map(([opponent, weight]) => ({opponent, map: "Depot", weight}))});
const file = (...fieldMixes) => ({version: 1, studyRevision: "rev-1", focal: {deck: "Salvage", side: "ember"}, fieldMixes});

// Salvage wins 60/100 against Rush and 40/100 against Other in both versions.
const unchanged = [
  [["Salvage", "Rush"], "Depot", {before: 60, after: 60}],
  [["Salvage", "Other"], "Depot", {before: 40, after: 40}],
];
// The card adds ten points against Rush and removes ten against Other.
const changed = [
  [["Salvage", "Rush"], "Depot", {before: 60, after: 70}],
  [["Salvage", "Other"], "Depot", {before: 40, after: 30}],
];

test("spec example: an unchanged deck has no card effect and the Rush share adds six points", t => {
  const {review} = studyDir(t, unchanged);
  const result = review({}, file(observed("before", "original", [["Rush", 50], ["Other", 50]]),
    scenario("after", "new", [["Rush", 0.8], ["Other", 0.2]])));
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /\| Card effect at the original mix \| 0\.00 pp \|/);
  assert.match(result.stdout, /\| Effect of the new mix alone \| \+6\.00 pp \|/);
  assert.match(result.stdout, /50\.00% → 56\.00% \(\+6\.00 pp\)/);
  assert.match(result.stdout, /Rush · Depot \| 60\/100 \| 60\/100 \| 0 \/ 0 \| 60\.00% → 60\.00% \| 0\.00 pp \| 50\/100 \(50\.00%\) \| 80\.00% \|/);
  assert.match(result.stdout, /Other · Depot .* 40\.00% → 40\.00% \| 0\.00 pp \| 50\/100 \(50\.00%\) \| 20\.00% \|/);
  assert.match(result.stdout, /Observed encounters from Test match log\. Population: League ladder games\. Window: Week 1\. 100 in total\./);
  assert.match(result.stdout, /\*\*Hypothetical scenario\*\* "Rush heavy"/);
});

test("a real card effect and a changed mix are reported separately and add up", t => {
  const {review} = studyDir(t, changed);
  const result = review({}, file(scenario("before", "original", [["Rush", 0.8], ["Other", 0.2]]),
    scenario("after", "new", [["Rush", 0.5], ["Other", 0.5]])));
  assert.equal(result.status, 0, result.stderr);
  // Σ w0 (p1 - p0) = 0.8 × 10 - 0.2 × 10; Σ (w1 - w0) p1 = -0.3 × 0.7 + 0.3 × 0.3.
  assert.match(result.stdout, /\| Card effect at the original mix \| \+6\.00 pp \|/);
  assert.match(result.stdout, /\| Effect of the new mix alone \| -12\.00 pp \|/);
  assert.match(result.stdout, /56\.00% → 50\.00% \(-6\.00 pp\)/);
});

test("a mix that is the same before and after has a zero mix effect, and zero weights are kept", t => {
  const {review} = studyDir(t, changed);
  const same = [["Rush", 1], ["Other", 0]];
  const result = review({}, file(scenario("a", "original", same), scenario("b", "new", same)));
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /\| Card effect at the original mix \| \+10\.00 pp \|/);
  assert.match(result.stdout, /\| Effect of the new mix alone \| 0\.00 pp \|/);
  assert.match(result.stdout, /Other · Depot .* 0\.00% \| 0\.00% \|/);
});

test("draws are shown and count as zero wins", t => {
  const {review} = studyDir(t, [[["Salvage", "Rush"], "Depot", {before: 50, after: 50, drawsBefore: 10, drawsAfter: 20}]]);
  const result = review({}, file(scenario("a", "original", [["Rush", 1]])));
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /Rush · Depot \| 50\/100 \| 50\/100 \| 10 \/ 20 \| 50\.00% → 50\.00% \| 0\.00 pp \|/);
});

test("the focal deck uses its own side and a switched pairing is not combined", t => {
  // Salvage is recorded only as tide against Rush. The mix declares it as ember.
  const {review} = studyDir(t, [[["Rush", "Salvage"], "Depot", {before: 60, after: 80}]]);
  const result = review({}, file(scenario("a", "original", [["Rush", 1]])));
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /Card effect at the original mix \| Unmeasured: Rush · Depot, no measured held-out matchup of Salvage as ember against Rush on Depot\. Salvage was recorded only as tide, so it was not combined/);
  const tide = review({}, {...file(scenario("a", "original", [["Rush", 1]])), focal: {deck: "Salvage", side: "tide"}});
  assert.equal(tide.status, 0, tide.stderr);
  // Tide won 40 of 100 before and 20 of 100 after.
  assert.match(tide.stdout, /\| Card effect at the original mix \| -20\.00 pp \|/);
});

test("a map is part of the cell identity", t => {
  const {review} = studyDir(t, [[["Salvage", "Rush"], "Coast", {before: 60, after: 80}]]);
  const result = review({}, file(scenario("a", "original", [["Rush", 1]])));
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /Card effect at the original mix \| Unmeasured: Rush · Depot, no measured held-out matchup .* on Depot/);
});

test("a missing positive-weight cell withholds only the estimates that need it", t => {
  const {review} = studyDir(t, [changed[0]]); // Other is not measured
  // Other has no original weight, so the card effect stands. The new mix needs it.
  let result = review({}, file(scenario("a", "original", [["Rush", 1], ["Other", 0]]), scenario("b", "new", [["Rush", 0.5], ["Other", 0.5]])));
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /\| Card effect at the original mix \| \+10\.00 pp \|/);
  assert.match(result.stdout, /\| Effect of the new mix alone \| Unmeasured: Other · Depot, no measured held-out matchup of Salvage as ember against Other on Depot/);
  assert.match(result.stdout, /Expected win rate, original mix before → new mix after \| Unmeasured: Other · Depot/);
  // A cell with zero weight in both mixes is not needed at all.
  result = review({}, file(scenario("a", "original", [["Rush", 1], ["Other", 0]]), scenario("b", "new", [["Rush", 1], ["Other", 0]])));
  assert.match(result.stdout, /\| Effect of the new mix alone \| 0\.00 pp \|/);
  // With positive original weight on the missing cell, the card effect is withheld too.
  result = review({}, file(scenario("a", "original", [["Rush", 0.5], ["Other", 0.5]])));
  assert.match(result.stdout, /\| Card effect at the original mix \| Unmeasured: Other · Depot/);
});

test("one mix alone, or no mix, leaves the other estimates unmeasured and the matchup rows intact", t => {
  const {review} = studyDir(t, changed);
  let result = review({}, file(scenario("a", "original", [["Rush", 0.8], ["Other", 0.2]])));
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /\| Card effect at the original mix \| \+6\.00 pp \|/);
  assert.match(result.stdout, /\| Effect of the new mix alone \| Unmeasured: no new mix was supplied/);
  assert.match(result.stdout, /Expected win rate at the original mix \| 56\.00% → 62\.00%/);
  result = review({}, file(scenario("b", "new", [["Rush", 0.8], ["Other", 0.2]])));
  assert.match(result.stdout, /\| Card effect at the original mix \| Unmeasured: no original mix was supplied/);
  result = review({}, {version: 1, studyRevision: "rev-1"});
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /\*\*Field mix:\*\* Unmeasured\. No field mix was supplied/);
  assert.match(result.stdout, /Salvage vs Rush · Depot \| 100 \|/);
});

test("the evidence file's SHA-256 and the study revision are printed", t => {
  const {review} = studyDir(t, changed);
  const text = JSON.stringify(file(scenario("a", "original", [["Rush", 0.8], ["Other", 0.2]])), null, 1);
  const result = review({}, text);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, new RegExp(`Expansion evidence SHA-256: ${createHash("sha256").update(text).digest("hex")} \\(study revision rev-1, version 1\\)`));
});

test("a study without the optional input prints no field-mix section and ignores a bare studyRevision", t => {
  const {review} = studyDir(t, changed);
  const plain = review({});
  const withRevision = review({studyRevision: "rev-9"});
  assert.equal(plain.status, 0, plain.stderr);
  assert.equal(withRevision.stdout, plain.stdout);
  assert.doesNotMatch(plain.stdout, /Field mix and card effect|Expansion evidence/);
});

test("invalid field-mix input exits 1 with a named error and no report", t => {
  const {review} = studyDir(t, changed);
  const good = () => file(observed("a", "original", [["Rush", 50], ["Other", 50]]), scenario("b", "new", [["Rush", 0.8], ["Other", 0.2]]));
  const edit = change => { const value = good(); change(value); return value; };
  const cases = [
    ["unsupported version", edit(v => { v.version = 2; }), /unsupported version 2/],
    ["revision mismatch", edit(v => { v.studyRevision = "rev-2"; }), /does not match the study's rev-1/],
    ["missing revision", edit(v => { delete v.studyRevision; }), /file\.studyRevision/],
    ["other expansion array", edit(v => { v.decisions = []; }), /decisions is not supported/],
    ["unknown top-level key", edit(v => { v.extra = 1; }), /file\.extra is not a recognized field/],
    ["supplied win rate", edit(v => { v.fieldMixes[0].cells[0].winRate = 0.9; }), /win rates are not accepted/],
    ["unknown role", edit(v => { v.fieldMixes[0].role = "before"; }), /role must be/],
    ["same role twice", edit(v => { v.fieldMixes[1].role = "original"; }), /more than one "original"/],
    ["registrations", edit(v => { v.fieldMixes[0].unit = "registrations"; }), /deck adoption/],
    ["missing source", edit(v => { delete v.fieldMixes[0].source; }), /source/],
    ["duplicate cell", edit(v => { v.fieldMixes[0].cells[1] = v.fieldMixes[0].cells[0]; }), /duplicate cell Rush · Depot/],
    ["negative count", edit(v => { v.fieldMixes[0].cells[0].count = -1; }), /nonnegative whole number/],
    ["fractional count", edit(v => { v.fieldMixes[0].cells[0].count = 1.5; }), /nonnegative whole number/],
    ["all-zero counts", edit(v => { v.fieldMixes[0].cells.forEach(c => { c.count = 0; }); }), /positive, safe total/],
    ["weights not summing to one", edit(v => { v.fieldMixes[1].cells[0].weight = 0.7; }), /must sum to 1/],
    ["weight above one", edit(v => { v.fieldMixes[1].cells[0].weight = 1.2; }), /from 0 to 1/],
    ["weight in an observed mix", edit(v => { v.fieldMixes[0].cells[0].weight = 0.5; }), /weight is not a recognized field/],
    ["count in a scenario", edit(v => { v.fieldMixes[1].cells[0].count = 5; }), /count is not a recognized field/],
    ["cell missing from the other mix", edit(v => { v.fieldMixes[1].cells.pop(); v.fieldMixes[1].cells[0].weight = 1; }), /missing from b\. List it with weight 0/],
    ["unknown focal side", edit(v => { v.focal.side = "sun"; }), /focal\.side must be one of ember, tide/],
    ["no focal deck", edit(v => { delete v.focal; }), /focal \{deck, side\} is required/],
    ["mixes not an array", edit(v => { v.fieldMixes = {}; }), /fieldMixes must be an array/],
  ];
  for (const [name, mix, message] of cases) {
    const result = review({}, mix);
    assert.equal(result.status, 1, `${name}: ${result.stdout}`);
    assert.equal(result.stdout, "", name);
    assert.match(result.stderr, /^INVALID: expansionEvidence: /, name);
    assert.match(result.stderr, message, name);
  }
  for (const [name, text, message] of [["malformed JSON", "{", /mix\.json/], ["an array", "[]", /JSON object/]]) {
    const result = review({}, text);
    assert.equal(result.status, 1, name);
    assert.match(result.stderr, message, name);
  }
  let result = review({studyRevision: "x"}, good());
  assert.match(result.stderr, /does not match the study's x/);
  result = review({expansionEvidence: "mix.json"});
  assert.equal(result.status, 1);
  assert.match(result.stderr, /studyRevision \(required with expansionEvidence\)/);
  result = review({expansionEvidence: "missing.json", studyRevision: "rev-1"});
  assert.equal(result.status, 1);
  assert.match(result.stderr, /missing\.json/);
  result = review({expansionEvidence: 7, studyRevision: "rev-1"});
  assert.match(result.stderr, /path relative to the study file/);
});
