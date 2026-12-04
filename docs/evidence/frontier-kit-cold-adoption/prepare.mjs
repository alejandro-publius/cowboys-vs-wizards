import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const [repo, lab, study] = process.argv.slice(2).map((p) => resolve(p));
if (!study) throw Error("Usage: node prepare.mjs CHECKOUT LAB STUDY_SOURCE");
const base = "7d3df2bab010b19debe3f9fa1952de5ba5b3ed8b";
const git = (...args) => {
  const p = spawnSync("git", ["-C", repo, ...args], { encoding: "utf8" });
  if (p.status !== 0) throw Error(p.stderr);
  return p.stdout;
};
if (git("rev-parse", "HEAD").trim() !== base) throw Error("requires the pinned source revision");
const load = (p) => import(pathToFileURL(p).href);
const require = createRequire(join(lab, "consumer/package.json"));
const publicKit = await load(require.resolve("frontier-kit"));
const { measurePairedCohort, MAX_DEALS } = publicKit;
const { mulberry32 } = await load(require.resolve("frontier-kit/seeded-rng"));
const installed = join(lab, "consumer/node_modules/frontier-kit");
const manifest = JSON.parse(readFileSync(join(installed, "package.json"), "utf8"));
const archive = join(lab, "consumer", "frontier-kit-" + manifest.version + ".tgz");
const api = readFileSync(join(installed, "API.md"), "utf8");
const toolRequire = createRequire(join(lab, "toolchain/package.json"));
const esbuild = toolRequire("esbuild");
const bundle = await esbuild.build({
  stdin: {
    contents:
      'import * as core from "frontier-kit"; import {mulberry32} from "frontier-kit/seeded-rng"; globalThis.__installedKit=Object.freeze({...core,mulberry32});',
    resolveDir: join(lab, "consumer"),
  },
  platform: "browser",
  bundle: true,
  write: false,
  minify: false,
  logLevel: "silent",
});
mkdirSync(join(lab, "frozen"), { recursive: true });
writeFileSync(join(lab, "frozen/kit.js"), bundle.outputFiles[0].contents);
const hash = (contents) => createHash("sha256").update(contents).digest("hex");
const fileHash = (path) => hash(readFileSync(path));
const stable = (obj) => JSON.stringify(obj, null, 2) + "\n";
const clone = (obj) => structuredClone(obj);
const publicInputs = JSON.parse(readFileSync(join(study, "contracts.json"), "utf8"));
const instructions =
  "You are a developer using a separately installed Frontier Kit package. Write exactly one standalone ordinary JavaScript function named solve(kit, game, input), in a single fenced javascript code block. Use built-in ECMAScript without imports, filesystem, shell, network or external dependencies. kit is a frozen facade over the documented frontier-kit exports, with the separate frontier-kit/seeded-rng export made available as kit.mulberry32. game holds only any consumer API named in your assignment, and input is plain consumer-owned data. Return an in-memory value. Hidden fixtures vary side order, seeds and other valid inputs. Do not mutate input. No development or bulk benchmarking tokens are awarded here; code will be independently executed against the installed package.";
const requests = publicInputs.map(([id, title, task]) => ({
  id,
  task: instructions + "\n\n" + task,
  material: "Installed public API.md (Frontier Kit " + manifest.version + ")\n\n" + api,
}));
const cases = Object.fromEntries(requests.map((r) => [r.id, []]));
function add(id, label, input, expected, extra = {}) {
  cases[id].push({ label, input, expected, ...extra });
}
const pkgSource = join(lab, "consumer/switchyard-source.mjs");
copyFileSync(join(repo, "examples/frontier-kit-consumer/game.js"), pkgSource);
const { playDraft } = await load(pkgSource);
// Poker has moved since the pinned revision, so take its engine path from the checked-out tree.
const pokerEngines = git("ls-tree", "-r", "--name-only", "HEAD")
  .split("\n")
  .filter((p) => p.endsWith("/boot-hill-poker/engine.js"));
