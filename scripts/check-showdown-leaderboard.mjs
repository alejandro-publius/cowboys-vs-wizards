// The Camp leaderboard on the staged illustrated root (a Camp button opens it as a modal) and the graybox
// (details#camp-leaderboard), reached from the Camp and by ?room=leaderboard. Fixture runs are written only to
// the harness's local test browser, and the playtest log and campaign stored before the check are put back.
import assert from "node:assert/strict";
import {SAVE_KEY} from "../src/game/showdown/campaign-store.js";
import {choose, newSave, settle} from "../src/game/showdown/progress.js";
import {PLAYTEST_KEY, buildLabel} from "../src/match/showdown-playtest.js";
import {readChallenge} from "../src/match/showdown-leaderboard-challenge.js";

const VERSIONS = [
  {dir: "", title: "?menu=1", opener: '[data-camp-destination="camp-leaderboard"]', close: ["Escape", 27],
    board: 'document.getElementById("camp-leaderboard-rows")?.closest("dialog:modal")'},
  {dir: "graybox/", title: "graybox/", opener: "#camp-leaderboard > summary", close: ["Enter", 13],
    board: 'document.querySelector("details#camp-leaderboard[open]")'},
];

const KEYS = JSON.stringify([PLAYTEST_KEY, SAVE_KEY]);
const readStore = `${KEYS}.map((key) => localStorage.getItem(key))`;
const writeStore = (values) => `${KEYS}.forEach((key, i) => {
  const value = ${JSON.stringify(values)}[i];
  if (value === null) localStorage.removeItem(key); else localStorage.setItem(key, value);
})`;

// A career that has won and claimed Boot Hill and Raven Roost, where the fixture runs were played.
const claimTrail = (save) => {
  const won = settle(save, "trail", true).save;
  return won.offer ? choose(won, won.offer[0]) : won;
};
const CAREER = JSON.stringify(claimTrail(claimTrail(newSave())));

// A finished Trail duel as src/ui/showdown-screen.js logs it: every Trail stop shares the duel id "trail".
const trailRun = (name, turns, seed, build, won = true) => ({name, won, turns, seconds: 60, rules: false,
  run: `leaderboard-fixture-${seed}`, duel: "trail", seed, ...(build ? {build} : {})});
const loss = build => trailRun("Boot Hill", 4, 14, build, false);
const previousBuild = "000000000000";
const ranked = (build) => [trailRun("Boot Hill", 12, 13, build), trailRun("Raven Roost", 7, 21, build),
  trailRun("Boot Hill", 9, 11, build), trailRun("Boot Hill", 9, 12, build)];
const BOARDS = {
  "Boot Hill": [{rank: 1, turns: 9, seed: 11}, {rank: 1, turns: 9, seed: 12}, {rank: 3, turns: 12, seed: 13}],
  "Raven Roost": [{rank: 1, turns: 7, seed: 21}], // faster than Boot Hill, so a board merged by "trail" would fail
};

const READ_BOARD = `(() => {
  const body = document.getElementById("camp-leaderboard-rows"), text = (cell) => cell.textContent.trim();
  return {heads: [...(body.closest("table").tHead?.rows[0]?.cells ?? [])].map(text),
    rows: [...body.rows].map((row) => [...row.cells].map(text)),
    empty: document.getElementById("camp-leaderboard-empty").checkVisibility()};
})()`;
const pickGroup = (name, build, legacy = false) => `(() => {
  const select = document.getElementById("camp-leaderboard-group"), options = [...select.options];
  const found = options.filter((option) => option.textContent === ${JSON.stringify(name + " · " + (build ? "Build " + build : "Build unrecorded") + (legacy ? " · Legacy log" : ""))});
  if (found.length === 1) {
    select.value = found[0].value;
    for (const type of ["input", "change"]) select.dispatchEvent(new Event(type, {bubbles: true}));
  }
  return {found: found.length, options: options.map((option) => option.textContent.trim())};
})()`;

export async function checkShowdownLeaderboard({open, click, press, evaluate, wait}) {
  await open(VERSIONS[0].title);
  assert.match(await evaluate("location.hostname"), /^(127\.0\.0\.1|localhost)$/, "fixtures go only to the local staged site");
  const before = await evaluate(readStore);
  try {
    for (const version of VERSIONS) await checkVersion(version, {open, click, press, evaluate, wait});
  } finally {
    await evaluate(writeStore(before));
  }
}

