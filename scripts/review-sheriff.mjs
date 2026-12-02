// Adapt the archived Showdown evidence to Frontier Kit without replaying a duel.
import {createHash} from "node:crypto";
import {spawnSync} from "node:child_process";
import {mkdtempSync, readFileSync, rmSync, writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {fileURLToPath} from "node:url";

const folder = new URL("../docs/evidence/night-shift/guard-sheriff-health-3-to-4/", import.meta.url);
const bundle = JSON.parse(readFileSync(new URL("bundle.json", folder), "utf8"));

function games(name) {
  const bytes = readFileSync(new URL(name, folder));
  if (createHash("sha256").update(bytes).digest("hex") !== bundle.results[name]) {
    throw new Error(`Recorded file differs from the sealed bundle: ${name}`);
  }
  return JSON.parse(bytes);
}

const plan = {sides: ["cowboy", "wizard"]};
const evidence = {};
for (const split of ["tune", "holdout"]) {
  const seeds = bundle.sets[split].seeds;
  plan[split] = {firstSeed: seeds.from, deals: seeds.deals};
  const base = games(`games-${split}-baseline.json`);
  const next = games(`games-${split}-candidate.json`);
  if (base.length !== next.length) throw new Error(`Unpaired ${split} observations`);
  evidence[split] = base.map((row, i) => {
    const comparison = next[i];
    if (row.seed !== comparison.seed || row.first !== comparison.first) throw new Error(`Unpaired ${split} deal ${row.seed}`);
    return {seed: row.seed, first: row.first,
      baseline: {winner: row.winner, endTurn: row.turns},
      candidate: {winner: comparison.winner, endTurn: comparison.turns}};
  });
}

const study = {
  change: "Sheriff health",
  baseline: `Three orbs on ${bundle.source.commit}`, candidate: "Four orbs",
  pilots: "Level-2 bots in both seats",
  reference: {decks: ["Stock Cowboys", "Stock Wizards"], map: "Map unrecorded", plan: "plan.json", evidence: "pairs.json"},
};

const temp = mkdtempSync(join(tmpdir(), "frontier-sheriff-"));
try {
  for (const [file, value] of [["plan.json", plan], ["pairs.json", evidence], ["study.json", study]]) {
    writeFileSync(join(temp, file), JSON.stringify(value));
  }
  const gate = fileURLToPath(new URL("../packages/frontier-kit/balance-gate.mjs", import.meta.url));
  const run = spawnSync(process.execPath, [gate, "--review", join(temp, "study.json")], {stdio: "inherit"});
  if (run.error) throw run.error;
  process.exitCode = run.status ?? 1;
} finally {
  rmSync(temp, {recursive: true, force: true});
}
