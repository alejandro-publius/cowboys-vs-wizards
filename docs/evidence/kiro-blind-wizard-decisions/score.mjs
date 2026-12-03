import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {pathToFileURL} from "node:url";
import {applyAction, playTurn} from "../../../src/game/showdown/rules.js";
import {registration, restOfDuel, selectPositions} from "./positions.mjs";

function firstBotAction(state, moves, seatPrivate) {
  let first;
  playTurn(state, 0, (before, applied) => {
    if (first) return;
    first = moves.find(move => {
      const test = applyAction(before, move.action);
      return JSON.stringify(test) === JSON.stringify(applied);
    });
    assert.ok(first, "the opening bot action must map exactly to a displayed legal action");
  }, {seatPrivate});
  return first;
}

function modelChoice(text, choices) {
  try {
    const parsed = JSON.parse(text);
    if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed) ||
        Object.keys(parsed).length !== 1 || !Object.hasOwn(parsed, "choice")) return null;
    return choices.find(({id}) => id === parsed.choice)?.id ?? null;
  } catch { return null; }
}

function tally(winners) {
  return Object.fromEntries(["wizard", "cowboy", "draw"].map(side =>
    [side, winners.filter(winner => winner === side).length]));
}

function replayPosition(position, receipt) {
  const {id, state, other, moves, choices} = position;
  const worlds = [state, other];
  const options = Object.fromEntries(moves.map(({action}, i) => [
    choices[i].id, worlds.map(world => {
      const winner = restOfDuel(applyAction(world, action).state);
      assert.ok(winner === null || winner === "wizard" || winner === "cowboy" || winner === "draw");
      return winner ?? "draw";
    }),
  ]));
  const botChoices = seatPrivate => worlds.map(world => {
    const i = moves.indexOf(firstBotAction(world, moves, seatPrivate));
    assert.ok(i >= 0);
    return choices[i].id;
  });
  const released = botChoices(false);
  const masked = botChoices(true);
  assert.equal(masked[0], masked[1]);
  const ai = receipt.status === "success" ? modelChoice(receipt.response, choices) : null;
  const decisions = {released, masked, kiro: ai === null ? null : [ai, ai]};
  const outcomes = Object.fromEntries(Object.entries(decisions).map(([policy, pair]) =>
    [policy, pair?.map((action, i) => options[action][i]) ?? null]));
  return {id, table: position.table, first: position.first, wizardTurn: position.wizardTurn,
    actions: choices, decisions, outcomes, options};
}

export function score(receipts) {
  const selected = selectPositions();
  assert.deepEqual(registration(selected), JSON.parse(readFileSync(new URL("registration.json", import.meta.url))));
  assert.equal(receipts.length, selected.cases.length, "one record per registered decision");
  const indexed = new Map(receipts.map(r => [r.id, r]));
  assert.equal(indexed.size, receipts.length);
  const ids = receipts.filter(r => r.status === "success").map(r => r.session);
  assert.ok(ids.every(id => typeof id === "string" && id.length > 0));
  assert.equal(new Set(ids).size, ids.length, "each answer came from a separate Kiro session");
  const rows = selected.cases.map(position => {
    const receipt = indexed.get(position.id);
    assert.ok(receipt, "missing registered position " + position.id);
    assert.equal(receipt.model, "claude-opus-5.5");
    assert.equal(receipt.effort, "max");
    return replayPosition(position, receipt);
  });
  const valid = rows.filter(row => row.decisions.kiro !== null);
  const scores = Object.fromEntries(["released", "masked", "kiro"].map(policy =>
    [policy, tally(valid.flatMap(row => row.outcomes[policy]))]));
  const wizardWins = arr => arr.filter(value => value === "wizard").length;
  const paired = {};
  for (const baseline of ["released", "masked"]) {
    const deltas = valid.map(row => wizardWins(row.outcomes.kiro) - wizardWins(row.outcomes[baseline]));
    paired[baseline] = {better: deltas.filter(x => x > 0).length, equal: deltas.filter(x => x === 0).length,
      worse: deltas.filter(x => x < 0).length};
  }
  const summary = {positions: rows.length, validKiro: valid.length, scores, paired,
    changedReleasedChoice: rows.filter(r => r.decisions.released[0] !== r.decisions.released[1]).length,
    changedMaskedChoice: rows.filter(r => r.decisions.masked[0] !== r.decisions.masked[1]).length,
    positionsWithDifferentWizardWinTotals: rows.filter(r =>
      new Set(Object.values(r.options).map(wizardWins)).size > 1).length,
    distinctContinuations: rows.reduce((sum, r) => sum + Object.keys(r.options).length * 2, 0)};
  return {summary, rows};
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const receipts = JSON.parse(readFileSync(new URL("decisions.json", import.meta.url)));
  const result = score(receipts);
  console.log(JSON.stringify(process.argv.includes("--all") ? result : result.summary, null, 2));
}