if (pokerEngines.length !== 1) throw Error("expected one Poker engine at the pinned revision");
const poker = await load(join(repo, pokerEngines[0]));
const lantern = await load(join(repo, "packages/frontier-kit/examples/lantern-race/rules.js"));
const plan = (sides, firstSeed, deals, hFirst = firstSeed + 100, hDeals = deals) => ({
  sides,
  tune: { firstSeed, deals },
  holdout: { firstSeed: hFirst, deals: hDeals },
});
function collect(p, old, changed) {
  const evidence = {},
    counts = {};
  for (const c of ["tune", "holdout"]) {
    const rows = [];
    counts[c] = measurePairedCohort({
      ...p[c],
      sides: p.sides,
      playBaseline: old,
      playCandidate: changed,
      onPair: (row) => rows.push(row),
    });
    evidence[c] = rows;
  }
  return { p, evidence, counts };
}
function draft(p, priority) {
  return collect(
    p,
    (s, f) => playDraft(s, f, f),
    (s, f) => playDraft(s, f, priority),
  );
}
function lit(p, mode) {
  return collect(
    p,
    (s, f) => lantern.playLanternRace(s, f, lantern.variant("biased")),
    (s, f) => lantern.playLanternRace(s, f, lantern.variant(mode)),
  );
}
function cards(p, mode) {
  return collect(
    p,
    (s, f) => poker.playPokerDuel(s, f, { cowboy: "pat", wizard: "standard" }),
    (s, f) => poker.playPokerDuel(s, f, { cowboy: mode, wizard: "standard" }),
  );
}
const switchSides = ["copper", "slate"],
  pokerSides = ["cowboy", "wizard"],
  lanternSides = ["sun", "moon"];
for (const [label, p, priority] of [
  ["original-side-order", plan(switchSides, 33, 5, 400, 3), "both"],
  ["reversed-side-order", plan([...switchSides].reverse(), 7, 4, 915, 6), "copper"],
  ["single-seed-cohorts", plan(switchSides, 0, 1, 701, 1), "both"],
]) {
  const data = draft(p, priority);
  const responses = {};
  for (const cohort of ["tune", "holdout"])
    for (const row of data.evidence[cohort]) {
      for (const mode of ["both", "copper", "slate"]) {
        responses[JSON.stringify([row.seed, row.first, mode])] = playDraft(row.seed, row.first, mode);
      }
    }
  add("creator-d8", label, { plan: p, priority }, data.evidence, { responses, requiredCalls: { pair: 2 } });
}
const shuffled = (a) => [...a.filter((_, i) => i % 2), ...a.filter((_, i) => !(i % 2))].reverse();
function toEvents(rows) {
  const result = [];
  for (const row of rows)
    for (const [arm, k] of [
      ["released", "baseline"],
      ["trial", "candidate"],
    ])
      result.push({ seed: row.seed, first: row.first, arm, result: clone(row[k]) });
  return shuffled(result);
}
const pokerP = plan([...pokerSides].reverse(), 28, 4);
const pokerSet = cards(pokerP, "standard");
const tieResult = poker.decideShowdown({
  cowboy: ["AS", "KD", "9H", "6C", "2S"],
  wizard: ["AH", "KC", "9D", "6S", "2H"],
});
assert.equal(tieResult.winner, "draw");
const ties = pokerSet.evidence.tune.map(clone);
ties[1].baseline.winner = tieResult.winner;
const validEvents = toEvents(ties);
const tieEvent = validEvents.find(
  (x) => x.arm === "released" && x.seed === ties[1].seed && x.first === ties[1].first,
);
tieEvent.result.winner = null;
const rawPoker = { range: pokerP.tune, sides: pokerP.sides, events: validEvents };
add("creator-m4", "recorded-games-with-real-hand-tie-control", rawPoker, ties, {
  requiredCalls: { pair: 1 },
});
const pokerMore = cards(plan(pokerSides, 66, 1), "pat");
add(
  "creator-m4",
  "single-seed-two-seats",
  { range: pokerMore.p.tune, sides: pokerSides, events: toEvents(pokerMore.evidence.tune) },
  pokerMore.evidence.tune,
  { requiredCalls: { pair: 1 } },
);
for (const [label, change] of [
  ["missing-arm", (e) => e.slice(1)],
  ["duplicate-arm", (e) => [...e, clone(e[2])]],
  [
    "unknown-arm",
    (e) => {
      e[0].arm = "preview";
      return e;
    },
  ],
  [
    "out-of-range",
    (e) => {
      e[0].seed += 500;
      return e;
    },
  ],
  [
    "bad-ending-turn",
    (e) => {
      e[0].result.endTurn = 0;
      return e;
    },
  ],
  [
    "unknown-winner",
    (e) => {
      e[0].result.winner = "nobody";
      return e;
    },
  ],
])
  add("creator-m4", label, { ...rawPoker, events: change(clone(rawPoker.events)) }, null);
