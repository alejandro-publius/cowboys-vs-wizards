import {mkdtempSync, readFileSync, rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {parseArgs} from "node:util";
import {compareReplayPair, ReplayInputError, resolveReplayEngines} from "../src/game/showdown/portable-replay.js";
import {validatePair} from "../src/game/showdown/replay-schema.js";
import {record} from "./billy-replay-engine.mjs";
import {loadReplayEngines} from "./showdown-replay-engines.mjs";

const usage = `node scripts/showdown-replay.mjs --billy
node scripts/showdown-replay.mjs --pair FILE --rulesets billy
node scripts/showdown-replay.mjs --baseline FILE --candidate FILE --rulesets billy
Options: --seat cowboy|wizard, --fail-on-divergence. Use FILE - for stdin.
--minimize prints the shortest pair with the same first divergence instead of the comparison, e.g. > regression.json`;
const fixture = new URL("../proof/replays/billy-attack.json", import.meta.url);

function argumentsFor(args) {
  try {
    return parseArgs({args, options: {
      billy: {type: "boolean"}, pair: {type: "string"}, baseline: {type: "string"}, candidate: {type: "string"},
      rulesets: {type: "string"}, seat: {type: "string", default: "cowboy"},
      "fail-on-divergence": {type: "boolean"}, minimize: {type: "boolean"}, help: {type: "boolean", short: "h"},
    }}).values;
  } catch {
    throw new ReplayInputError("Invalid command arguments. See --help.");
  }
}

function readJson(path) {
  let raw;
  try { raw = readFileSync(path === "-" ? 0 : path, "utf8"); }
  catch { throw new ReplayInputError("Cannot read replay input"); }
  try { return JSON.parse(raw); }
  catch { throw new ReplayInputError("Invalid JSON in replay input"); }
}

function inputs(args) {
  if (args.seat !== "cowboy" && args.seat !== "wizard") throw new ReplayInputError("Expected cowboy or wizard for --seat");
  if (args.minimize && args["fail-on-divergence"]) throw new ReplayInputError("Choose --minimize or --fail-on-divergence");
  if (args.billy && !args.pair && !args.baseline && !args.candidate && (!args.rulesets || args.rulesets === "billy")) {
    return readJson(fixture);
  }
  if (!args.billy && args.rulesets === "billy") {
    if (args.pair && !args.baseline && !args.candidate) return readJson(args.pair);
    if (!args.pair && args.baseline && args.candidate && !(args.baseline === "-" && args.candidate === "-")) {
      return {baseline: readJson(args.baseline), candidate: readJson(args.candidate)};
    }
  }
  throw new ReplayInputError("Choose --billy, or provide portable inputs with --rulesets billy. See --help.");
}

function verifyBilly(pair, comparison) {
  const divergence = comparison.firstDivergence;
  for (const side of ["baseline", "candidate"]) {
    const trace = comparison[side], expected = record[side];
    const step = trace.steps[divergence?.index];
    const attack = step?.events.find(event => event.type === "attack" && event.cardId === record.attackerId && event.target === record.targetId);
    const earlierEvents = trace.steps.slice(0, divergence?.index).reduce((count, prior) => count + prior.events.length, 0);
    if (pair[side].setup.seed !== record.seed || pair[side].setup.options.first !== record.first ||
        divergence?.kind !== "events" || step?.turn !== record.turn || attack?.targetLeft !== expected.targetOrbsAfter ||
        earlierEvents + step.events.indexOf(attack) !== record.matchedEvents ||
        trace.result?.winner !== expected.winner || trace.result?.endTurn !== expected.endTurn || trace.illegalAction) {
      throw new Error("Stored Billy fixture differs from the recorded attack or ending");
    }
  }
}

async function main() {
  const args = argumentsFor(process.argv.slice(2));
  if (args.help) { console.log(usage); return; }
  const pair = inputs(args);
  validatePair(pair);
  // tar can otherwise print locale warnings alongside JSON diagnostics on CI machines.
  process.env.LC_ALL = "C";
  const scratch = mkdtempSync(join(tmpdir(), "showdown-replay-"));
  try {
    const trusted = await loadReplayEngines(scratch);
    const comparison = compareReplayPair(pair, resolveReplayEngines(pair, trusted), {seat: args.seat});
    if (args.billy) verifyBilly(pair, comparison);
    const illegal = comparison.baseline.illegalAction || comparison.candidate.illegalAction;
    if (args.minimize && comparison.firstDivergence && !illegal) {
      // Actions 0..index reproduce the first divergence. A differing deal (-1) keeps none,
      // and a stream that is missing the action at index already ends there.
      const keep = replay => ({...replay, actions: replay.actions.slice(0, comparison.firstDivergence.index + 1)});
      process.stdout.write(JSON.stringify({baseline: keep(pair.baseline), candidate: keep(pair.candidate)}, null, 2) + "\n");
      return;
    }
    process.stdout.write(JSON.stringify(comparison) + "\n");
    if (illegal) {
      process.stderr.write(JSON.stringify({code: "illegal-action", message: "An action failed legality checks. See the indexed side in stdout."}) + "\n");
      process.exitCode = 2;
    } else if (args.minimize) {
      process.stderr.write(JSON.stringify({code: "no-divergence", message: "The streams match, so there is no first divergence to keep. See the comparison in stdout."}) + "\n");
      process.exitCode = 1;
    } else if (args["fail-on-divergence"] && comparison.firstDivergence) {
      process.exitCode = 1;
    }
  } finally {
    rmSync(scratch, {recursive: true, force: true});
  }
}

try {
  await main();
} catch (error) {
  const input = error instanceof ReplayInputError;
  process.stderr.write(JSON.stringify({code: input ? "invalid-input" : "replay-failed", message: error.message}) + "\n");
  process.exitCode = input ? 2 : 1;
}
