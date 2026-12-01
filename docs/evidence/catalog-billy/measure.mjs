// Exploratory comparison on the original study seeds. Start in the repository root.
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {readFileSync, readdirSync} from "node:fs";
import {resolve} from "node:path";
import {cardStudy, loadEngine, playDeals, reportProblems, sha256, tally} from "../../../scripts/balance-evidence.mjs";

const dir = "reports/balance";
const commit = "07e2b791a08b29e72bd07a840b1759ecf4897d81";
const git = (...args) => execFileSync("git", args, {encoding: "utf8"}).trim();
assert.equal(git("rev-parse", "HEAD:src/game"), git("rev-parse", commit + ":src/game"));
assert.equal(git("status", "--porcelain", "--", "src/game"), "");
const engine = await loadEngine(resolve("."));
// This process owns its engine instance. The trial changes one in-memory stat.
assert.equal(engine.TYPES["cowboy-billy"].attack, 2);
engine.TYPES["cowboy-billy"].attack = 1;
const arms = {}, cards = {};
for (const file of readdirSync(dir).filter(name => name.startsWith("catalog-drawn-") && name.endsWith(".json")).sort()) {
  const baseline = JSON.parse(readFileSync(resolve(dir, file), "utf8"));
  assert.deepEqual(reportProblems(baseline), []);
  assert.equal(baseline.commit, commit);
  assert.deepEqual(baseline.seeds, {from: 70000, to: 70499, gamesPerDeal: 2});
  const focus = baseline.cardStudy.focus;
  const study = cardStudy(engine, focus);
  const trial = playDeals(study.engine, 70000, 500);
  assert.equal(trial.decksSha256, baseline.engine.decksSha256);
  let gained = 0, lost = 0;
  for (let i = 0; i < baseline.games; i++) {
    if (baseline.outcomes[i] !== "c" && trial.outcomes[i] === "c") gained++;
    if (baseline.outcomes[i] === "c" && trial.outcomes[i] !== "c") lost++;
  }
  const counts = tally(trial.outcomes);
  arms[focus] = {baselineCowboyWins: baseline.results.cowboy, candidateResults: counts.results,
    cowboyGains: gained, cowboyLosses: lost, candidateByStartingSide: counts.byStartingSide,
    candidateOutcomesSha256: sha256(trial.outcomes)};
  for (const type of study.measured) {
    assert.ok(!Object.hasOwn(cards, type));
    const {wins, games} = trial.perCard[type].drawn;
    cards[type] = {baseline: baseline.cards[type], candidate: {wins, games}};
  }
}
assert.deepEqual(Object.keys(cards).sort(), Object.keys(engine.TYPES).sort());
console.log(JSON.stringify({commit, seeds: [70000, 70499], seats: ["cowboy", "wizard"],
  attack: {baseline: 2, candidate: 1}, arms, cards}, null, 2));
