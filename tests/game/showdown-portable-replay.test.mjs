import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {mkdtempSync, readFileSync, rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {after, before, test} from "node:test";
import {fileURLToPath} from "node:url";
import {isDeepStrictEqual} from "node:util";
import {build} from "esbuild";
import {canonicalReplayJson, compareReplayPair, ReplayInputError, resolveReplayEngines} from "../../src/game/showdown/portable-replay.js";
import {prepareReplayEngines} from "../../scripts/showdown-replay-engines.mjs";
import {record} from "../../scripts/billy-replay-engine.mjs";

const fixture = JSON.parse(readFileSync(new URL("../../proof/replays/billy-attack.json", import.meta.url)));
let scratch, entries, engines;
before(async () => {
  scratch = mkdtempSync(join(tmpdir(), "showdown-replay-test-"));
  entries = prepareReplayEngines(scratch);
  engines = {baseline: await import(entries.baseline), candidate: await import(entries.candidate)};
});
after(() => { if (scratch) rmSync(scratch, {recursive: true, force: true}); });

function originalPair(actions) {
  const replay = {...fixture.baseline, actions};
  return {baseline: structuredClone(replay), candidate: structuredClone(replay)};
}

const firstActions = (replay, count) => ({...replay, actions: replay.actions.slice(0, count)});

function compareOriginal(pair, candidate = engines.baseline, seat = "cowboy") {
  return compareReplayPair(pair, {baseline: engines.baseline, candidate}, {seat});
}

function cli(args, input) {
  return spawnSync(process.execPath, [fileURLToPath(new URL("../../scripts/showdown-replay.mjs", import.meta.url)), ...args], {
    input, encoding: "utf8",
  });
}

test("the stored Billy inputs reproduce the pinned turn, card stats, event prefix and both endings", () => {
  const report = compareReplayPair(fixture, engines);
  assert.deepEqual(report.firstDivergence, {index: 22, kind: "events"});
  assert.equal(fixture.baseline.setup.seed, 726421019);
  assert.deepEqual(fixture.baseline.setup, fixture.candidate.setup);
  assert.equal(fixture.candidate.ruleset.commit, record.source.commit);
  assert.equal(fixture.candidate.ruleset.cardSha256, record.source.cardHashes[1]);
  assert.equal(fixture.candidate.ruleset.proposalSeal, record.source.proposalSeal);
  for (const [side, count] of [["baseline", 44], ["candidate", 66]]) {
    const {steps, result, illegalAction} = report[side], expected = record[side];
    assert.equal(illegalAction, undefined);
    assert.equal(steps.length, count);
    const index = report.firstDivergence.index;
    const prefix = steps.slice(0, index).flatMap(step => step.events);
    assert.equal(prefix.length, 29);
    assert.deepEqual(prefix, report.baseline.steps.slice(0, index).flatMap(step => step.events));
    const before = steps[index - 1].view;
    const billy = before.sides.cowboy.board.find(card => card?.cardId === record.attackerId);
    assert.equal(engines[side].attackOf(before, billy), expected.attack);
    assert.equal(before.sides.wizard.board.find(card => card?.cardId === record.targetId).health, 2);
    const {turn, actionType, events: [hit]} = steps[index];
    assert.deepEqual([turn, actionType, hit.cardId, hit.target, hit.targetLeft],
      [7, "attack", record.attackerId, record.targetId, expected.targetOrbsAfter]);
    assert.deepEqual(result, {winner: expected.winner, reason: "base", endTurn: expected.endTurn});
  }
  assert.ok(report.explanation.sources.every(source => source.url.includes(record.source.commit)));
});

test("either attested engine can replay both sides identically, including reordered JSON object keys", () => {
  for (const side of ["baseline", "candidate"]) {
    const replay = fixture[side];
    const actions = replay.actions.map(action => Object.fromEntries(Object.entries(action).reverse()));
    const pair = {baseline: replay, candidate: {...replay, actions}};
    const selected = resolveReplayEngines(pair, engines);
    assert.equal(selected.candidate, selected.baseline);
    assert.equal(selected.candidate, engines[side]);
    const comparison = compareReplayPair(pair, selected);
    assert.equal(comparison.firstDivergence, null);
    assert.deepEqual(comparison.baseline, comparison.candidate);
  }
  assert.equal(canonicalReplayJson({z: {b: 0, a: 1}, a: [2, 1]}), '{"a":[2,1],"z":{"a":1,"b":0}}');
});

test("the four-function engine contract accepts equivalent states and events with different property order", () => {
  const original = engines.baseline;
  const reverseKeys = object => Object.fromEntries(Object.entries(object).reverse());
  const bare = {
    createShowdown: (...args) => reverseKeys(original.createShowdown(...args)),
    legalActions: original.legalActions,
    applyAction(...args) {
      const {state, events} = original.applyAction(...args);
      return {state: reverseKeys(state), events: events.map(reverseKeys)};
    },
    viewFor: original.viewFor,
  };
  const report = compareOriginal(originalPair(fixture.baseline.actions.slice(0, 4)), bare);
  assert.equal(report.firstDivergence, null);
  assert.deepEqual(report.candidate, report.baseline);
});

test("each seat receives its own viewFor, public event fields and counts for hidden zones", () => {
  for (const seat of ["cowboy", "wizard"]) {
    const enemy = seat === "cowboy" ? "wizard" : "cowboy";
    const report = compareReplayPair(fixture, engines, {seat});
    for (const side of ["baseline", "candidate"]) {
      const {initialView, steps} = report[side];
      const setup = fixture[side].setup, engine = engines[side];
      assert.deepEqual(initialView, engine.viewFor(engine.createShowdown(setup.seed, setup.options), seat));
      for (const view of [initialView, ...steps.map(step => step.view)]) {
        assert.equal(view.viewer, seat);
        assert.ok(Array.isArray(view.sides[seat].hand) && Array.isArray(view.sides[seat].traps));
        assert.ok(!("hand" in view.sides[enemy]) && !("traps" in view.sides[enemy]));
        assert.ok(!("deck" in view.sides[seat]) && !("deck" in view.sides[enemy]));
        assert.equal(typeof view.sides[enemy].deckCount, "number");
      }
      for (const {events} of steps) {
        for (const {type, ...fields} of events) assert.deepEqual(Object.keys(fields).sort(), [...engine.EVENTS[type].fields].sort());
      }
    }
    assert.doesNotMatch(JSON.stringify(report), /"seed"|"setup"|"deckIds"|"actions"|"tributes"|726421019/);
  }
});

test("hidden state and raw event differences are compared even when the displayed traces match", () => {
  const original = engines.baseline;
  const pair = originalPair([fixture.baseline.actions[0]]);
  const hiddenDeal = {...original, createShowdown(...args) {
    const state = original.createShowdown(...args);
    state.sides.wizard.deck.reverse();
    return state;
  }};
  const hiddenStep = {...original, applyAction(...args) {
    const applied = original.applyAction(...args);
    applied.state.sides.cowboy.deck.reverse();
    return applied;
  }};
  const privateEvent = {...original, applyAction(...args) {
    const applied = original.applyAction(...args);
    Object.assign(applied.events[0], {cardId: "PRIVATE-TRAP", debug: {hand: ["PRIVATE-HAND"]}});
    return applied;
  }};
  for (const [engine, index, kind] of [[hiddenDeal, -1, "initial-state"], [hiddenStep, 0, "state"], [privateEvent, 0, "events"]]) {
    const report = compareOriginal(pair, engine, "wizard");
    assert.deepEqual(report.firstDivergence, {index, kind});
    assert.deepEqual(report.candidate, report.baseline);
    assert.deepEqual(report.candidate.steps[0].events, [{type: "set", side: "cowboy"}]);
    assert.doesNotMatch(JSON.stringify(report), /PRIVATE|cowboy-bear-trap-1/);
  }
});

test("a stopped attack can change only the recorded choice, with identical full transitions", () => {
  const pair = originalPair(fixture.baseline.actions.slice(0, 11));
  const {actions, setup} = pair.baseline, engine = engines.baseline;
  const state = actions.slice(0, 10).reduce((before, action) => engine.applyAction(before, action).state,
    engine.createShowdown(setup.seed, setup.options));
  const accepted = actions[10], applied = engine.applyAction(state, accepted);
  const alternative = engine.legalActions(state).find(action =>
    !isDeepStrictEqual(action, accepted) && isDeepStrictEqual(engine.applyAction(state, action), applied));
  assert.ok(alternative);
  pair.candidate.actions[10] = alternative;
  const report = compareOriginal(pair);
  assert.deepEqual(report.firstDivergence, {index: 10, kind: "action"});
  assert.deepEqual(report.candidate, report.baseline);
  assert.match(report.explanation.text, /cause.*unknown/);
});

test("an illegal action stops only that side and a later rejection preserves the earliest divergence", () => {
  for (const index of [1, 32]) {
    const pair = structuredClone(fixture);
    pair.candidate.actions[index].private = "DO-NOT-EXPORT";
    const report = compareReplayPair(pair, engines);
    assert.deepEqual(report.firstDivergence, index < 22 ? {index, kind: "illegal-action"} : {index: 22, kind: "events"});
    assert.equal(report.candidate.illegalAction.index, index);
    assert.equal(report.candidate.steps.length, index);
    assert.equal(report.candidate.result, null);
    assert.equal(report.baseline.result.endTurn, 13);
    assert.doesNotMatch(JSON.stringify(report), /DO-NOT-EXPORT/);
  }
  const afterWin = originalPair(fixture.baseline.actions);
  afterWin.candidate.actions.push({type: "end"});
  const report = compareOriginal(afterWin);
  assert.deepEqual(report.firstDivergence, {index: 44, kind: "illegal-action"});
  assert.deepEqual(report.candidate.result, report.baseline.result);
});

test("valid prefixes, empty recordings, starting options and the first missing action", () => {
  const pair = originalPair([]);
  pair.baseline.setup = {seed: 0, deckIds: pair.baseline.setup.deckIds, options: {baseOrbs: {cowboy: 8, wizard: 4}, secondPlayerCards: 0}};
  pair.candidate.setup = structuredClone(pair.baseline.setup);
  const identical = compareOriginal(pair);
  assert.equal(identical.firstDivergence, null);
  assert.equal(identical.baseline.result, null);
  assert.deepEqual(identical.baseline.steps, []);
  assert.equal(identical.baseline.initialView.sides.cowboy.base, 8);
  pair.baseline.actions.push({type: "end"});
  assert.deepEqual(compareOriginal(pair).firstDivergence, {index: 0, kind: "length"});
  pair.candidate.setup.options.baseOrbs.wizard++;
  assert.deepEqual(compareOriginal(pair).firstDivergence, {index: -1, kind: "initial-state"});
});

test("unsupported setup, schema and attestation fail before an engine can silently use defaults", () => {
  const changes = [
    r => { r.schemaVersion = 2; }, r => { r.setup.seed = -1; }, r => { r.setup.seed = 0x100000000; },
    r => { r.setup.options.first = "both"; }, r => { r.setup.deckIds.cowboy = "starter-wizard"; },
    r => { r.setup.options.decks = {}; }, r => { r.setup.options.evenFight = true; },
    r => { r.setup.options.baseOrbs = {cowboy: 1}; }, r => { r.setup.options.secondPlayerCards = -1; },
    r => { r.actions = {}; }, r => { r.ruleset.commit = "HEAD"; }, r => { r.ruleset.commit = "a".repeat(40); },
    r => { r.ruleset.proposalSeal = "f".repeat(64); }, r => { r.ruleset.cardSha256 = "f".repeat(64); },
    r => { delete r.ruleset.proposalSeal; }, r => { r.ruleset.module = "untrusted.mjs"; },
  ];
  for (const change of changes) {
    const pair = structuredClone(fixture);
    change(pair.candidate);
    assert.throws(() => resolveReplayEngines(pair, engines), ReplayInputError);
  }
  assert.throws(() => compareReplayPair(fixture, {baseline: engines.candidate, candidate: engines.baseline}), /ruleset mismatch/);
  assert.throws(() => compareReplayPair(fixture, engines, {seat: "both"}), ReplayInputError);
});

test("the browser-targeted bundle and --billy CLI produce the same comparison as the synchronous API", async () => {
  const core = fileURLToPath(new URL("../../src/game/showdown/portable-replay.js", import.meta.url));
  const result = await build({bundle: true, platform: "browser", format: "esm", write: false, stdin: {
    resolveDir: scratch,
    contents: [
      `import {compareReplayPair} from ${JSON.stringify(core)};`,
      `import * as baseline from ${JSON.stringify(fileURLToPath(entries.baseline))};`,
      `import * as candidate from ${JSON.stringify(fileURLToPath(entries.candidate))};`,
      "export const run = pair => compareReplayPair(pair, {baseline, candidate});",
    ].join("\n"),
  }});
  const browserBundle = await import("data:text/javascript;base64," + Buffer.from(result.outputFiles[0].contents).toString("base64"));
  const actual = cli(["--billy"]);
  assert.equal(actual.status, 0, actual.stderr);
  assert.equal(actual.stderr, "");
  const expected = compareReplayPair(fixture, engines);
  assert.deepEqual(JSON.parse(actual.stdout), expected);
  assert.deepEqual(browserBundle.run(fixture), expected);
});

test("the CLI maps user inputs explicitly and distinguishes inequality, rejected actions and invalid input", () => {
  const args = ["--pair", "-", "--rulesets", "billy", "--seat", "wizard", "--fail-on-divergence"];
  const pair = originalPair([]);
  pair.candidate.actions.push({type: "end"});
  const difference = cli(args, JSON.stringify(pair));
  assert.equal(difference.status, 1, difference.stderr);
  assert.deepEqual(JSON.parse(difference.stdout), compareOriginal(pair, engines.baseline, "wizard"));
  pair.candidate.actions[0] = {type: "set", cardId: "PRIVATE-CHOICE"};
  const illegal = cli(args, JSON.stringify(pair));
  assert.equal(illegal.status, 2);
  assert.deepEqual(JSON.parse(illegal.stdout).firstDivergence, {index: 0, kind: "illegal-action"});
  assert.equal(JSON.parse(illegal.stderr).code, "illegal-action");
  assert.doesNotMatch(illegal.stdout + illegal.stderr, /PRIVATE-CHOICE/);
  for (const [flags, input] of [[["--pair", "-"], "{}"], [args, '{"PRIVATE-CHOICE":'], [args, '{"baseline":{},"candidate":{}}']]) {
    const invalid = cli(flags, input);
    assert.equal(invalid.status, 2);
    assert.equal(invalid.stdout, "");
    assert.equal(JSON.parse(invalid.stderr).code, "invalid-input");
    assert.doesNotMatch(invalid.stderr, /PRIVATE-CHOICE/);
  }
});

test("--minimize prints the shortest original prefixes that reproduce the Billy divergence", () => {
  const minimal = cli(["--billy", "--minimize"]);
  assert.equal(minimal.status, 0, minimal.stderr);
  assert.equal(minimal.stderr, "");
  const pair = {baseline: firstActions(fixture.baseline, 23), candidate: firstActions(fixture.candidate, 23)};
  assert.equal(minimal.stdout, JSON.stringify(pair, null, 2) + "\n");
  assert.deepEqual(pair.candidate.actions, pair.baseline.actions);
  const full = compareReplayPair(fixture, engines), report = compareReplayPair(pair, engines);
  assert.deepEqual(report.firstDivergence, {index: 22, kind: "events"});
  for (const side of ["baseline", "candidate"]) {
    assert.ok(pair[side].actions.length < fixture[side].actions.length);
    assert.deepEqual(report[side].steps, full[side].steps.slice(0, 23));
    assert.equal(report[side].result, null);
    // One action fewer on either side reports a missing action instead of the observed events.
    assert.deepEqual(compareReplayPair({...pair, [side]: firstActions(pair[side], 22)}, engines).firstDivergence,
      {index: 22, kind: "length"});
  }
  const recheck = cli(["--pair", "-", "--rulesets", "billy", "--minimize"], minimal.stdout);
  assert.equal(recheck.status, 0, recheck.stderr);
  assert.equal(recheck.stdout, minimal.stdout);
});

test("--minimize handles a differing deal, a missing action, matching streams, rejected actions and flag conflicts", () => {
  const minimize = pair => cli(["--pair", "-", "--rulesets", "billy", "--minimize"], JSON.stringify(pair));
  const opening = originalPair(fixture.baseline.actions.slice(0, 3));
  opening.candidate.setup.options.baseOrbs = 6;
  const missing = {baseline: firstActions(fixture.baseline, 10), candidate: fixture.candidate};
  for (const [pair, [left, right], divergence] of [
    [opening, [0, 0], {index: -1, kind: "initial-state"}],
    [missing, [10, 11], {index: 10, kind: "length"}],
  ]) {
    const expected = {baseline: firstActions(pair.baseline, left), candidate: firstActions(pair.candidate, right)};
    const minimal = minimize(pair);
    assert.equal(minimal.status, 0, minimal.stderr);
    assert.equal(minimal.stdout, JSON.stringify(expected, null, 2) + "\n");
    assert.deepEqual(compareReplayPair(expected, resolveReplayEngines(expected, engines)).firstDivergence, divergence);
  }
  const identical = originalPair(fixture.baseline.actions.slice(0, 4));
  const same = minimize(identical);
  assert.equal(same.status, 1);
  assert.deepEqual(JSON.parse(same.stdout), compareOriginal(identical));
  assert.equal(JSON.parse(same.stderr).code, "no-divergence");
  const rejected = structuredClone(fixture);
  rejected.candidate.actions[1].private = "DO-NOT-EXPORT";
  const illegal = minimize(rejected);
  assert.equal(illegal.status, 2);
  assert.deepEqual(JSON.parse(illegal.stdout), compareReplayPair(rejected, engines));
  assert.equal(JSON.parse(illegal.stderr).code, "illegal-action");
  assert.doesNotMatch(illegal.stdout, /DO-NOT-EXPORT/);
  const conflict = cli(["--billy", "--minimize", "--fail-on-divergence"]);
  assert.deepEqual([conflict.status, conflict.stdout, JSON.parse(conflict.stderr).code], [2, "", "invalid-input"]);
});
