// Write fresh portable inputs to stdout. The comparison CLI only consumes stored actions.
import assert from "node:assert/strict";
import {mkdtempSync, readFileSync, rmSync, writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {play, record} from "./billy-replay-engine.mjs";
import {prepareReplayEngines} from "./showdown-replay-engines.mjs";

async function capture(entry, expected) {
  const engine = await import(entry);
  // The pinned onAction receives (before, applied). Two attack targets can have
  // identical transitions when a trap stops the attack. Observe the exact plan
  // input in a scratch-only copy, then check every move with the original rules.
  const sourceUrl = new URL("../../src/game/showdown/rules.js", entry);
  const source = readFileSync(sourceUrl, "utf8");
  const call = "const applied = applyAction(state, plan.shift());\n    onAction?.(state, applied);";
  assert.equal(source.split(call).length, 2, "Expected the pinned playTurn observer");
  const observedUrl = new URL("record-actions.mjs", sourceUrl);
  writeFileSync(observedUrl, source.replace(call,
    "const action = plan.shift();\n    const applied = applyAction(state, action);\n    onAction?.(state, applied, action);"));
  const observed = await import(observedUrl.href);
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
