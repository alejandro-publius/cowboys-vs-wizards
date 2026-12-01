// Node and browser bundlers use these same two entries. Only prepareEngines builds the rules.
import {writeFileSync} from "node:fs";
import {prepareEngines, record} from "./billy-replay-engine.mjs";

export const BILLY_RULESETS = {
  baseline: {commit: record.source.commit, variant: "original"},
  candidate: {
    commit: record.source.commit,
    variant: "billy-attack-1-test-only",
    cardSha256: record.source.cardHashes[1],
    proposalSeal: record.source.proposalSeal,
  },
};

// The historical snapshot exported viewFor from contract.js separately from rules.js.
// Keep scratch alive until both imports (or the browser bundle) have finished.
export function prepareReplayEngines(scratch) {
  const [baseline, candidate] = prepareEngines(scratch);
  const entries = {};
  for (const [side, rulesUrl] of Object.entries({baseline, candidate})) {
    const entry = new URL("portable-replay-engine.mjs", rulesUrl);
    writeFileSync(entry, [
      'export * from "./rules.js";',
      'export {viewFor, EVENTS} from "../../src/game/showdown/contract.js";',
      "export const ruleset = " + JSON.stringify(BILLY_RULESETS[side]) + ";",
      "",
    ].join("\n"));
    entries[side] = entry.href;
  }
  return entries;
}

export async function loadReplayEngines(scratch) {
  const entries = prepareReplayEngines(scratch);
  const [baseline, candidate] = await Promise.all([import(entries.baseline), import(entries.candidate)]);
  return {baseline, candidate};
}
