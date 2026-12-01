// Showdown player-report regression check (dec2-sprint-closeout task 7: turn usable player
// reports into regressions; DSC-1, DSC-5). A case pins the rules revision, a canonical seeded
// practice deal and the reporter's public move choices, then states the public outcome and the
// log cue the player saw. The script replays the case twice through the shipped session
// (src/match/showdown-session.js, the same closure the screen uses), resolves each move against
// that turn's legal actions, and compares only public information: viewFor() with both hands,
// both trap lists and both decks reduced to counts, and presentEvent() log lines.
//
//   node scripts/check-showdown-regression-case.mjs --case path/to/case.json
//   node scripts/check-showdown-regression-case.mjs --demo        built-in positive + mismatched control
//   node scripts/check-showdown-regression-case.mjs --revision    print the current rules revision
//
// Exit 0: the case reproduces. 1: it replays but the expectation does not match (a live
// regression, or a wrong report). 2: the case is rejected (wrong revision, bad scenario, illegal
// or ambiguous move, unknown expectation field, or a replay that is not deterministic).
// Input is data only: nothing in a case is executed, fetched or passed to a shell.
import {createHash} from "node:crypto";
import {readFileSync, statSync} from "node:fs";
import {dirname, resolve} from "node:path";
import {fileURLToPath} from "node:url";
import {isDeepStrictEqual, parseArgs} from "node:util";

import {cardOf} from "../src/game/showdown/cards.js";
import {presentEvent} from "../src/game/showdown/presenter.js";
import {PRACTICE_SEEDS, practiceDuel} from "../src/match/showdown-practice.js";
import {createShowdownSession} from "../src/match/showdown-session.js";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SCHEMA = "showdown-regression-case/1";
const ENTRY_MODULES = ["src/match/showdown-practice.js", "src/match/showdown-session.js",
  "src/game/showdown/contract.js", "src/game/showdown/presenter.js"];
const MAX_CASE_BYTES = 64 * 1024;
const MAX_MOVES = 200;
const SEAT = "cowboy"; // Practice deals are played from the Cowboy seat (showdown-practice.js).

class Rejected extends Error {}
const reject = (message) => { throw new Rejected(message); };

// The rules revision: sha256 over every source file the replay loads, found by following the
// relative static imports from the entry modules. Any change to rules, cards, decks, the
// practice duel, the session or the log wording changes it, so a case cannot silently drift.
export function rulesRevision() {
  const seen = new Set();
  const visit = (rel) => {
    if (seen.has(rel)) return;
    seen.add(rel);
    const text = readFileSync(resolve(ROOT, rel), "utf8");
    for (const [, spec] of text.matchAll(/^\s*(?:import|export)\s[^;]*?from\s+"(\.{1,2}\/[^"]+)"/gm)) {
      visit(resolve(ROOT, dirname(rel), spec).slice(ROOT.length + 1));
    }
  };
  ENTRY_MODULES.forEach(visit);
  const hash = createHash("sha256");
  for (const rel of [...seen].sort()) hash.update(`${rel}\0`).update(readFileSync(resolve(ROOT, rel))).update("\0");
  return {revision: hash.digest("hex").slice(0, 16), files: [...seen].sort()};
}

const name = (cardId) => cardOf(cardId)?.name ?? cardId;
const isSlot = (n) => Number.isInteger(n) && n >= 0 && n <= 2;

// A public move: {type, card?, slot?, target?, tributes?}. `card` is a card name, which the
// player sees on their own hand; copy numbers never appear in a case. It must match exactly one
// legal action, or the case is rejected.
const MOVE_KEYS = {summon: ["card", "tributes"], spell: ["card", "target"], gear: ["card", "slot"], location: ["card"],
  set: ["card"], cover: ["slot"], attack: ["slot", "target"], end: []};
