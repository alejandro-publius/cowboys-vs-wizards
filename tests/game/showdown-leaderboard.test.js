// The in-game leaderboard's pure model (src/game/showdown/leaderboard.js), fed playtest log lines
// (src/match/showdown-playtest.js) as the screen would pass them.
import assert from "node:assert/strict";
import test from "node:test";
import {leaderboard} from "../../src/game/showdown/leaderboard.js";
import {LOG_LIMIT} from "../../src/game/showdown/playtest.js";
import {duelFor, duelList, newSave} from "../../src/game/showdown/progress.js";
import {PLAYTEST_KEY, buildLabel, createPlaytestLog} from "../../src/match/showdown-playtest.js";
import {practiceDuel} from "../../src/match/showdown-practice.js";
import {twoPlayers} from "../../src/match/showdown-session.js";

const BUILD_A = "4069bf99cf00", BUILD_B = "aebfd9a3c900+local";
// A finished solo Trail duel, shaped like the line src/ui/showdown-screen.js logs.
const win = (turns, more = {}) => ({name: "Boot Hill", won: true, turns, seconds: 60, rules: false, duel: "trail", ...more});
// A line from before run ids, duel ids, seeds and build labels were logged.
const old = (turns, name = "Boot Hill") => ({name, won: true, turns, seconds: 71, rules: false});
const memory = (seed = {}) => {
  const data = {...seed};
  return {data, getItem: (key) => (key in data ? data[key] : null), setItem: (key, value) => { data[key] = String(value); }};
};
const turnsOf = (board) => board.map(({duel, name, build, rows}) => [duel, name, build, rows.map((row) => row.turns)]);

test("older lines with no run, duel, seed or build still rank, on their name and apart from lines with a duel id", () => {
  assert.deepEqual(leaderboard([old(9), win(7, {run: "r1", seed: 3}), old(12), old(9, "Raven Roost")]), [
    {duel: null, name: "Raven Roost", build: null, rows: [{rank: 1, turns: 9, seed: null}]},
    {duel: null, name: "Boot Hill", build: null, rows: [{rank: 1, turns: 9, seed: null}, {rank: 2, turns: 12, seed: null}]},
    {duel: "trail", name: "Boot Hill", build: null, rows: [{rank: 1, turns: 7, seed: 3}]},
  ]);
});

test("a group is one exact duel id, encounter and build, and the group with the latest counted win comes first", () => {
  const hunt = (n) => ({name: `The Lantern Wraith, hunt ${n} of 5`, duel: "hunt:lantern-wraith", build: BUILD_A});
  assert.deepEqual(turnsOf(leaderboard([
    win(8, {build: BUILD_A}),
    win(11, {name: "Raven Roost", build: BUILD_A}), // every Trail stop is logged as "trail"
    win(6, {build: BUILD_B}),
    win(10),
    win(9, hunt(1)),
    win(12, hunt(2)), // a bounty's five hunts share one id
    win(13, {name: "The Imp", duel: "rival:imp", build: BUILD_A}),
    old(7, "The Imp"),
    win(7, {build: BUILD_A}),
    win(5, {name: "Raven Roost", build: BUILD_A, won: false}), // a loss neither ranks nor reorders
  ])), [
    ["trail", "Boot Hill", BUILD_A, [7, 8]],
    [null, "The Imp", null, [7]],
    ["rival:imp", "The Imp", BUILD_A, [13]],
    ["hunt:lantern-wraith", "The Lantern Wraith, hunt 2 of 5", BUILD_A, [12]],
    ["hunt:lantern-wraith", "The Lantern Wraith, hunt 1 of 5", BUILD_A, [9]],
    ["trail", "Boot Hill", null, [10]],
    ["trail", "Boot Hill", BUILD_B, [6]],
    ["trail", "Raven Roost", BUILD_A, [11]],
  ]);
});

