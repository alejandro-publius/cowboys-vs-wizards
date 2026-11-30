// Compile and measure a single requested card change without writing to the game's catalog.
// The native workflow uses a dedicated checkout and supplies .artifacts/circle/request.json.
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {mkdtempSync, readFileSync, rmSync, writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {fileURLToPath} from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const [mode, ...extra] = process.argv.slice(2);
assert.ok(["check", "sample"].includes(mode) && !extra.length, "expected check or sample");
const {card, proposal} = JSON.parse(readFileSync(join(root, ".artifacts/circle/request.json"), "utf8"));
assert.equal(typeof card, "string");
assert.match(card, /^[a-z][a-z0-9-]{0,31}$/);
assert.equal(typeof proposal, "string");
const change = /^(stars|attack|health|copies) = (0|[1-9][0-9]*)$/.exec(proposal);
assert.ok(change || proposal === "review existing", "expected one exact stat proposal or review existing");
const source = execFileSync("git", ["rev-parse", "HEAD"], {cwd: root, encoding: "utf8"}).trim();
const cards = ".kiro/specs/duel-card-pipeline/cards";
const files = ["package.json", cards, "src/game", "src/ui/billy-replay.data.js",
  ...["showdown-smoke", "night-review", "billy-replay-engine", "sync-card-specs"].map(name => "scripts/" + name + ".mjs")];
const trial = mkdtempSync(join(tmpdir(), "showdown-circle-"));
const node = (...args) => execFileSync(process.execPath, args, {cwd: trial, encoding: "utf8", maxBuffer: 8_000_000});
const simulate = () => JSON.parse(node("scripts/showdown-smoke.mjs", "--from", "0", "--count", "100", "--json"));
const summarize = r => ({results: r.results, byOpener: r.byOpener, card: r.cards[card], recordsSha256: r.recordsSha256});
try {
  const archive = execFileSync("git", ["archive", source, "--", ...files], {cwd: root, maxBuffer: 24_000_000});
  execFileSync("tar", ["-xf", "-", "-C", trial], {input: archive});
  node("scripts/sync-card-specs.mjs", "--check");
  const path = join(trial, cards, card + ".json");
  const spec = JSON.parse(readFileSync(path, "utf8"));
  assert.equal(spec.type, card);
  const baseline = mode === "sample" ? simulate() : null;
  let before = null, after = null;
  if (change) {
    const field = change[1];
    assert.ok(Object.hasOwn(spec, field), "field absent from card");
    before = spec[field];
    after = Number(change[2]);
    assert.ok(Number.isSafeInteger(after), "invalid integer");
    spec[field] = after;
    writeFileSync(path, JSON.stringify(spec) + "\n");
  }
  node("scripts/sync-card-specs.mjs");
  node("scripts/sync-card-specs.mjs", "--check");
  const receipt = {source, card, proposal, before, after};
  if (baseline) {
    const candidate = simulate();
    receipt.baseline = summarize(baseline);
    receipt.candidate = summarize(candidate);
    assert.equal(candidate.records.length, 200);
    assert.equal(baseline.records.length, candidate.records.length);
    receipt.winnerChanges = {};
    for (const [i, row] of baseline.records.entries()) {
      const other = candidate.records[i];
      assert.equal(row.seed, other.seed);
      assert.equal(row.first, other.first);
      if (row.winner !== other.winner) {
        const key = row.winner + "-to-" + other.winner;
        receipt.winnerChanges[key] = (receipt.winnerChanges[key] ?? 0) + 1;
      }
    }
    const seen = candidate.cards[card];
    receipt.measured = Boolean(change && before !== after && seen?.status === "observed" &&
      change[1] !== "copies" && seen.engineStats?.[change[1]] === after);
  }
  console.log(JSON.stringify(receipt, null, 2));
} finally {
  rmSync(trial, {recursive: true, force: true});
}
