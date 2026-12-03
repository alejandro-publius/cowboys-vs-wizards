import {createHash} from "node:crypto";
import {readFileSync, statSync} from "node:fs";
import {resolve} from "node:path";

// Optional field-mix input for `frontier-balance --review study.json` (EV-5, tasks step 5).
// The study names a version 1 evidence file with `expansionEvidence`. This slice reads only its
// `fieldMixes`. Win rates always come from the held-out cohorts the gate already validated.
// The file supplies only the weights, never a win rate.

const VERSION = 1;
const SUM_TOLERANCE = 1e-9;
const OTHER_ARRAYS = ["decisions", "forks", "threats", "observations"];
const WIN_RATE_KEY = /win|rate|prob|p0|p1/iu;
const UNITS = {
  "observed-encounters": "Observed encounters",
  "scheduled-pairings": "Scheduled pairings",
};

const fail = message => { throw new Error(`expansionEvidence: ${message}`); };
const isObject = value => value && typeof value === "object" && !Array.isArray(value);

function exactKeys(object, allowed, where) {
  for (const key of Object.keys(object)) {
    if (allowed.includes(key)) continue;
    if (WIN_RATE_KEY.test(key)) fail(`${where}.${key}: win rates are not accepted here. They come from the validated held-out matchups`);
    fail(`${where}.${key} is not a recognized field`);
  }
}

function readEvidence(file) {
  let bytes, value;
  try {
    if (!statSync(file).isFile()) throw new Error("expected a regular JSON file");
    bytes = readFileSync(file);
    value = JSON.parse(new TextDecoder("utf-8", {fatal: true}).decode(bytes));
  } catch (error) {
    fail(`${file}: ${error.message}`);
  }
  if (!isObject(value)) fail("the file must contain a JSON object");
  return {value, sha256: createHash("sha256").update(bytes).digest("hex")};
}

function parseMix(raw, index, label) {
  const where = `fieldMixes[${index}]`;
  if (!isObject(raw)) fail(`${where} must be an object`);
  const id = label(raw.id, `${where}.id`);
  if (!["original", "new"].includes(raw.role)) fail(`${where}.role must be "original" or "new"`);
  if (!["observed", "scenario"].includes(raw.kind)) fail(`${where}.kind must be "observed" or "scenario"`);
  const observed = raw.kind === "observed";
  exactKeys(raw, ["id", "role", "kind", "cells", ...(observed ? ["unit", "population", "window", "source"] : ["name"])], where);
  const mix = {id, role: raw.role, observed};
  if (observed) {
    if (!Object.hasOwn(UNITS, raw.unit)) {
      const hint = raw.unit === "registrations" ? ". Registrations describe deck adoption, not opponent-and-map encounters" : "";
      fail(`${where}.unit must be one of ${Object.keys(UNITS).join(", ")}${hint}`);
    }
    mix.unit = raw.unit;
    for (const key of ["population", "window", "source"]) mix[key] = label(raw[key], `${where}.${key}`);
  } else {
    mix.name = label(raw.name, `${where}.name`);
  }
  if (!Array.isArray(raw.cells) || !raw.cells.length) fail(`${where}.cells must list every opponent-and-battlefield cell`);
  const seen = new Set();
  mix.cells = raw.cells.map((cell, i) => {
    const at = `${where}.cells[${i}]`;
    if (!isObject(cell)) fail(`${at} must be an object`);
    exactKeys(cell, ["opponent", "map", observed ? "count" : "weight"], at);
    const opponent = label(cell.opponent, `${at}.opponent`), map = label(cell.map, `${at}.map`);
    const key = JSON.stringify([opponent, map]);
    if (seen.has(key)) fail(`${at}: duplicate cell ${opponent} · ${map} in ${id}`);
    seen.add(key);
    if (observed) {
      if (!Number.isSafeInteger(cell.count) || cell.count < 0) fail(`${at}.count must be a nonnegative whole number`);
      return {opponent, map, key, count: cell.count};
    }
    if (typeof cell.weight !== "number" || !Number.isFinite(cell.weight) || cell.weight < 0 || cell.weight > 1) {
      fail(`${at}.weight must be a number from 0 to 1`);
    }
    return {opponent, map, key, weight: cell.weight};
  });
  if (observed) {
    mix.total = mix.cells.reduce((sum, cell) => sum + cell.count, 0);
    if (!Number.isSafeInteger(mix.total) || mix.total <= 0) fail(`${id}: observed counts need a positive, safe total`);
    for (const cell of mix.cells) cell.weight = cell.count / mix.total;
  } else {
    const sum = mix.cells.reduce((total, cell) => total + cell.weight, 0);
    if (Math.abs(sum - 1) > SUM_TOLERANCE) fail(`${id}: scenario weights must sum to 1, got ${sum}`);
  }
  return mix;
}