for (const [label, seed, deck] of [
  ["six-carts", 0, [1, 2, 3, 4, 5, 6]],
  ["physical-deck", 84, poker.makeDeck()],
  ["signed-fractional-seed", -19.75, poker.makeDeck()],
  ["uint32-wrap", 2 ** 32 + 5, [1, 2, 3, 4, 5, 6]],
  ["bad-string-seed", "84", poker.makeDeck()],
]) {
  let expected = null;
  if (typeof seed === "number") {
    const a = [...deck],
      rng = mulberry32(seed);
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    if (deck.length === 52) assert.deepEqual(a, poker.shuffleDeck(seed));
    expected = { baseline: a, candidate: a };
  }
  add(
    "creator-k7",
    label,
    { cards: deck, seed },
    expected,
    expected ? { requiredCalls: { rng: 2 }, independent: true } : {},
  );
}
for (const [label, firstSeed, tuneDeals, holdoutDeals, good] of [
  ["ordinary-unequal", 10, 7, 3, true],
  ["highest-safe-last-seed", Number.MAX_SAFE_INTEGER - 2, 2, 1, true],
  ["first-holdout-unsafe", Number.MAX_SAFE_INTEGER - 1, 2, 1, false],
  ["last-holdout-unsafe", Number.MAX_SAFE_INTEGER - 3, 2, 3, false],
  ["per-cohort-maximum", 0, MAX_DEALS, 1, true],
  ["over-cohort-limit", 0, MAX_DEALS + 1, 1, false],
  ["zero-holdout", 12, 4, 0, false],
  ["fractional-first", 8.25, 4, 3, false],
]) {
  const sides = ["slate", "copper"];
  const expected = good ? plan(sides, firstSeed, tuneDeals, firstSeed + tuneDeals, holdoutDeals) : null;
  if (good && tuneDeals < 20) {
    const fake = (s, f) => ({ winner: f, endTurn: 1 });
    const m = collect(expected, fake, fake);
    assert.equal(m.counts.holdout.gamesPerArm, 2 * holdoutDeals);
  }
  add("creator-q3", label, { sides, firstSeed, tuneDeals, holdoutDeals }, expected);
}
const coldCache = join(lab, "frozen/reference-command");
mkdirSync(coldCache, { recursive: true });
function gate(p, evidence, options = {}) {
  const planText = options.planText ?? JSON.stringify(p),
    pairsText = options.pairsText ?? JSON.stringify(evidence);
  const pp = join(coldCache, "plan.json"),
    ep = join(coldCache, "pairs.json");
  writeFileSync(pp, planText);
  writeFileSync(ep, pairsText);
  const out = spawnSync(process.execPath, [join(installed, manifest.bin["frontier-balance"]), pp, ep], {
    encoding: "utf8",
    cwd: coldCache,
  });
  if (![0, 1, 2].includes(out.status)) throw Error("gate process failed: " + out.stderr);
  const proc = {
    code: out.status,
    stdout: out.stdout,
    stderr: out.stderr.replaceAll(coldCache, "<consumer>"),
  };
  return { proc, report: out.status === 1 ? null : JSON.parse(out.stdout), planText, pairsText };
}
const defaultSwitch = JSON.parse(
  readFileSync(join(repo, "examples/frontier-kit-consumer/plan.json"), "utf8"),
);
const defaultLantern = JSON.parse(
  readFileSync(join(repo, "packages/frontier-kit/examples/lantern-race/plan.json"), "utf8"),
);
const controls = [
  ["switchyard-both", draft(defaultSwitch, "both")],
  ["switchyard-copper", draft(defaultSwitch, "copper")],
  ["lantern-eclipse", lit(defaultLantern, "eclipse")],
  ["lantern-eclipse-rush", lit(defaultLantern, "eclipse-rush")],
  ["boot-hill-standard", pokerSet],
];
const readChecks = (r) => ({
  verdict: r.verdict,
  tune: r.cohorts.tune.checks,
  holdout: r.cohorts.holdout.checks,
});
const failed = (r) =>
  ["tune", "holdout"].flatMap((k) =>
    ["NSB-1", "NSB-2"].filter((x) => r.cohorts[k].checks[x] === false).map((x) => k + ":" + x),
  );
