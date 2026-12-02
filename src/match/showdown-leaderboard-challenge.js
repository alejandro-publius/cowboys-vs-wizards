import {isCareerDuelId} from "../game/showdown/leaderboard.js";
import {duelFor, duelList} from "../game/showdown/progress.js";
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

// Why the normal Camp start cannot play this challenge now, or null when it can: the link's released build, then its
// exact duel id and encounter name open in this save, then no card waiting on offer. Every Trail stop logs as "trail"
// and a bounty's hunts share one id, so only the name the start gives the duel tells them apart.
export function challengeProblem(challenge, build, save) {
  if (build !== challenge.build) return `This challenge is for build ${challenge.build}. This game is ${build ? `build ${build}` : "an unrecorded build"}.`;
  const duel = duelFor({...save, offer: null}, challenge.duel); // an unclaimed card only delays the start
  if (duel?.name === challenge.name) return save.offer ? "Choose your reward in Camp first." : null;
  const entry = duelList(save).find((each) => each.id === challenge.duel && (each.kind !== "trail" || each.name === challenge.name));
  const state = !entry ? `This game has no encounter named ${challenge.name}.`
    : entry.state === "locked" ? `${entry.name} is still locked.` : entry.state === "won" ? `${entry.name} is already won.` : "";
  return [state, duel && `This save is at ${duel.name}.`].filter(Boolean).join(" ") || "This encounter is unavailable in this save.";
}

export function personalChallengeBest(groups, challenge) {
  const encounter = groups.find(group => group.duel === challenge.duel &&
    group.name === challenge.name && group.build === challenge.build);
  return encounter?.rows.find(row => row.seed === challenge.seed)?.turns ?? null;
}
