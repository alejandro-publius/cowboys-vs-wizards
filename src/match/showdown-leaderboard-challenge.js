import {isCareerDuelId} from "../game/showdown/leaderboard.js";
import {isDealSeed} from "../game/showdown/seed.js";
import {buildLabel} from "./showdown-playtest.js";

// A shared score is a player's claim. Only local completed duels can enter the rankings.
function shareable({duel, name, build, seed, turns}) {
  return isCareerDuelId(duel) && typeof name === "string" && name.length <= 100 &&
    name.trim().length > 0 && !/\p{Cc}/u.test(name) &&
    typeof build === "string" && buildLabel(build) === build && !build.endsWith("+local") &&
    isDealSeed(seed) && Number.isSafeInteger(turns) && turns > 0;
}

export function bestChallenge(group) {
  if (!group) return null;
  for (const {turns, seed} of group.rows) {
    const score = {duel: group.duel, name: group.name, build: group.build, seed, turns};
    if (shareable(score)) return score;
  }
  return null;
}

export function challengeLink(base, score) {
  if (!score || !shareable(score)) return null;
  let url;
  try { url = new URL(base); } catch { return null; }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  url.search = new URLSearchParams({room: "leaderboard", seed: String(score.seed)}).toString();
  const payload = [1, score.duel, score.name, score.build, score.seed, score.turns];
  url.hash = new URLSearchParams({score: JSON.stringify(payload)}).toString();
  return url.href;
}

export function readChallenge(url) {
  if (url.searchParams.get("room") !== "leaderboard" || url.hash.length > 2048) return null;
  const values = new URLSearchParams(url.hash.slice(1)).getAll("score");
  if (values.length !== 1) return null;
  let payload;
  try { payload = JSON.parse(values[0]); } catch { return null; }
  if (!Array.isArray(payload) || payload.length !== 6 || payload[0] !== 1) return null;
  const [, duel, name, build, seed, turns] = payload;
  const score = {duel, name, build, seed, turns};
  const seeds = url.searchParams.getAll("seed");
  return shareable(score) && seeds.length === 1 && seeds[0] === String(seed) ? score : null;
}

export function personalChallengeBest(groups, challenge) {
  const encounter = groups.find(group => group.duel === challenge.duel &&
    group.name === challenge.name && group.build === challenge.build);
  return encounter?.rows.find(row => row.seed === challenge.seed)?.turns ?? null;
}