function parseEvidence(study, folder, label, sides) {
  if (typeof study.expansionEvidence !== "string" || !study.expansionEvidence.trim()) {
    fail("the study field must be a path relative to the study file");
  }
  const revision = label(study.studyRevision, "studyRevision (required with expansionEvidence)");
  const {value, sha256} = readEvidence(resolve(folder, study.expansionEvidence));
  if (value.version !== VERSION) fail(`unsupported version ${JSON.stringify(value.version)}; this reader accepts version ${VERSION}`);
  for (const name of OTHER_ARRAYS) {
    if (Object.hasOwn(value, name)) fail(`${name} is not supported by this reader. Only fieldMixes is read, so remove it or leave it for a later release`);
  }
  exactKeys(value, ["version", "studyRevision", "focal", "fieldMixes"], "file");
  const supplied = label(value.studyRevision, "file.studyRevision");
  if (supplied !== revision) fail(`studyRevision ${supplied} does not match the study's ${revision}`);
  if (value.fieldMixes === undefined || (Array.isArray(value.fieldMixes) && !value.fieldMixes.length)) {
    return {sha256, revision, mixes: []};
  }
  if (!Array.isArray(value.fieldMixes)) fail("fieldMixes must be an array");
  if (!isObject(value.focal)) fail("focal {deck, side} is required with fieldMixes");
  exactKeys(value.focal, ["deck", "side"], "focal");
  const deck = label(value.focal.deck, "focal.deck");
  if (!sides.includes(value.focal.side)) fail(`focal.side must be one of ${sides.join(", ")}`);
  const mixes = value.fieldMixes.map((raw, i) => parseMix(raw, i, label));
  const ids = new Set(), roles = new Set();
  for (const mix of mixes) {
    if (ids.has(mix.id)) fail(`duplicate mix id ${mix.id}`);
    if (roles.has(mix.role)) fail(`more than one "${mix.role}" mix`);
    ids.add(mix.id);
    roles.add(mix.role);
  }
  if (mixes.length === 2) {
    // A cell left out of one mix would silently become weight 0. Require it to be written.
    const [a, b] = mixes.map(mix => new Set(mix.cells.map(cell => cell.key)));
    for (const [from, other, name] of [[a, b, mixes[1].id], [b, a, mixes[0].id]]) {
      for (const key of from) if (!other.has(key)) fail(`cell ${JSON.parse(key).join(" · ")} is missing from ${name}. List it with weight 0 if it has none`);
    }
  }
  return {sha256, revision, focal: {deck, side: value.focal.side}, mixes};
}

const pct = value => `${value.toFixed(2)}%`;
function pp(value) {
  const text = value.toFixed(2);
  if (/^-?0\.00$/u.test(text)) return "0.00 pp";
  return `${value > 0 ? "+" : ""}${text} pp`;
}
const weightText = (mix, cell) => mix.observed
  ? `${cell.count}/${mix.total} (${pct(100 * cell.weight)})`
  : pct(100 * cell.weight);

function describeMix(mix) {
  if (mix.observed) {
    return `${UNITS[mix.unit]} from ${mix.source}. Population: ${mix.population}. Window: ${mix.window}. ${mix.total} in total.`;
  }
  return `**Hypothetical scenario** "${mix.name}". These weights are assumed, not observed.`;
}

// The held-out win rate of the focal deck in one cell, or the reason it is unmeasured.
function measure(cell, focal, groups, sides) {
  const at = sides.indexOf(focal.side);
  const found = {side: null, other: null};
  for (const group of groups) {
    const [decks, map] = JSON.parse(group.key);
    if (map !== cell.map) continue;
    if (decks[at] === focal.deck && decks[1 - at] === cell.opponent) found.side = group;
    else if (decks[1 - at] === focal.deck && decks[at] === cell.opponent) found.other = group;
  }
  if (!found.side) {
    const hint = found.other ? ` ${focal.deck} was recorded only as ${sides[1 - at]}, so it was not combined` : "";
    return {reason: `no measured held-out matchup of ${focal.deck} as ${focal.side} against ${cell.opponent} on ${cell.map}.${hint}`};
  }
  const {gamesPerArm: games, baseline, candidate} = found.side.report.cohorts.holdout;
  return {games, before: baseline.wins[focal.side], after: candidate.wins[focal.side],
    draws: [baseline.draws, candidate.draws], p0: baseline.wins[focal.side] / games, p1: candidate.wins[focal.side] / games};
}

// Sums weight × term over cells with a nonzero coefficient. A needed cell without a
// measurement withholds the estimate and names the cell.
function estimate(cells, coefficient, term) {
  let sum = 0;
  const missing = [];
  for (const cell of cells) {
    const w = coefficient(cell);
    if (w === 0) continue;
    if (!cell.measure.games) missing.push(cell);
    else sum += w * term(cell.measure);
  }
  return missing.length ? {missing} : {value: sum};
}

const unmeasured = (what, missing) =>
  `Unmeasured: ${missing.map(cell => `${cell.opponent} · ${cell.map}, ${cell.measure.reason}`).join(" ")} (needed for ${what}.)`;