async function checkVersion({dir, title, opener, close, board}, {open, click, press, evaluate, wait}) {
  const where = dir || "/", shown = `!!${board}?.checkVisibility()`;
  const intact = async (stored) => assert.deepEqual(await evaluate(readStore), stored,
    `${where}: the board leaves the playtest log and campaign as stored`);
  await open(title);
  await wait('!!document.getElementById("camp-practice")');
  const pageBuild = await evaluate('document.getElementById("camp-practice").dataset.build ?? null');
  assert.ok(buildLabel(pageBuild), `${where} has a public game build label`);
  const build = pageBuild.replace(/\+local$/, "");

  // A direct link while this build has no win: the empty state.
  let stored = [JSON.stringify([loss(build)]), CAREER];
  await evaluate(writeStore(stored));
  await open(`${dir}?room=leaderboard`);
  await wait(shown);
  const blank = await evaluate(READ_BOARD);
  assert.ok(blank.empty && !blank.rows.length, `${where}?room=leaderboard shows only the empty state: ${JSON.stringify(blank)}`);
  await intact(stored);

  // From the Camp, with wins on two Trail stops.
  stored = [JSON.stringify([loss(build), {name: "Boot Hill", won: true, turns: 13, seconds: 70, rules: false}, trailRun("Boot Hill", 3, 31, previousBuild),
    trailRun("Boot Hill", 2, 41), ...ranked(build)]), CAREER];
  await evaluate(writeStore(stored));
  await open(title);
  await click("#menu-play");
  await wait('!document.getElementById("showdown-camp").hidden');
  await click(opener);
  await wait(shown);
  const expectedGroups = [...Object.entries(BOARDS).map(([name, rows]) => [name, build, rows]),
    ["Boot Hill", previousBuild, [{rank: 1, turns: 3, seed: 31}]],
    ["Boot Hill", null, [{rank: 1, turns: 2, seed: 41}]],
    ["Boot Hill", null, [{rank: 1, turns: 13, seed: null}], true]];
  for (const [group, revision, expected, legacy] of expectedGroups) {
    const {found, options} = await evaluate(pickGroup(group, revision, legacy));
    assert.equal(options.length, 5, `${where}: all five archived and current boards are selectable`);
    assert.equal(found, 1, `${where}: one ${group} group for ${revision} in ${JSON.stringify(options)}`);
    const {heads, rows, empty} = await evaluate(READ_BOARD);
    const columns = ["rank", "turn", "seed"].map((word) => heads.findIndex((head) => head.toLowerCase().includes(word)));
    assert.ok(!columns.includes(-1), `${where}: rank, turns and deal seed columns in ${JSON.stringify(heads)}`);
    const runs = rows.map((cells) => {
      const [rank, turns, seed] = columns.map((i) => cells[i] === "Unrecorded" ? null : Number(cells[i]));
      return {rank, turns, seed};
    });
    assert.equal(empty, false, `${where} ${group}: the empty state is hidden`);
    assert.deepEqual(runs.map((run) => run.rank), expected.map((run) => run.rank), `${where} ${group}: listed by rank, equal turns sharing one`);
    assert.deepEqual(runs, expected, `${where} ${group}: this stop's wins on this build only`);
  }
  await evaluate(pickGroup("Boot Hill", build));
  await evaluate('Object.defineProperty(navigator, "clipboard", {configurable:true, value:{writeText: async text => {window.copiedChallenge = text;}}})');
  await click("#camp-leaderboard [data-copy-challenge]");
  await wait('typeof window.copiedChallenge === "string"');
  const link = new URL(await evaluate("window.copiedChallenge"));
  assert.deepEqual(readChallenge(link), {name: "Boot Hill", duel: "trail", build, seed: 11, turns: 9});
  assert.equal(link.hostname, "alejandro-publius.github.io", "the shared link opens the public game, not the local test server");
  await intact(stored);
  if (dir) await evaluate(`document.querySelector(${JSON.stringify(opener)}).focus()`);
  await press(...close);
  await wait(`!(${shown}) && document.activeElement?.matches(${JSON.stringify(opener)})`);

  // A second browser's log: a faster win on a different seed must not beat the shared run.
  stored = [JSON.stringify([trailRun("Boot Hill", 8, 12, build), trailRun("Boot Hill", 10, 11, build)]), CAREER];
  await evaluate(writeStore(stored));
  await open(dir + link.search + link.hash);
  await wait('document.querySelector("#camp-leaderboard .leaderboard-challenge")?.checkVisibility()');
  assert.match(await evaluate('document.querySelector("[data-challenge-score]").textContent'), /9 turns reported/);
  assert.match(await evaluate('document.querySelector("[data-challenge-comparison]").textContent'), /10 turns/);
  await intact(stored);
}