function resolveMove(move, legal, index) {
  const where = `move ${index}`;
  if (!move || typeof move !== "object" || Array.isArray(move)) reject(`${where}: not an object`);
  if (!Object.hasOwn(MOVE_KEYS, move.type)) reject(`${where}: unknown type ${JSON.stringify(move.type)}`);
  for (const key of Object.keys(move)) if (key !== "type" && !MOVE_KEYS[move.type].includes(key)) reject(`${where}: field ${key} is not allowed for ${move.type}`);
  if ("card" in move && typeof move.card !== "string") reject(`${where}: card must be a card name`);
  if ("slot" in move && !isSlot(move.slot)) reject(`${where}: slot must be 0, 1 or 2`);
  if ("target" in move && !(isSlot(move.target) || (move.type === "attack" && move.target === "base"))) reject(`${where}: bad target`);
  if ("tributes" in move && !(Array.isArray(move.tributes) && move.tributes.every(isSlot))) reject(`${where}: tributes must be slots`);
  const matches = legal.filter((action) => action.type === move.type
    && (!MOVE_KEYS[move.type].includes("card") || name(action.cardId) === move.card)
    && (!("slot" in move) || action.slot === move.slot)
    && (!("target" in move) || action.target === move.target)
    && (move.type !== "summon" || JSON.stringify([...action.tributes].sort()) === JSON.stringify([...(move.tributes ?? [])].sort())));
  if (matches.length !== 1) reject(`${where} ${JSON.stringify(move)}: ${matches.length ? "ambiguous" : "not legal"} (${legal.length} legal actions now; cards in hand are not listed)`);
  return matches[0];
}
const publicAction = (action) => {
  const out = {type: action.type};
  if (action.cardId) out.card = name(action.cardId);
  for (const key of ["slot", "target", "tributes"]) if (key in action) out[key] = action[key];
  return out;
};

// The public table: hands, traps and decks as counts only, card copies as names.
function publicTable(view) {
  const side = (s) => ({base: s.base, handCount: s.handCount, deckCount: s.deckCount, trapCount: s.trapCount,
    board: s.board.map((t) => (t ? {card: name(t.cardId), health: t.health, cover: t.cover} : null)),
    discard: s.discard.map(name)});
  return {turn: view.turn, active: view.active, result: view.result, location: view.location ? {card: name(view.location.cardId), side: view.location.side} : null,
    sides: {cowboy: side(view.sides.cowboy), wizard: side(view.sides.wizard)}};
}

function validateCase(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) reject("case must be a JSON object");
  const allowed = ["schema", "title", "requirement", "revision", "scenario", "moves", "expect"];
  for (const key of Object.keys(data)) if (!allowed.includes(key)) reject(`unknown case field ${key}`);
  if (data.schema !== SCHEMA) reject(`schema must be ${SCHEMA}`);
  if (typeof data.revision !== "string") reject("revision is required");
  const {revision} = rulesRevision();
  if (data.revision !== revision) reject(`wrong revision: case pins ${data.revision}, this checkout is ${revision}`);
  const sc = data.scenario;
  if (!sc || sc.kind !== "practice" || Object.keys(sc).some((k) => !["kind", "seed"].includes(k))) reject("scenario must be {kind: \"practice\", seed}");
  if (!PRACTICE_SEEDS.includes(sc.seed)) reject(`scenario.seed must be a shipped practice seed: ${PRACTICE_SEEDS.join(", ")}`);
  if (!Array.isArray(data.moves) || data.moves.length > MAX_MOVES) reject(`moves must be a list of at most ${MAX_MOVES}`);
  const ex = data.expect;
  const expectKeys = ["turn", "active", "result", "bases", "boards", "cue"];
  if (!ex || typeof ex !== "object" || Array.isArray(ex) || !Object.keys(ex).length) reject("expect must state at least one public outcome");
  for (const key of Object.keys(ex)) if (!expectKeys.includes(key)) reject(`expect.${key} is not a public, checkable field (${expectKeys.join(", ")})`);
  if ("cue" in ex && (typeof ex.cue !== "string" || !ex.cue.trim())) reject("expect.cue must be one log line");
  for (const field of ["bases", "boards"]) {
    if (!(field in ex)) continue;
    const expected = ex[field];
    if (!expected || typeof expected !== "object" || Array.isArray(expected) || !Object.keys(expected).length
      || Object.keys(expected).some((side) => side !== "cowboy" && side !== "wizard")) {
      reject(`expect.${field} must name at least one side, cowboy or wizard`);
    }
  }
}

// One replay from a fresh deal. Returns the public transcript only.
function replay(data) {
  const practice = practiceDuel(data.scenario.seed);
  const session = createShowdownSession({seed: practice.seed, duel: practice.duel, seat: SEAT});
  const lines = (events) => events.map((event) => presentEvent(event));
  const steps = [{move: "deal", log: lines(session.opening)}];
  data.moves.forEach((move, i) => {
    if (session.view().result) reject(`move ${i}: the duel is already over`);
    const action = resolveMove(move, session.legal(), i);
    steps.push({move: publicAction(action), log: lines(session.act(action))});
  });
  // publicTable reads only counts from the seat view, so the seat's own hand never leaves either.
  return {steps, table: publicTable(session.view())};
}

