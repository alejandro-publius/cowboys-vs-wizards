#!/usr/bin/env node
import { createHash } from 'node:crypto';
import { readFileSync, statSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { inBand, loadBalanceContract } from './contract/reader.mjs';
import { measurePairedCohort } from './index.js';
import { developerReview } from './review.mjs';

const cohorts = ['tune', 'holdout'];
const sha256 = data => createHash('sha256').update(data).digest('hex');

// Returns the parsed value and the SHA-256 of the exact bytes it was parsed from, so the file is read once.
function readInput(file, keys) {
  const info = statSync(file);
  if (!info.isFile() || info.size > 64 * 1024 * 1024) throw new Error(`${file} must be a regular JSON file of at most 64 MiB`);
  let bytes, value;
  try {
    bytes = readFileSync(file);
    value = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
  } catch (error) {
    throw new Error(`${file}: ${error.message}`);
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error(`${file} must contain a JSON object`);
  if (keys && (!keys.every(key => Object.hasOwn(value, key)) || Object.keys(value).length !== keys.length)) {
    throw new Error(`${file} must contain exactly: ${keys.join(', ')}`);
  }
  return [value, sha256(bytes)];
}

function observations(arm, games, sides) {
  const winSharePct = Object.fromEntries(sides.map(side => [side, 100 * arm.wins[side] / games]));
  const firstSharePct = 100 * arm.firstWins / games;
  return { ...arm, winSharePct, firstSharePct, seatSkew: Math.abs(firstSharePct - 50) };
}

function checkCohort({ firstSeed, deals }, rows, sides, policy) {
  if (!Array.isArray(rows) || rows.length !== 2 * deals) throw new Error('expected two paired rows per planned deal');
  let index = 0;
  // The kit requests baseline then candidate for each planned (seed, opener).
  const { gamesPerArm, switchedWinners, baseline, candidate } = measurePairedCohort({
    firstSeed, deals, sides,
    playBaseline(seed, first) {
      const row = rows[index];
      if (row?.seed !== seed || row?.first !== first) throw new Error(`row ${index + 1}: expected seed ${seed}, ${first} first`);
      return row.baseline;
    },
    playCandidate() { return rows[index++].candidate; },
  });
  const base = observations(baseline, gamesPerArm, sides);
  const next = observations(candidate, gamesPerArm, sides);
  // Half the games per arm is exactly 'deals'. Subtract counts before dividing so growth at the inclusive limit passes.
  const skewChange = Math.abs(candidate.firstWins - deals) - Math.abs(baseline.firstWins - deals);
  const seatSkewGrowthPp = 100 * skewChange / gamesPerArm;
  const checks = {
    'NSB-1': sides.every(side => inBand(next.winSharePct[side], policy.band)),
    'NSB-2': seatSkewGrowthPp <= policy.seatTolerancePp,
  };
  return { firstSeed, deals, gamesPerArm, baseline: base, candidate: next, switchedWinners, seatSkewGrowthPp, checks };
}

function evaluate(planPath, evidencePath) {
  const [plan, planSha256] = readInput(planPath, ['sides', ...cohorts]);
  const [evidence, evidenceSha256] = readInput(evidencePath, cohorts);
  const policy = loadBalanceContract();
  const results = {};
  for (const name of cohorts) {
    try {
      results[name] = checkCohort(plan[name], evidence[name], plan.sides, policy);
    } catch (error) {
      throw new Error(`${name}: ${error.message}`);
    }
  }
  const [earlier, later] = [results.tune, results.holdout].sort((a, b) => a.firstSeed - b.firstSeed);
  if (later.firstSeed - earlier.firstSeed < earlier.deals) throw new Error('tune and holdout seed ranges overlap');
  const passed = cohorts.every(name => Object.values(results[name].checks).every(Boolean));
  const verdict = passed ? 'PASS' : 'REJECT';
  // The policy digest covers the evaluated thresholds as the compact JSON of the printed policy, not the contract file's text.
  const receipt = { planSha256, evidenceSha256, policySha256: sha256(JSON.stringify(policy)) };
  return {report: { verdict, sides: plan.sides, policy, cohorts: results, receipt }, rows: evidence.holdout};
}

function run(args) {
  if (args.length === 1 && ["--help", "-h"].includes(args[0])) {
    console.log([
      "frontier-balance PLAN.json EVIDENCE.json",
      "  Compare two versions of a game on the deals and opening sides listed in PLAN.json.",
      "  EVIDENCE.json contains their recorded outcomes.",
      "  Example: frontier-balance plan.json pairs.json",
      "frontier-balance --review STUDY.json",
      "  Read a developer report covering one or more matchups.",
    ].join("\n"));
    return 0;
  }
  if (args.length !== 2) throw new Error('Usage: frontier-balance PLAN.json EVIDENCE.json | --review STUDY.json');
  if (args[0] === '--review') {
    const [study] = readInput(args[1]);
    const {markdown, verdict} = developerReview(study, dirname(resolve(args[1])), evaluate);
    console.log(markdown);
    return {PASS: 0, REJECT: 2, INCOMPLETE: 3}[verdict];
  }
  const {report} = evaluate(args[0], args[1]);
  console.log(JSON.stringify(report, null, 2));
  return report.verdict === 'PASS' ? 0 : 2;
}

try {
  process.exitCode = run(process.argv.slice(2));
} catch (error) {
  console.error(`INVALID: ${error.message}`);
  process.exitCode = 1;
}
