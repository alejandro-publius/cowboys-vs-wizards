// Records Lantern Race paired evidence for the Frontier balance gate and prints it as JSON on stdout.
//
//   node packages/frontier-kit/examples/lantern-race/record-pairs.mjs CANDIDATE [BASELINE]
//
// CANDIDATE and BASELINE name variants in rules.js; BASELINE defaults to "biased".
// This file is the adapter to copy for your own simulator: replace playLanternRace with a function that
// plays one complete game of your rules for (seed, opening side) and returns {winner, endTurn}.
import {readFileSync} from "node:fs";
import {pathToFileURL} from "node:url";
import {measurePairedCohort} from "../../index.js";
import {SIDES, playLanternRace, variant} from "./rules.js";

const plan = JSON.parse(readFileSync(new URL("plan.json", import.meta.url), "utf8"));

export function recordPairs(candidateName, baselineName = "biased") {
  const baseline = variant(baselineName), candidate = variant(candidateName);
  if (JSON.stringify(plan.sides) !== JSON.stringify(SIDES)) throw new Error(`plan.json sides must be ${JSON.stringify(SIDES)}`);
  const evidence = {};
  for (const cohort of ["tune", "holdout"]) {
    const rows = [];
    measurePairedCohort({
      ...plan[cohort],
      sides: plan.sides,
      playBaseline: (seed, first) => playLanternRace(seed, first, baseline),
      playCandidate: (seed, first) => playLanternRace(seed, first, candidate),
      // onPair delivers each row in the exact order and shape the gate reads.
      onPair: (pair) => rows.push(pair),
    });
    evidence[cohort] = rows;
  }
  return evidence;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [candidate, baseline, ...extra] = process.argv.slice(2);
  if (!candidate || extra.length) {
    console.error("Usage: node record-pairs.mjs CANDIDATE [BASELINE]");
    process.exitCode = 1;
  } else {
    try {
      process.stdout.write(`${JSON.stringify(recordPairs(candidate, baseline))}\n`);
    } catch (error) {
      console.error(error.message);
      process.exitCode = 1;
    }
  }
}
