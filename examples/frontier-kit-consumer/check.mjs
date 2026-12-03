import assert from "node:assert/strict";
import {execFileSync, spawnSync} from "node:child_process";
import {mkdtempSync, rmSync, writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";

const record = priority => execFileSync(process.execPath, ["record.mjs", priority], {encoding: "utf8"});

const scratch = mkdtempSync(join(tmpdir(), "switchyard-"));
try {
  const file = join(scratch, "pairs.json");
  // npm runs the installed bin on each platform, including its Windows shim.
  const gate = () => spawnSync(process.execPath, [process.env.npm_execpath, "run", "--silent", "balance", "--", "plan.json", file], {encoding: "utf8"});
  let sharedPriorityPairs;
  for (const [priority, verdict, exit] of [["both", "PASS", 0], ["copper", "REJECT", 2]]) {
    const evidence = record(priority);
    assert.equal(record(priority), evidence, "the same plan and rules reproduce every pair");
    writeFileSync(file, evidence);
    const result = gate();
    assert.equal(result.status, exit, result.stderr || result.stdout);
    const report = JSON.parse(result.stdout);
    assert.equal(report.verdict, verdict);
    if (priority === "both") sharedPriorityPairs = evidence;
    for (const name of ["tune", "holdout"]) {
      const cohort = report.cohorts[name];
      assert.equal(cohort.gamesPerArm, 200);
      assert.ok(cohort.switchedWinners > 0);
      if (priority === "both") {
        assert.ok(cohort.candidate.firstWins > 0 && cohort.candidate.firstWins < cohort.gamesPerArm, "the shuffled train can favor either seat");
      }
      assert.deepEqual(cohort.checks, {"NSB-1": priority === "both", "NSB-2": true});
      console.log(`${priority} / ${name} / ${verdict} (exit ${exit}), Copper ${cohort.candidate.wins.copper}/${cohort.gamesPerArm}, changed winners ${cohort.switchedWinners}`);
    }
  }

  const incomplete = JSON.parse(sharedPriorityPairs);
  incomplete.holdout.pop();
  writeFileSync(file, JSON.stringify(incomplete));
  const invalid = gate();
  assert.equal(invalid.status, 1);
  assert.equal(invalid.stdout, "");
  assert.match(invalid.stderr, /^INVALID: holdout:/);
  console.log("missing holdout pair / INVALID (exit 1)");
  if (process.env.FRONTIER_REVIEW_PAIRS) writeFileSync(process.env.FRONTIER_REVIEW_PAIRS, sharedPriorityPairs);
} finally {
  rmSync(scratch, {recursive: true, force: true});
}