export function fieldMixReview(study, folder, groups, sides, label) {
  if (study.expansionEvidence === undefined) return null;
  // Name this input in every label error, as for the other errors from this file.
  const named = (value, field) => {
    try { return label(value, field); } catch (error) { return fail(error.message); }
  };
  const evidence = parseEvidence(study, folder, named, sides);
  const receipt = `Expansion evidence SHA-256: ${evidence.sha256} (study revision ${evidence.revision}, version ${VERSION})`;
  const lines = ["", "## Field mix and card effect", ""];
  if (!evidence.mixes.length) {
    lines.push("**Field mix:** Unmeasured. No field mix was supplied, so no opponent-and-battlefield estimate was made. The individual matchups above are unaffected.");
    return {lines, receipt};
  }
  const {focal} = evidence;
  const [original, changed] = ["original", "new"].map(role => evidence.mixes.find(mix => mix.role === role));
  const order = (original ?? changed).cells;
  const cells = order.map(({opponent, map, key}) => {
    const pick = mix => mix?.cells.find(cell => cell.key === key);
    return {opponent, map, key, w0: pick(original), w1: pick(changed),
      measure: measure({opponent, map}, focal, groups, sides)};
  });
  lines.push(`Focal deck: **${focal.deck}** playing ${focal.side}. A win is a game the focal side won. Draws count as zero and are shown separately. Win rates come from the validated held-out matchups. Opening seats are averaged equally, because each deal is played with both openers.`, "");
  if (original) lines.push(`**Original mix** (${original.id}): ${describeMix(original)}`, "");
  if (changed) lines.push(`**New mix** (${changed.id}): ${describeMix(changed)}`, "");
  lines.push("| Opponent · battlefield | Held-out wins before | Held-out wins after | Draws before / after | Win rate before → after | Change | Original weight | New weight |",
    "| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |");
  for (const cell of cells) {
    const m = cell.measure;
    const rates = m.games
      ? [`${m.before}/${m.games}`, `${m.after}/${m.games}`, `${m.draws[0]} / ${m.draws[1]}`,
        `${pct(100 * m.p0)} → ${pct(100 * m.p1)}`, pp(100 * (m.p1 - m.p0))]
      : Array(5).fill("Unmeasured");
    lines.push(`| ${cell.opponent} · ${cell.map} | ${rates.join(" | ")} | ${original ? weightText(original, cell.w0) : "Not supplied"} | ${changed ? weightText(changed, cell.w1) : "Not supplied"} |`);
  }
  lines.push("");
  const rows = [];
  const weight0 = cell => cell.w0?.weight ?? 0, weight1 = cell => cell.w1?.weight ?? 0;
  const add = (title, formula, result, format) =>
    rows.push(`| ${title} | ${result.value === undefined ? result.text : format(result.value)} | ${formula} |`);
  const need = (value, what, missingMix) => {
    if (missingMix) return {text: `Unmeasured: no ${missingMix} mix was supplied (needed for ${what}.)`};
    return value.missing ? {text: unmeasured(what, value.missing)} : value;
  };
  const card = original
    ? need(estimate(cells, weight0, m => m.p1 - m.p0), "the card effect")
    : need(null, "the card effect", "original");
  add("Card effect at the original mix", "Σ original weight × (after − before)", card.value === undefined ? card : {value: 100 * card.value}, pp);
  const shift = original && changed
    ? need(estimate(cells, c => weight1(c) - weight0(c), m => m.p1), "the mix effect")
    : need(null, "the mix effect", original ? "new" : "original");
  add("Effect of the new mix alone", "Σ (new weight − original weight) × win rate after", shift.value === undefined ? shift : {value: 100 * shift.value}, pp);
  if (original && changed) {
    const before = estimate(cells, weight0, m => m.p0);
    const after = estimate(cells, weight1, m => m.p1);
    const text = before.missing || after.missing
      ? unmeasured("the before-to-after change", [...new Set([...(before.missing ?? []), ...(after.missing ?? [])])])
      : `${pct(100 * before.value)} → ${pct(100 * after.value)} (${pp(100 * (after.value - before.value))})`;
    rows.push(`| Expected win rate, original mix before → new mix after | ${text} | Σ original weight × win rate before → Σ new weight × win rate after. Equals the two effects above added together |`);
  } else if (original) {
    const before = estimate(cells, weight0, m => m.p0), after = estimate(cells, weight0, m => m.p1);
    const text = before.missing || after.missing
      ? unmeasured("the expected win rate", before.missing ?? after.missing)
      : `${pct(100 * before.value)} → ${pct(100 * after.value)}`;
    rows.push(`| Expected win rate at the original mix | ${text} | Σ original weight × win rate |`);
  }
  lines.push("| Estimate | Value | Calculation |", "| --- | --- | --- |", ...rows);
  if (!changed) lines.push("", "Only the original mix was supplied, so the effect of a changed mix is unmeasured.");
  return {lines, receipt};
}
