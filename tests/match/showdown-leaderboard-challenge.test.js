import assert from "node:assert/strict";
import test from "node:test";
import {leaderboard} from "../../src/game/showdown/leaderboard.js";
import {choose, duelFor, newSave, settle} from "../../src/game/showdown/progress.js";
import {parseDealSeed} from "../../src/game/showdown/seed.js";
import {TRAIL} from "../../src/game/showdown/trail.js";
import {CampaignChanged, createCampaign} from "../../src/match/showdown-campaign.js";
import {bestChallenge, challengeLink, challengeProblem, personalChallengeBest, readChallenge} from "../../src/match/showdown-leaderboard-challenge.js";

const base = "https://game.example/showdown/";
const BUILD = "abcdef012345";
const entry = (turns, fields = {}) => ({
  duel: "trail", name: "Boot Hill", build: BUILD, seed: 0, turns, won: true, ...fields,
});
const shared = (duel, name, build = BUILD) => ({duel, name, build, seed: 42, turns: 9});
// A win claimed the way the Camp claims it, so the next start is open.
const win = (save, id = "trail") => {
  const won = settle(save, id, true).save;
  return won.offer ? choose(won, won.offer[0]) : won;
};
const afterTrail = () => TRAIL.reduce((save) => win(save), newSave());
const memoryStorage = () => {
  const map = new Map();
  return {getItem: (key) => (map.has(key) ? map.get(key) : null), setItem: (key, value) => map.set(key, String(value))};
};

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

test("a fresh career on the link's build can start its Boot Hill challenge on the link's seed, and checking writes nothing", () => {
  const url = new URL(challengeLink(base, bestChallenge(leaderboard([entry(9, {seed: 42})])[0])));
  const challenge = readChallenge(url);
  const fresh = newSave(), before = structuredClone(fresh);
  assert.equal(challengeProblem(challenge, BUILD, fresh), null);
  assert.equal(duelFor(fresh, challenge.duel).name, "Boot Hill", "the normal Trail start deals the shared encounter");
  assert.equal(parseDealSeed(url.searchParams.get("seed")), challenge.seed, "the page's seed, as src/app.js reads it, is the link's");
  assert.deepEqual(fresh, before);
});

test("every Trail stop logs as trail, so only the encounter name decides whether this save can start it", () => {
  const atRavenRoost = win(newSave());
  assert.equal(challengeProblem(shared("trail", "Boot Hill"), BUILD, atRavenRoost), "Boot Hill is already won. This save is at Raven Roost.");
  assert.equal(challengeProblem(shared("trail", "Raven Roost"), BUILD, atRavenRoost), null);
  assert.equal(challengeProblem(shared("trail", "The Bone Fence"), BUILD, atRavenRoost), "The Bone Fence is still locked. This save is at Raven Roost.");
  assert.equal(challengeProblem(shared("trail", "Boot Hill"), BUILD, afterTrail()), "Boot Hill is already won.");
  assert.equal(challengeProblem(shared("trail", "Nowhere"), BUILD, atRavenRoost), "This game has no encounter named Nowhere. This save is at Raven Roost.");
});

test("a link from an archived or unreleased build compares only", () => {
  assert.equal(challengeProblem(shared("trail", "Boot Hill", "000000000000"), BUILD, newSave()),
    "This challenge is for build 000000000000. This game is build abcdef012345.");
  assert.equal(challengeProblem(shared("trail", "Boot Hill"), `${BUILD}+local`, newSave()),
    "This challenge is for build abcdef012345. This game is build abcdef012345+local.");
  assert.equal(challengeProblem(shared("trail", "Boot Hill"), null, newSave()),
    "This challenge is for build abcdef012345. This game is an unrecorded build.");
});

test("locked encounters stay locked, and a bounty's hunts share one id told apart by name", () => {
  assert.equal(challengeProblem(shared("hunt:lantern-wraith", "The Lantern Wraith, hunt 1 of 5"), BUILD, newSave()), "The Lantern Wraith is still locked.");
  assert.equal(challengeProblem(shared("open", "Open range"), BUILD, win(newSave())), "Open range is still locked.");
  const done = afterTrail();
  assert.equal(challengeProblem(shared("rival:imp", "The Imp"), BUILD, done), "The Imp is still locked.");
  assert.equal(challengeProblem(shared("rival:stargazer", "The Stargazer"), BUILD, done), null);
  const twoHunts = win(win(done, "hunt:lantern-wraith"), "hunt:lantern-wraith");
  assert.equal(challengeProblem(shared("hunt:lantern-wraith", "The Lantern Wraith, hunt 2 of 5"), BUILD, twoHunts), "This save is at The Lantern Wraith, hunt 3 of 5.");
  assert.equal(challengeProblem(shared("hunt:lantern-wraith", "The Lantern Wraith, hunt 3 of 5"), BUILD, twoHunts), null);
  const captured = [1, 2, 3].reduce((save) => win(save, "hunt:lantern-wraith"), twoHunts);
  assert.equal(challengeProblem(shared("hunt:lantern-wraith", "The Lantern Wraith, hunt 5 of 5"), BUILD, captured), "The Lantern Wraith is already won.");
});

test("a card on offer delays only a challenge this save could start next", () => {
  const offered = settle(newSave(), "trail", true).save;
  assert.ok(offered.offer);
  assert.equal(challengeProblem(shared("trail", "Raven Roost"), BUILD, offered), "Choose your reward in Camp first.");
  assert.equal(challengeProblem(shared("trail", "Boot Hill"), BUILD, offered), "Boot Hill is already won. This save is at Raven Roost.");
});

test("a board drawn before another tab moved the career on is refused when its button is clicked", () => {
  const storage = memoryStorage();
  const board = createCampaign(storage), other = createCampaign(storage);
  const challenge = shared("trail", "Boot Hill");
  assert.equal(challengeProblem(challenge, BUILD, board.progress()), null);
  other.settle(other.trailDuel(), true);
  assert.equal(challengeProblem(challenge, BUILD, board.progress()), null, "the drawn view alone is stale");
  assert.throws(() => board.refresh(), CampaignChanged);
  assert.equal(challengeProblem(challenge, BUILD, board.progress()), "Boot Hill is already won. This save is at Raven Roost.");
});

test("a challenge can use a newly unlocked career it displayed while later changes still skip the click", () => {
  const storage = memoryStorage();
  const board = createCampaign(storage), other = createCampaign(storage);
  const raven = shared("trail", "Raven Roost");
  const initial = board.readSnapshot();
  assert.match(challengeProblem(raven, BUILD, initial.progress), /locked/);

  other.settle(other.trailDuel(), true);
  const reward = board.readSnapshot();
  assert.match(challengeProblem(raven, BUILD, reward.progress), /reward/);
  other.choose(other.progress().offer[0]);
  const available = board.readSnapshot();
  assert.equal(challengeProblem(raven, BUILD, available.progress), null);
  assert.equal(board.trailDuel().name, "Boot Hill", "reading the board preserves the prior write guard");
  assert.doesNotThrow(() => board.refresh(available));
  assert.equal(board.trailDuel().name, "Raven Roost");

  other.settle(other.trailDuel(), true);
  assert.throws(() => board.refresh(available), CampaignChanged, "a newer, unseen change skips the start");
  assert.match(challengeProblem(raven, BUILD, board.progress()), /already won/);
});