test("independent runs with equal turns share a rank and keep log order; seconds, clock time and speed never decide", () => {
  assert.deepEqual(leaderboard([
    win(9, {seed: 1, seconds: 300}),
    win(7, {seed: 2, seconds: 90, ended: 1764633600000, speed: 1}),
    win(9, {seed: 3, seconds: 20}),
    win(7, {seed: 4, seconds: 10, ended: 1, speed: 4}),
    win(12, {seed: 5, seconds: 5}),
  ])[0].rows, [
    {rank: 1, turns: 7, seed: 2}, {rank: 1, turns: 7, seed: 4},
    {rank: 3, turns: 9, seed: 1}, {rank: 3, turns: 9, seed: 3},
    {rank: 5, turns: 12, seed: 5},
  ]);
});

test("losses, practice, two-player, synthetic and malformed lines never count", () => {
  for (const {id, name} of duelList(newSave())) assert.equal(leaderboard([win(5, {duel: id, name})])[0]?.duel, id, `${id} is a Camp duel`);
  assert.deepEqual(turnsOf(leaderboard([win(Number.MAX_SAFE_INTEGER), win(1)])), [["trail", "Boot Hill", null, [1, Number.MAX_SAFE_INTEGER]]]);
  const notCamp = [practiceDuel(0).duel, practiceDuel(60).duel, twoPlayers(),
    // Duels the screen never logs (src/match/showdown-*.js, src/ui/wizard-lesson.js) and ids no build wrote.
    ...["book:cowboy-deadeye", "outrider:1", "turn:1", "earned", "even-fight", "lesson", "wizard:open", "", "Trail", "trail ", "rival:", "hunt:nobody"]
      .map((id) => ({id, name: "Boot Hill"}))];
  assert.deepEqual(leaderboard([
    null, undefined, 9, "Boot Hill", [], {},
    win(5, {won: false}), win(5, {won: "true"}), win(5, {won: 1}), win(5, {won: undefined}),
    win(0), win(-3), win(4.5), win(NaN), win(Infinity), win("5"), win(2 ** 53), win(null), win(undefined),
    win(5, {name: ""}), win(5, {name: 7}), win(5, {name: undefined}),
    ...notCamp.map(({id, name}) => win(5, {duel: id, name})),
  ]), []);
  for (const input of [null, undefined, {}, "[]", 3]) assert.deepEqual(leaderboard(input), []);
});

test("an unreadable build or seed is shown as unknown, never copied through", () => {
  for (const build of ["", "main", "4069bf99cf00 Ann", "/home/tester/build", "4069BF99CF00", "4069bf99cf0", "4069bf99cf00+dirty", 12, {id: 1}, null, BUILD_A, BUILD_B]) {
    assert.equal(leaderboard([win(5, {build})])[0].build, buildLabel(build), `build ${JSON.stringify(build)}`);
  }
  for (const seed of [-1, 1.5, 2 ** 32, NaN, Infinity, "7", null, undefined]) {
    assert.deepEqual(leaderboard([win(5, {seed})])[0].rows, [{rank: 1, turns: 5, seed: null}], `seed ${String(seed)}`);
  }
  assert.deepEqual(leaderboard([win(5, {seed: 0}), win(5, {seed: 2 ** 32 - 1})])[0].rows.map((row) => row.seed), [0, 2 ** 32 - 1]);
});

test("a run id counts once and its first line decides; lines without a run id are independent runs", () => {
  assert.deepEqual(leaderboard([
    win(9, {run: "a", seed: 1}),
    win(9, {run: "a", seed: 1}), // the same run reported twice
    win(3, {run: "a", name: "Raven Roost", seed: 1}), // or under another encounter
    win(4, {run: "b", seed: 2, won: false}),
    win(4, {run: "b", seed: 2}), // a copy of a lost run that claims a win
    win(9, {run: "c", seed: 3}), // an independent run with equal turns
    win(8, {run: "", seed: 4}), win(8, {run: "", seed: 5}), // an empty run id is no run id
    win(8, {seed: 6}), win(8, {seed: 7}),
  ]), [{duel: "trail", name: "Boot Hill", build: null, rows: [
    {rank: 1, turns: 8, seed: 4}, {rank: 1, turns: 8, seed: 5}, {rank: 1, turns: 8, seed: 6}, {rank: 1, turns: 8, seed: 7},
    {rank: 5, turns: 9, seed: 1}, {rank: 5, turns: 9, seed: 3},
  ]}]);
});