function compare(expect, run) {
  const {table, steps} = run;
  const actual = {turn: table.turn, active: table.active, result: table.result,
    bases: {cowboy: table.sides.cowboy.base, wizard: table.sides.wizard.base},
    boards: {cowboy: table.sides.cowboy.board.map((t) => t && t.card), wizard: table.sides.wizard.board.map((t) => t && t.card)},
    cue: steps.at(-1).log};
  const mismatches = [];
  for (const [key, want] of Object.entries(expect)) {
    if (key === "cue") { if (!actual.cue.includes(want)) mismatches.push({field: "cue", expected: want, actual: actual.cue}); continue; }
    const got = key === "bases" || key === "boards" ? Object.fromEntries(Object.keys(want ?? {}).map((s) => [s, actual[key][s]])) : actual[key];
    if (!isDeepStrictEqual(got, want)) mismatches.push({field: key, expected: want, actual: got});
  }
  return mismatches;
}

export function checkCase(data) {
  try {
    validateCase(data);
    const first = replay(data);
    const second = replay(data);
    if (JSON.stringify(first) !== JSON.stringify(second)) reject("irreproducible: two replays of the same case differ");
    const mismatches = compare(data.expect, first);
    return {status: mismatches.length ? "mismatch" : "reproduced", exit: mismatches.length ? 1 : 0,
      title: data.title ?? null, requirement: data.requirement ?? null, revision: data.revision, scenario: data.scenario,
      moves: first.steps.length - 1, mismatches, lastLog: first.steps.at(-1).log, table: first.table};
  } catch (error) {
    if (!(error instanceof Rejected)) throw error;
    return {status: "rejected", exit: 2, reason: error.message};
  }
}

// Built-in public example from shipped practice deal 0: the Cowboys open with a Sheriff, pass,
// and on their next turn the Sheriff attacks the Wizards' only troop. `expect` was read from
// this replay at the revision it pins; the control changes one public number on purpose.
export function demoCase(revision = DEMO_REVISION) {
  return {schema: SCHEMA, title: "Practice deal 0: first Sheriff attack", requirement: "DSC-5", revision,
    scenario: {kind: "practice", seed: 0},
    moves: [{type: "summon", card: "Sheriff", tributes: []}, {type: "end"}, DEMO.attack],
    expect: DEMO.expect};
}
const DEMO_REVISION = "c777dffd787de5a3";
const DEMO = {attack: {type: "attack", slot: 0, target: 0}, expect: {
  turn: 3, active: "cowboy", result: null, bases: {cowboy: 5, wizard: 3},
  boards: {cowboy: ["Sheriff", null, null], wizard: ["Skeleton", null, null]},
  cue: "The Cowboys' Sheriff attacked Skeleton and left it on 2, and it hit back for 1."}};

function main() {
  const {values} = parseArgs({options: {case: {type: "string"}, demo: {type: "boolean"}, revision: {type: "boolean"}}});
  if (values.revision) { console.log(JSON.stringify(rulesRevision(), null, 1)); return 0; }
  if (values.case !== undefined) {
    let data;
    try {
      if (statSync(values.case).size > MAX_CASE_BYTES) throw new Error(`larger than ${MAX_CASE_BYTES} bytes`);
      data = JSON.parse(readFileSync(values.case, "utf8"));
    } catch (error) {
      console.log(JSON.stringify({status: "rejected", exit: 2, reason: `cannot read case: ${error.message}`}));
      return 2;
    }
    const outcome = checkCase(data);
    console.log(JSON.stringify(outcome, null, 1));
    return outcome.exit;
  }
  if (values.demo) {
    // The demo pins the revision its expectation was read at; after a rules change it is rejected, not re-derived.
    const revision = DEMO_REVISION;
    const positive = checkCase(demoCase(revision));
    const wrongCase = demoCase(revision);
    wrongCase.expect = {...wrongCase.expect, bases: {wizard: wrongCase.expect.bases.wizard - 1}};
    const control = checkCase(wrongCase);
    const staleCase = {...demoCase(revision), revision: "0000000000000000"};
    const stale = checkCase(staleCase);
    const illegalCase = {...demoCase(revision), moves: [{type: "attack", slot: 0, target: "base"}]};
    const illegal = checkCase(illegalCase);
    const current = rulesRevision().revision;
    const ok = current === DEMO_REVISION && positive.exit === 0 && control.exit === 1 && stale.exit === 2 && illegal.exit === 2;
    console.log(JSON.stringify({ok, revision, current, positive, mismatchedControl: control, wrongRevision: stale, illegalMove: illegal}, null, 1));
    return ok ? 0 : 1;
  }
  console.error("usage: --case <file.json> | --demo | --revision (see the header of this script)");
  return 2;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = main();
