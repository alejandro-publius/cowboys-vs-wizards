// One-command Frontier kit demo: records Lantern Race evidence and runs the real balance gate on four controls.
//
//   node packages/frontier-kit/examples/lantern-race/demo.mjs [--keep DIR]
//
// Run from the repository root. Each control is recorded twice and must be byte-identical and match the pinned
// SHA-256 below, then the gate CLI runs as a separate process exactly as a caller would run it.
// Without --keep, the evidence files go to a temporary folder under .artifacts/ that is removed afterwards.
// Exit 0 means every control produced its expected gate exit and checks; exit 1 means something did not.
import {createHash} from "node:crypto";
import {spawnSync} from "node:child_process";
import {mkdirSync, mkdtempSync, rmSync, writeFileSync} from "node:fs";
import {dirname, join, resolve} from "node:path";
import {fileURLToPath} from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "../../../..");
const gate = join(root, "packages/frontier-kit/balance-gate.mjs");
const producer = join(here, "record-pairs.mjs");
const plan = join(here, "plan.json");

// Each control: the candidate variant, the gate exit it must produce, and the checks it must report per cohort.
// The digest pins the recorded evidence bytes; a change to rules.js, plan.json or the kit changes it.
const CONTROLS = [
  {name: "fix", candidate: "eclipse", exit: 0, checks: {"NSB-1": true, "NSB-2": true},
    sha256: "69cfbe9606b3fb8df4314bdf86a0378dc1486d3212ef95d548c232996cf5b080"},
  {name: "unchanged-baseline", candidate: "biased", exit: 2, checks: {"NSB-1": false, "NSB-2": true},
    sha256: "91d971f637319b3ebf966b09235535a526ed457a19e9e3d685ed6c57fb07bf88"},
  {name: "seat-biased-fix", candidate: "eclipse-rush", exit: 2, checks: {"NSB-1": true, "NSB-2": false},
    sha256: "9b73b80a00c0878cdf3441658dda08ce4c39a2eef627544e65b1613969c6dcae"},
];

function record(candidate) {
  const run = spawnSync(process.execPath, [producer, candidate], {cwd: root, encoding: "utf8"});
  if (run.status !== 0) throw new Error(`record-pairs ${candidate} exited ${run.status}: ${run.stderr}`);
  return run.stdout;
}

function runGate(evidenceFile) {
  const run = spawnSync(process.execPath, [gate, plan, evidenceFile], {cwd: root, encoding: "utf8"});
  return {exit: run.status, report: run.status === 1 ? null : JSON.parse(run.stdout), stderr: run.stderr.trim()};
}

const pct = (n) => `${n.toFixed(1)}%`;
const args = process.argv.slice(2);
const keepIndex = args.indexOf("--keep");
if (args.length && !(keepIndex === 0 && args.length === 2)) {
  console.error("Usage: node demo.mjs [--keep DIR]");
  process.exit(1);
}
let dir;
if (keepIndex === 0) mkdirSync(dir = resolve(args[1]), {recursive: true});
else {
  mkdirSync(join(root, ".artifacts"), {recursive: true});
  dir = mkdtempSync(join(root, ".artifacts", "lantern-race-"));
}

const failures = [];
const expect = (ok, message) => { if (!ok) failures.push(message); };
try {
  let fixText = "";
  for (const control of CONTROLS) {
    const first = record(control.candidate), second = record(control.candidate);
    const sha256 = createHash("sha256").update(first).digest("hex");
    expect(first === second, `${control.name}: two recordings differ`);
    expect(sha256 === control.sha256, `${control.name}: evidence sha256 ${sha256}, pinned ${control.sha256}`);
    if (control.name === "fix") fixText = first;
    const file = join(dir, `${control.name}.json`);
    writeFileSync(file, first);
    const {exit, report, stderr} = runGate(file);
    expect(exit === control.exit, `${control.name}: gate exit ${exit}, expected ${control.exit} ${stderr}`);
    console.log(`${control.name} (candidate "${control.candidate}" vs baseline "biased"): gate exit ${exit}, ${report?.verdict ?? "INVALID"}, sha256 ${sha256.slice(0, 12)}`);
    for (const [cohort, c] of Object.entries(report?.cohorts ?? {})) {
      expect(JSON.stringify(c.checks) === JSON.stringify(control.checks), `${control.name}: ${cohort} checks ${JSON.stringify(c.checks)}`);
      console.log(`  ${cohort.padEnd(7)} sun ${pct(c.baseline.winSharePct.sun)} -> ${pct(c.candidate.winSharePct.sun)}, `
        + `opener ${pct(c.baseline.firstSharePct)} -> ${pct(c.candidate.firstSharePct)}, `
        + `seat skew growth ${c.seatSkewGrowthPp.toFixed(2)} pp, changed winners ${c.switchedWinners}/${c.gamesPerArm}, `
        + `NSB-1 ${c.checks["NSB-1"] ? "pass" : "fail"}, NSB-2 ${c.checks["NSB-2"] ? "pass" : "fail"}`);
    }
  }

  // Invalid control: the fix's evidence with one holdout row removed. The gate must refuse it (exit 1), not score it.
  const broken = JSON.parse(fixText);
  broken.holdout.splice(10, 1);
  const file = join(dir, "invalid-missing-row.json");
  writeFileSync(file, JSON.stringify(broken));
  const {exit, stderr} = runGate(file);
  expect(exit === 1, `invalid-missing-row: gate exit ${exit}, expected 1`);
  console.log(`invalid-missing-row (fix evidence minus one holdout row): gate exit ${exit}, ${stderr}`);
} catch (error) {
  failures.push(error.message);
} finally {
  if (keepIndex !== 0) rmSync(dir, {recursive: true, force: true});
}

if (failures.length) {
  console.error(`DEMO FAILED:\n  - ${failures.join("\n  - ")}`);
  process.exitCode = 1;
} else {
  console.log(`DEMO OK: 4 controls gave their expected gate exits; evidence is deterministic${keepIndex === 0 ? `; files kept in ${dir}` : ""}.`);
}