test("Camp duels added through the existing playtest log rank beside the older lines it already held", () => {
  // As older builds stored them: a line from before duel ids, and the two wins of tests/match/showdown-playtest.test.js.
  const older = [old(9),
    {name: "Boot Hill", won: true, turns: 13, seconds: 53, rules: false, run: "old-1", duel: "trail", seed: 7},
    {name: "Raven Roost", won: true, turns: 11, seconds: 34, rules: false, run: "old-2", duel: "trail", seed: 8}];
  const storage = memory({[PLAYTEST_KEY]: JSON.stringify(older)});
  const log = createPlaytestLog(storage, {build: BUILD_A});
  const pastTrail = {...newSave(), wins: 6};
  // The line src/ui/showdown-screen.js adds when a solo Camp duel ends.
  const finish = (duel, won, turns, run, seed) => log.add({name: duel.name, won, turns, seconds: 40, rules: false, run, duel: duel.id, seed});
  assert.equal(finish(duelFor(newSave(), "trail"), true, 10, "n1", 21), true);
  assert.equal(finish(duelFor(pastTrail, "hunt:lantern-wraith"), false, 6, "n2", 22), true);
  assert.equal(finish(duelFor(pastTrail, "hunt:lantern-wraith"), true, 14, "n3", 23), true);
  assert.equal(finish(duelFor(pastTrail, "open"), true, 10, "n4", 24), true);
  assert.equal(finish(duelFor(newSave(), "trail"), true, 4, "n1", 25), false, "the log refuses a second report of run n1");
  const lines = structuredClone(log.entries()), text = storage.data[PLAYTEST_KEY];
  assert.deepEqual(leaderboard(log.entries()), [
    {duel: "open", name: "Open range", build: BUILD_A, rows: [{rank: 1, turns: 10, seed: 24}]},
    {duel: "hunt:lantern-wraith", name: "The Lantern Wraith, hunt 1 of 5", build: BUILD_A, rows: [{rank: 1, turns: 14, seed: 23}]},
    {duel: "trail", name: "Boot Hill", build: BUILD_A, rows: [{rank: 1, turns: 10, seed: 21}]},
    {duel: "trail", name: "Raven Roost", build: null, rows: [{rank: 1, turns: 11, seed: 8}]},
    {duel: "trail", name: "Boot Hill", build: null, rows: [{rank: 1, turns: 13, seed: 7}]},
    {duel: null, name: "Boot Hill", build: null, rows: [{rank: 1, turns: 9, seed: null}]},
  ]);
  assert.deepEqual(log.entries(), lines, "ranking leaves the log's lines as they were");
  assert.equal(storage.data[PLAYTEST_KEY], text, "and writes nothing");
});

test("a full log keeps every eligible win in the model, and the input is never changed", () => {
  const full = Object.freeze(Array.from({length: LOG_LIMIT}, (_, i) => Object.freeze(win(1 + (i % 20), {run: `r${i}`, seed: i}))));
  const board = leaderboard(full); // frozen: any write to the input would throw
  assert.equal(board.length, 1);
  const {rows} = board[0];
  assert.equal(rows.length, LOG_LIMIT);
  rows.forEach((row, i) => {
    assert.equal(row.rank, 1 + rows.filter((other) => other.turns < row.turns).length);
    if (i) assert.ok(rows[i - 1].turns < row.turns || rows[i - 1].seed < row.seed, "fewest turns first, then log order");
  });
  assert.deepEqual(leaderboard(full), board, "the same log gives the same board");
});
