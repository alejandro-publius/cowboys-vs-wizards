import {execFileSync, spawnSync} from "node:child_process";
import {existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join, resolve} from "node:path";
import {fileURLToPath, pathToFileURL} from "node:url";
import {arcDecks, arcs, boardPreviewCards} from "../src/match/showdown-arc-preview.js";
import {PLAYTEST_TYPES, TYPES} from "../src/game/showdown/cards.js";
import {battlefield} from "../src/ui/showdown-3d/battlefields.js";
import {BOT, loadEngine, playDeals, SEAT_ORDER, tally} from "./balance-evidence.mjs";
import {evaluateBalanceRequirements, loadBalanceContract} from "./showdown-balance-contract.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const cohorts = [{name: "tune", from: 0}, {name: "holdout", from: 200000}];
const releaseDeals = 400;
const maxCardSwing = 5; // Percentage points per starting side, for one card swap.
const minPlayed = 25;
const sha = /^[a-f0-9]{40}$/;

const git = (...args) => execFileSync("git", args, {cwd: root, encoding: "utf8"}).trim();

export function arcProblems(arc, engine, stock) {
  const problems = [];
  for (const card of arc.cards) {
    try { arcDecks([card], stock, engine.TYPES); } catch (error) { problems.push(error.message); }
  }
  if (!problems.length) {
    try { arcDecks(arc.cards, stock, engine.TYPES); } catch (error) { problems.push(error.message); }
  }
  return problems;
}

async function evenEngine(dir) {
  const engine = await loadEngine(dir);
  const {EVEN_FIGHT_DECKS} = await import(pathToFileURL(join(dir, "src/game/showdown/rules.js")).href);
  return {...engine, DECKS: EVEN_FIGHT_DECKS};
}

function play(engine, decks, from, deals) {
  return playDeals({...engine, DECKS: decks,
    createShowdown: (seed, options) => engine.createShowdown(seed, {...options, decks, evenFight: true})}, from, deals);
}

export function measure(baseline, candidate, {from, deals, cards, contract}) {
  const before = tally(baseline.outcomes), after = tally(candidate.outcomes);
  const games = 2 * deals;
  const pct = (count, total = games) => 100 * count / total;
  const pp = (n) => Math.round(n * 1000) / 1000;
  const seatSwingPp = Object.fromEntries(SEAT_ORDER.map(first => [
    first, pp(pct(after.byStartingSide[first].cowboy - before.byStartingSide[first].cowboy, deals)),
  ]));
  const exposure = cards.map(({id}) => ({id, ...candidate.perCard[id]}));
  const firstChange = [...candidate.outcomes].findIndex((outcome, i) => baseline.outcomes[i] !== outcome);
  const witness = firstChange === -1 ? null : {seed: from + Math.floor(firstChange / 2),
    first: SEAT_ORDER[firstChange % 2], baseline: baseline.outcomes[firstChange], candidate: candidate.outcomes[firstChange]};
  const requirements = evaluateBalanceRequirements(contract, {
    cowboyShare: pct(after.results.cowboy), wizardShare: pct(after.results.wizard),
    seatSkew: pp(Math.abs(pct(after.seats.first) - 50)), baselineSeatSkew: pp(Math.abs(pct(before.seats.first) - 50)),
  });
  return {games, baseline: before, candidate: after, seatSwingPp, exposure, witness, requirements,
    outcomes: {baseline: baseline.outcomes, candidate: candidate.outcomes},
    decks: {baseline: baseline.decksSha256, candidate: candidate.decksSha256}};
}

async function compare(arc, engine, base, release) {
  const scratch = mkdtempSync(join(tmpdir(), "showdown-arc-base-"));
  try {
    const archive = execFileSync("git", ["archive", base, "src/game"], {cwd: root});
    execFileSync("tar", ["-xf", "-", "-C", scratch], {input: archive});
    writeFileSync(join(scratch, "package.json"), '{"type":"module"}\n');
    const baseline = await evenEngine(scratch);
    const variants = [{id: "candidate-stock", cards: []},
      ...arc.cards.map(card => ({id: card.id, cards: [card]})), {id: "full-arc", cards: arc.cards}];
    const contract = loadBalanceContract();
    const deals = release ? releaseDeals : 32;
    return (release ? cohorts : cohorts.slice(0, 1)).map(({name, from}) => {
      const control = play(baseline, baseline.DECKS, from, deals);
      const candidateStock = play(engine, engine.DECKS, from, deals);
      const variantsMeasured = variants.map(({id, cards}) => {
        const run = cards.length ? play(engine, arcDecks(cards, engine.DECKS, engine.TYPES), from, deals) : candidateStock;
        const result = measure(id === "candidate-stock" || id === "full-arc" ? control : candidateStock,
          run, {from, deals, cards, contract});
        const problems = [];
        if (id === "candidate-stock" && result.witness) problems.push("the stock Even Fight outcome changed");
        if (id === "full-arc") {
          problems.push(...result.requirements.filter(({pass}) => !pass).map(({id}) => `${id} failed`));
        }
        if (cards.length === 1 && Object.values(result.seatSwingPp).some(shift => Math.abs(shift) > maxCardSwing)) {
          problems.push(`one-card change exceeds ${maxCardSwing} percentage points in a starting seat`);
        }
        for (const card of result.exposure) {
          if (card.played.games < minPlayed) problems.push(`${card.id} was played in fewer than ${minPlayed} games`);
        }
        return {id, ...result, problems};
      });
      return {name, seeds: {from, to: from + deals - 1, gamesPerDeal: 2}, variants: variantsMeasured};
    });
  } finally {
    rmSync(scratch, {recursive: true, force: true});
  }
}

