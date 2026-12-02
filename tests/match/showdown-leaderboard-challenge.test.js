import assert from "node:assert/strict";
import test from "node:test";
import {leaderboard} from "../../src/game/showdown/leaderboard.js";
import {bestChallenge, challengeLink, personalChallengeBest, readChallenge} from "../../src/match/showdown-leaderboard-challenge.js";

const base = "https://game.example/showdown/";
const entry = (turns, fields = {}) => ({
  duel: "trail", name: "Boot Hill", build: "abcdef012345", seed: 0, turns, won: true, ...fields,
});

test("a link carries only a ranked result and opens the same encounter and deal", () => {
  const source = Object.freeze([Object.freeze(entry(5, {run: "private-local-id", seconds: 40, rules: true}))]);
  const [group] = leaderboard(source);
  const score = bestChallenge(group);
  const url = new URL(challengeLink(base + "?some=unrelated#something", score));
  assert.equal(url.pathname, "/showdown/");
  assert.deepEqual([...url.searchParams], [["room", "leaderboard"], ["seed", "0"]]);
  assert.deepEqual(readChallenge(url), {duel: "trail", name: "Boot Hill", build: "abcdef012345", turns: 5, seed: 0});
  assert.doesNotMatch(url.href, /private-local-id|seconds|rules|unrelated/);
  assert.deepEqual(source, [entry(5, {run: "private-local-id", seconds: 40, rules: true})]);
});

test("a comparison uses only local wins on the same named encounter, build and seed", () => {
  const score = bestChallenge(leaderboard([entry(8)])[0]);
  const local = [entry(1, {seed: 3}), entry(2, {name: "Raven Roost"}), entry(3, {build: "123456abcdef"}),
    entry(4, {won: false}), entry(10), entry(7)];
  const board = leaderboard(local);
  assert.equal(personalChallengeBest(board, score), 7);
  assert.equal(personalChallengeBest(leaderboard(local.slice(0,4)), score), null);
  assert.deepEqual(board, leaderboard(local));
});

test("old and local-only results can rank locally and a shareable result needs a recorded seed", () => {
  for (const fields of [{build: null}, {build: "abcdef012345+local"}, {duel: null}, {seed: null}]) {
    const board = leaderboard([entry(3, fields)]);
    assert.equal(board.length, 1);
    assert.equal(bestChallenge(board[0]), null);
  }
  const best = bestChallenge(leaderboard([entry(3, {seed: null}), entry(4, {seed: 2})])[0]);
  assert.equal(best.turns, 4);
  assert.equal(challengeLink("file:///private/folder/game.html", best), null);
  assert.equal(challengeLink("invalid URL", best), null);
});

test("malformed or incompatible challenge links never enter the board", () => {
  const score = bestChallenge(leaderboard([entry(8)])[0]);
  const link = challengeLink(base, score);
  const changed = new URL(link);
  changed.searchParams.set("seed", "1");
  assert.equal(readChallenge(changed), null);
  const duplicate = new URL(link);
  duplicate.hash += "&score=123";
  assert.equal(readChallenge(duplicate), null);
  const wrongRoom = new URL(link);
  wrongRoom.searchParams.delete("room");
  assert.equal(readChallenge(wrongRoom), null);
  for (const payload of ["broken", JSON.stringify([2, "trail", "Boot Hill", score.build, 0, 1]),
    JSON.stringify([1, "practice:0", "Boot Hill", score.build, 0, 1]),
    JSON.stringify([1, "trail", "Boot Hill", score.build, 0, -1]),
    JSON.stringify([1, "trail", "Boot Hill", score.build, 0, 1, "extra"]), "a".repeat(3000)]) {
    const url = new URL(link);
    url.hash = new URLSearchParams({score: payload});
    assert.equal(readChallenge(url), null);
  }
  assert.deepEqual(leaderboard([]), []);
});
