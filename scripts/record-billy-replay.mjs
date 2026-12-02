// Write fresh portable inputs to stdout. The comparison CLI only consumes stored actions.
import assert from "node:assert/strict";
import {mkdtempSync, rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {observedRules, play, record} from "./billy-replay-engine.mjs";
import {prepareReplayEngines} from "./showdown-replay-engines.mjs";

async function capture(entry, expected) {
  const engine = await import(entry);
  const observed = await import(observedRules(entry).href);
  const actions = [];
  const result = play(observed, record.seed, record.first, (before, applied, action) => {
    assert.deepEqual(engine.applyAction(before, action), applied);
    actions.push(action);
  });
  assert.deepEqual(result, {winner: expected.winner, endTurn: expected.endTurn});
  return {
    schemaVersion: 1,
    ruleset: engine.ruleset,
    setup: {
      seed: record.seed,
      options: {first: record.first, baseOrbs: 5, secondPlayerCards: engine.SECOND_PLAYER_CARDS},
      deckIds: {cowboy: "starter-cowboy", wizard: "starter-wizard"},
    },
    actions,
  };
}

const scratch = mkdtempSync(join(tmpdir(), "showdown-record-"));
try {
  const entries = prepareReplayEngines(scratch);
  const pair = {baseline: await capture(entries.baseline, record.baseline), candidate: await capture(entries.candidate, record.candidate)};
  process.stdout.write(JSON.stringify(pair, null, 2) + "\n");
} finally {
  rmSync(scratch, {recursive: true, force: true});
}
