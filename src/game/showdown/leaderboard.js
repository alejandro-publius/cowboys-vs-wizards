// The in-game leaderboard: the real solo wins in the playtest log (src/match/showdown-playtest.js), ranked by turns
// within each Camp encounter. Pure: it only reads the lines it is given and keeps every eligible one; the screen
// decides how many to show.
import {duelList, newSave} from "./progress.js";
import {isDealSeed} from "./seed.js";

// The duel ids a solo Cowboy career logs. Practice, experiment, lesson, preview and two-player duels use other ids.
const CAREER_DUELS = new Set(duelList(newSave()).map((duel) => duel.id));
export const isCareerDuelId = id => CAREER_DUELS.has(id);
// buildLabel's shape in src/match/showdown-playtest.js, which src/game may not import.
const BUILD = /^[0-9a-f]{12}(\+local)?$/;

// entries: the log's lines, oldest first. Returns [{duel, name, build, rows: [{rank, turns, seed}]}], the group with
// the latest counted win first. Rows run from fewest turns; equal turns share a rank (1, 1, 3) and keep log order.
// A group is one exact duel id, encounter name and build: the Trail logs every stop as "trail" and a bounty its five
// hunts under one id, so the name keeps those apart. duel null: an older line with no duel id, grouped on its name.
// build null: no valid label was recorded. seed null: no deal seed was recorded.
export function leaderboard(entries) {
  const runs = new Set(), groups = new Map();
  (Array.isArray(entries) ? entries : []).forEach((entry, at) => {
    // The first line with a run id is that run, as in the log's add(); a later copy never counts, whatever it says.
    if (typeof entry?.run === "string" && entry.run !== "") {
      if (runs.has(entry.run)) return;
      runs.add(entry.run);
    }
    if (entry?.won !== true || !Number.isSafeInteger(entry.turns) || entry.turns < 1) return;
    const duel = typeof entry.duel === "string" ? entry.duel : null;
    if (typeof entry.name !== "string" || !entry.name || (duel !== null && !isCareerDuelId(duel))) return;
    const build = typeof entry.build === "string" && BUILD.test(entry.build) ? entry.build : null;
    const key = JSON.stringify([duel, entry.name, build]);
    if (!groups.has(key)) groups.set(key, {duel, name: entry.name, build, wins: []});
    const group = groups.get(key);
    group.latest = at;
    group.wins.push({turns: entry.turns, seed: isDealSeed(entry.seed) ? entry.seed : null});
  });
  return [...groups.values()].sort((a, b) => b.latest - a.latest).map(({duel, name, build, wins}) => {
    wins.sort((a, b) => a.turns - b.turns); // a stable sort: equal turns stay in log order
    let rank = 0;
    const rows = wins.map(({turns, seed}, index) => {
      if (index === 0 || turns !== wins[index - 1].turns) rank = index + 1;
      return {rank, turns, seed};
    });
    return {duel, name, build, rows};
  });
}