function runCheck(name, args, directory) {
  const result = spawnSync(process.execPath, args, {cwd: root, encoding: "utf8", timeout: 240000, maxBuffer: 4 * 1024 * 1024});
  const log = `${name}.log`;
  writeFileSync(join(directory, log), (result.stdout ?? "") + (result.stderr ?? "") + (result.error?.message ?? ""));
  return {name, pass: result.status === 0 && !result.error, exit: result.status, log};
}

async function main([id, mode, base, extra]) {
  const plan = arcs.find(entry => entry.id === id);
  if (!plan || !["--status", "--preview", "--release"].includes(mode) || extra || (mode === "--status" ? base : !sha.test(base ?? ""))) {
    throw new Error("Usage: check-showdown-arc.mjs <arc-id> --status | <arc-id> --preview|--release <base-commit>");
  }
  const arc = mode === "--preview" ? {...plan, cards: boardPreviewCards(plan)} : plan;
  const revision = git("rev-parse", "HEAD");
  const dirty = Boolean(git("status", "--porcelain", "--untracked-files=all"));
  const engine = {...await evenEngine(root), TYPES: PLAYTEST_TYPES};
  const contentTest = `tests/match/showdown-arc-${id}.test.js`;
  const problems = arcProblems(arc, engine, engine.DECKS);
  if (!battlefield(arc.id)) problems.push(`battlefield ${arc.id} is absent from the illustrated build`);
  if (!existsSync(resolve(root, contentTest))) problems.push("arc content acceptance tests are missing");
  const canPlaytest = problems.length === 0;
  if (mode !== "--preview") {
    if (battlefield(arc.id)?.provisional) problems.push(`${arc.name} uses provisional terrain and static scenery`);
    for (const {id} of arc.cards) {
      if (Object.hasOwn(PLAYTEST_TYPES, id) && !Object.hasOwn(TYPES, id)) problems.push(`${id} is preview-only and needs final art and production registration`);
    }
  }
  const today = new Date().toLocaleDateString("sv-SE", {timeZone: "America/Los_Angeles"});
  const overdue = arc.readyBy !== null && today > arc.readyBy;
  const report = {arc: id, name: arc.name, numeral: arc.numeral, revision, dirty, readyBy: arc.readyBy,
    releaseDate: arc.releaseDate, overdue, mode: mode.slice(2), verdict: problems.length ? "blocked" : "unchecked", problems};

  if (mode !== "--status") {
    if (dirty) throw new Error("Review a clean candidate commit so the receipt identifies the tested source.");
    git("merge-base", "--is-ancestor", base, revision);
    const directory = resolve(root, ".artifacts/showdown-arcs", id, revision, report.mode);
    mkdirSync(directory, {recursive: true});
    report.baseline = base;
    report.bot = BOT;
    report.checks = [];
    if (canPlaytest) {
      const checks = [
        ["cards", ["scripts/sync-card-specs.mjs", "--check"]],
        ["arc-content", ["--test", contentTest, "tests/match/showdown-battlefield-art.test.js"]],
        ["build", ["scripts/stage-pages.mjs", "--commit", revision]],
        ["map-browser", ["scripts/check-pages-tree.mjs", "--commit", revision, "--browser", "--arc", id,
          "--out-dir", join(directory, "browser")]],
      ];
      for (const [name, args] of checks) {
        const result = runCheck(name, args, directory);
        report.checks.push(result);
        if (!result.pass) problems.push(`${name} check failed (see ${result.log})`);
        if (name === "build" && !result.pass) break;
      }
      report.balance = await compare(arc, engine, base, mode === "--release");
      for (const range of report.balance) {
        for (const arm of range.variants) problems.push(...arm.problems.map(reason => `${range.name}, ${arm.id}: ${reason}`));
      }
    }
    report.verdict = problems.length ? "blocked" : mode === "--release" ? "automated-checks-passed" : "preview-checked";
    if (mode === "--preview" && report.balance) {
      // The short pass is for tuning. Keep the release-policy warnings visible in its receipt.
      report.verdict = report.checks.every(check => check.pass) ? "preview-checked" : "blocked";
    }
    report.receipt = `.artifacts/showdown-arcs/${id}/${revision}/${report.mode}/receipt.json`;
    writeFileSync(join(directory, "receipt.json"), JSON.stringify(report, null, 2) + "\n");
    if (report.verdict === "blocked") process.exitCode = 1;
  }
  console.log(JSON.stringify(report, null, 2));
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try { await main(process.argv.slice(2)); } catch (error) {
    console.error(error.message);
    process.exitCode = 2;
  }
}