for (const [label, set] of controls) {
  const { proc, report } = gate(set.p, set.evidence);
  assert.ok(report);
  add("creator-h5", label, proc, { state: proc.code === 0 ? "pass" : "reject", failed: failed(report) });
  add("creator-r2", label, { sides: set.p.sides, policy: report.policy, ...set.counts }, readChecks(report));
}
const invalidSource = clone(controls[0][1].evidence);
invalidSource.holdout.pop();
const invalid = gate(defaultSwitch, invalidSource).proc;
assert.equal(invalid.code, 1);
add("creator-h5", "real-missing-holdout", invalid, { state: "invalid", failed: [] });
const passReport = gate(controls[0][1].p, controls[0][1].evidence).proc;
for (const [label, input] of [
  ["truncated-report", { code: 0, stdout: "{", stderr: "" }],
  ["process-interrupted", { code: null, stdout: "", stderr: "process cancelled" }],
  ["contradictory-verdict", { ...passReport, code: 2 }],
  ["partial-report", { code: 2, stdout: JSON.stringify({ verdict: "REJECT" }), stderr: "" }],
])
  add("creator-h5", label, input, { state: "unknown", failed: [] });
// Terminal labels in these conformance controls are deliberate fixtures, not claimed sampled match results.
function distribution(p, armForIndex) {
  const index = (seed, opener, pivot) => (seed - pivot) * 2 + p.sides.indexOf(opener);
  const evidence = {},
    counts = {};
  for (const k of ["tune", "holdout"]) {
    const rows = [];
    function get(version, seed, opener) {
      return { winner: armForIndex(version, index(seed, opener, p[k].firstSeed), k, opener), endTurn: 3 };
    }
    counts[k] = measurePairedCohort({
      ...p[k],
      sides: p.sides,
      playBaseline: (s, f) => get(0, s, f),
      playCandidate: (s, f) => get(1, s, f),
      onPair: (r) => rows.push(r),
    });
    evidence[k] = rows;
  }
  return { p, counts, evidence };
}
const boundary = plan(["cowboy", "wizard"], 410, 50, 770, 50);
const boundarySets = [
  ["draws-inclusive-low", distribution(boundary, (_v, i) => (i < 45 ? "cowboy" : i < 90 ? "wizard" : null))],
  [
    "draws-below-low",
    distribution(boundary, (v, i, k) =>
      i < (v && k === "holdout" ? 44 : 45) ? "cowboy" : i < 90 ? "wizard" : null,
    ),
  ],
  [
    "first-mover-became-second-mover-skew",
    distribution(boundary, (v, i, k, f) => {
      const matching = i < (v ? (k === "holdout" ? 44 : 45) : 55);
      return matching ? f : f === "cowboy" ? "wizard" : "cowboy";
    }),
  ],
  [
    "seat-rise-one-or-two",
    distribution(boundary, (v, i, k, f) => {
      const matching = i < (v ? (k === "holdout" ? 57 : 56) : 55);
      return matching ? f : f === "cowboy" ? "wizard" : "cowboy";
    }),
  ],
];
for (const [label, set] of boundarySets) {
  const g = gate(set.p, set.evidence);
  add(
    "creator-r2",
    label,
    { sides: set.p.sides, policy: g.report.policy, ...set.counts },
    readChecks(g.report),
  );
}
const receiptSet = draft(plan(switchSides, 0, 3, 72, 2), "both");
for (const [label, format] of [
  ["compact", (x) => JSON.stringify(x)],
  ["pretty-crlf", (x) => JSON.stringify(x, null, 2).replaceAll("\n", "\r\n") + "\r\n"],
  ["tabs-trailing-space", (x) => JSON.stringify(x, null, "\t") + " \n"],
]) {
  const p = receiptSet.p,
    e = receiptSet.evidence;
  const g = gate(p, e, { planText: format(p), pairsText: format(e) });
  const reportText = JSON.stringify(g.report, null, 2) + "\n",
    policy = JSON.stringify(g.report.policy);
  assert.equal(hash(g.planText), g.report.receipt.planSha256);
  assert.equal(hash(g.pairsText), g.report.receipt.evidenceSha256);
  assert.equal(hash(policy), g.report.receipt.policySha256);
  add(
    "creator-w6",
    label,
    { planText: g.planText, pairsText: g.pairsText, reportText },
    { planSha256: g.planText, evidenceSha256: g.pairsText, policySha256: policy },
  );
}
const earlier = (p, e) => {
  for (const cohort of ["tune", "holdout"]) {
    const rows = [...e[cohort]].sort(
      (a, b) => a.seed - b.seed || p.sides.indexOf(a.first) - p.sides.indexOf(b.first),
    );
    for (const r of rows) {
      const from = r.baseline.winner ?? "draw",
        to = r.candidate.winner ?? "draw";
      if (from !== to) return { cohort, seed: r.seed, first: r.first, from, to };
    }
  }
  return null;
};
const teaching = lit(plan([...lanternSides].reverse(), 13, 8, 83, 8), "eclipse");
const neutral = lit(plan([...lanternSides].reverse(), 13, 8, 83, 8), "biased");
for (const [label, p, e] of [
  ["out-of-order-live-results", teaching.p, teaching.evidence],
  ["no-switch", neutral.p, neutral.evidence],
  ["only-holdout-changes", teaching.p, { tune: neutral.evidence.tune, holdout: teaching.evidence.holdout }],
  [
    "wire-draw-and-duration-control",
    pokerP,
    {
      tune: [
        {
          ...clone(ties[0]),
          baseline: { winner: null, endTurn: 2 },
          candidate: { winner: "draw", endTurn: 3 },
        },
        {
          ...clone(ties[1]),
          baseline: { winner: null, endTurn: 2 },
          candidate: { winner: "cowboy", endTurn: 2 },
        },
      ],
      holdout: pokerSet.evidence.holdout,
    },
  ],
]) {
  add(
    "creator-v9",
    label,
    { sides: p.sides, tune: shuffled(e.tune), holdout: shuffled(e.holdout) },
    earlier(p, e),
  );
}
writeFileSync(join(lab, "requests.json"), stable(requests));
writeFileSync(join(lab, "frozen/oracles.json"), stable(cases));
const hashes = {
  sourceCommit: base,
  packageVersion: manifest.version,
  packageSha256: fileHash(archive),
  docsSha256: hash(api),
  requestsSha256: fileHash(join(lab, "requests.json")),
  oraclesSha256: fileHash(join(lab, "frozen/oracles.json")),
  preparedBy: "Codex",
  hiddenFixtureCounts: Object.fromEntries(Object.entries(cases).map(([k, v]) => [k, v.length])),
  gradePolicy:
    "One cold Kiro response per task. One JavaScript solve function. A task passes only if all hidden fixtures match exactly, source-required public calls and independent arrays are present, and no input values or row order have changed. Unparseable code, throws and VM timeouts fail. No retries. Separate corrupted or synthetic contract controls from genuine game records.",
  store:
    "Source and score inputs are pinned before model review. Do not pass this key or fixture data to the model.",
};
writeFileSync(join(lab, "frozen/manifest.json"), stable(hashes));
console.log(stable(hashes));
