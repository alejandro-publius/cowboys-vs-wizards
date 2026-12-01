import {readFileSync} from "node:fs";
import {measurePairedCohort} from "frontier-kit";
import {playDraft} from "./game.js";

const plan = JSON.parse(readFileSync(new URL("./plan.json", import.meta.url), "utf8"));
const [priority, ...extra] = process.argv.slice(2);
if (!["both", "copper"].includes(priority) || extra.length) {
  console.error("Usage: node record.mjs both|copper");
  process.exitCode = 1;
} else {
  const evidence = {};
  for (const name of ["tune", "holdout"]) {
    const rows = [];
    measurePairedCohort({
      ...plan[name], sides: plan.sides,
      playBaseline: (seed, first) => playDraft(seed, first, first),
      playCandidate: (seed, first) => playDraft(seed, first, priority),
      onPair: row => rows.push(row),
    });
    evidence[name] = rows;
  }
  console.log(JSON.stringify(evidence));
}
