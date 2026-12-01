// Release review for Showdown attack animation cues. Pure data: no renderer, no browser, no bots.
//
// It replays a few bounded engine fixtures (the same ones the attack gallery shows, from
// src/ui/showdown-3d/attack-preview.js), turns them into display beats with the shipped
// presentationBeats() from src/ui/showdown-3d/event-positions.js, and checks each combat cue
// against an expectation built only from the engine's own events and view snapshots:
//   - the source card of each cue (attacker, trap or countering defender),
//   - attack versus counter: a counter cue appears exactly when the engine reports hitBack,
//     and never after cover or a cancelled attack,
//   - the orbs on the attacker, the defender and both Bases before and at each cue's contact.
// Any missing, extra, reordered or unmeasurable cue fails. Negative controls tamper with the
// beats in data and must be caught, or the script fails.
//
// Usage: node scripts/check-showdown-attack-cues.mjs [--json]
import { applyAction, createShowdown, legalActions, opponent } from "../src/game/showdown/rules.js";
import { viewFor } from "../src/game/showdown/contract.js";
import { presentEvent } from "../src/game/showdown/presenter.js";
import { attackExample } from "../src/ui/showdown-3d/attack-preview.js";
import { presentationBeats } from "../src/ui/showdown-3d/event-positions.js";

const SIDES = ["cowboy", "wizard"];

// Built the same way as attack-preview.js examples (seed 7, opening troops, turn 5), with the
// defender taking cover through a legal action before the attack.
function coverExample() {
  const state = createShowdown(7, { first: "wizard", opening: {
    wizard: [{ type: "wizard-skeleton" }],
    cowboy: [{ type: "cowboy-sheriff" }],
  } });
  state.turn = 5;
  const step = (s, action) => {
    if (!legalActions(s).some((a) => JSON.stringify(a) === JSON.stringify(action))) throw new Error(`illegal fixture action ${JSON.stringify(action)}`);
    return applyAction(s, action);
  };
  const covered = step(step(state, { type: "cover", slot: 0 }).state, { type: "end" }).state;
  const hit = step(covered, { type: "attack", slot: 0, target: 0 });
  const before = viewFor(covered, "cowboy"), end = viewFor(hit.state, "cowboy");
  return { before, end, trace: [{ before, after: end, events: hit.events }],
    summary: hit.events.map((e) => presentEvent(e)).join(" ") };
}

const FIXTURES = [
  { name: "sheriff-attack-counter", build: () => attackExample("cowboy-sheriff", "attack") },
  { name: "skeleton-attack", build: () => attackExample("wizard-skeleton", "attack") },
  { name: "mounted-billy-ride", build: () => attackExample("cowboy-mounted-billy", "ride") },
  { name: "sheriff-into-cover", build: coverExample },
  { name: "hex-cancel", build: () => attackExample("wizard-hex", "cancel") },
];

const findTroop = (snapshot, cardId) => {
  for (const side of SIDES) {
    const troop = snapshot?.sides?.[side]?.board?.find((t) => t?.cardId === cardId);
    if (troop) return troop;
  }
  return null;
};
// Orbs on a card in a snapshot. A defeated, removed troop reads as 0.
const orbsOf = (snapshot, cardId) => findTroop(snapshot, cardId)?.health ?? 0;

// What the engine says each combat cue must show, in order.
function expectedCues(step) {
  const { before, events } = step;
  const orbs = new Map();
  for (const side of SIDES) for (const t of before.sides[side].board) if (t) orbs.set(t.cardId, t.health);
  const bases = Object.fromEntries(SIDES.map((s) => [s, before.sides[s].base]));
  const cues = [];
  const push = (role, source, tracked, apply) => {
    const pre = snapshotOf(tracked);
    apply();
    cues.push({ role, source, pre, hit: snapshotOf(tracked) });
  };
  const snapshotOf = (tracked) => ({
    troops: Object.fromEntries(tracked.map((id) => [id, orbs.get(id) ?? 0])),
    bases: { ...bases },
  });
  for (const e of events) {
    if (e.type === "trap") {
      push("trap", e.cardId, [e.target], () => orbs.set(e.target, e.left));
    } else if (e.type === "attack") {
      const other = opponent(e.side);
      const tracked = e.target === "base" ? [e.cardId] : [e.cardId, e.target];
      push("attack", e.cardId, tracked, () => {
        if (e.target === "base") bases[other] = Math.max(0, bases[other] - e.baseDamage);
        else orbs.set(e.target, e.targetLeft);
      });
      if (e.hitBack > 0 && !e.covered && e.target !== "base") {
        push("counter", e.target, tracked, () => orbs.set(e.cardId, e.attackerLeft));
      }
      if (e.baseDamage && e.target !== "base") {
        push("overflow", e.cardId, tracked, () => { bases[other] = Math.max(0, bases[other] - e.baseDamage); });
      }
    } else if (e.type === "laststand") {
      push("laststand", e.cardId, [e.cardId, e.target], () => orbs.set(e.target, e.left));
    }
  }
  return cues;
}

const roleOf = (beat) => beat.counter ? "counter"
  : beat.kind === "overflow" ? "overflow"
  : beat.type === "trap" ? "trap"
  : beat.type === "attack" ? "attack"
  : beat.type === "laststand" ? "laststand"
  : null;

// What the presenter's beats actually show at each combat cue.
function actualCues(beats, expected) {
  const ids = new Set(expected.flatMap((c) => Object.keys(c.hit.troops)));
  return beats.flatMap((beat, index) => {
    const role = roleOf(beat);
    if (!role) return [];
    const source = beat.cardId ?? beat.fromTroop?.cardId ?? null;
    const read = (snap) => ({
      troops: Object.fromEntries([...ids].map((id) => [id, orbsOf(snap, id)])),
      bases: Object.fromEntries(SIDES.map((s) => [s, snap?.sides?.[s]?.base])),
    });
    return [{ index, role, kind: beat.kind, source, contactMs: beat.contact,
      durationMs: beat.duration, pre: read(beat.pre), hit: read(beat.hit) }];
  });
}

// Compare cue lists one to one. Returns a list of findings; empty means pass.
export function reviewCues(step, beats) {
  const findings = [];
  const expected = expectedCues(step);
  const actual = actualCues(beats, expected);
  if (!expected.length && !step.events.length) findings.push("no engine events: fixture is unmeasurable");
  const n = Math.max(expected.length, actual.length);
  for (let i = 0; i < n; i++) {
    const want = expected[i], got = actual[i];
    if (!want) { findings.push(`cue ${i}: unexpected ${got.role} cue from ${got.source} (beat ${got.index}, kind ${got.kind})`); continue; }
    if (!got) { findings.push(`cue ${i}: missing ${want.role} cue from ${want.source}`); continue; }
    if (want.role !== got.role) findings.push(`cue ${i}: expected ${want.role}, presenter shows ${got.role} (beat ${got.index})`);
    if (want.source !== got.source) findings.push(`cue ${i}: ${want.role} source expected ${want.source}, presenter shows ${got.source}`);
    if (!Number.isFinite(got.contactMs) || !Number.isFinite(got.durationMs) || got.contactMs <= 0 || got.contactMs > got.durationMs)
      findings.push(`cue ${i}: contact ${got.contactMs} ms outside duration ${got.durationMs} ms`);
    for (const phase of ["pre", "hit"]) {
      for (const [id, orbs] of Object.entries(want[phase].troops)) {
        if (got[phase].troops[id] !== orbs) findings.push(`cue ${i} ${want.role} ${phase}: ${id} expected ${orbs} orbs, presenter shows ${got[phase].troops[id]}`);
      }
      for (const side of SIDES) {
        if (got[phase].bases[side] !== want[phase].bases[side]) findings.push(`cue ${i} ${want.role} ${phase}: ${side} Base expected ${want[phase].bases[side]}, presenter shows ${got[phase].bases[side]}`);
      }
    }
  }
  // The final combat cue must agree with the engine's own after-view.
  const last = expected.at(-1);
  if (last) {
    for (const [id, orbs] of Object.entries(last.hit.troops)) {
      if (orbsOf(step.after, id) !== orbs) findings.push(`end: ${id} engine after-view has ${orbsOf(step.after, id)} orbs, expectation ${orbs}`);
    }
    for (const side of SIDES) if (step.after.sides[side].base !== last.hit.bases[side]) findings.push(`end: ${side} Base engine ${step.after.sides[side].base}, expectation ${last.hit.bases[side]}`);
  }
  return { expected, actual, findings };
}

function reviewExample(example) {
  if (!example?.trace?.length) return { findings: ["fixture produced no trace"], steps: [] };
  const steps = example.trace.map((step) => ({ step, ...reviewCues(step, presentationBeats([step])) }));
  return { findings: steps.flatMap((s) => s.findings), steps };
}

// Negative controls: tamper with presenter output in data. Each must be caught.
const CONTROLS = [
  { name: "counter-cue-after-cover", fixture: "sheriff-into-cover", tamper: (beats) => {
    const i = beats.findIndex((b) => b.type === "attack");
    const atk = beats[i];
    const counter = { ...structuredClone(atk), type: undefined, counter: true, cardId: atk.target, from: atk.targets[0], targets: [atk.from] };
    beats.splice(i + 1, 0, counter);
  } },
  { name: "counter-orbs-at-attack-cue", fixture: "sheriff-attack-counter", tamper: (beats) => {
    const atk = beats.find((b) => b.type === "attack");
    const counter = beats.find((b) => b.counter);
    const attacker = findTroop(atk.hit, atk.cardId);
    attacker.health = findTroop(counter.hit, atk.cardId).health;
  } },
  { name: "attack-cue-after-hex-cancel", fixture: "hex-cancel", tamper: (beats) => {
    const trap = beats.find((b) => b.type === "trap");
    beats.splice(beats.indexOf(trap) + 1, 0, { ...structuredClone(trap), kind: "gun", type: "attack", cardId: trap.target, target: "base" });
  } },
  { name: "wrong-source-card", fixture: "skeleton-attack", tamper: (beats) => {
    const atk = beats.find((b) => b.type === "attack");
    atk.cardId = atk.target;
  } },
];

function run() {
  const examples = Object.fromEntries(FIXTURES.map(({ name, build }) => [name, build()]));
  const positives = FIXTURES.map(({ name }) => {
    const { findings, steps } = reviewExample(examples[name]);
    return { name, pass: findings.length === 0, findings,
      cues: steps.flatMap((s) => s.actual.map(({ role, kind, source, contactMs, pre, hit }) => ({ role, kind, source, contactMs, pre, hit }))),
      summary: examples[name]?.summary };
  });
  const negatives = CONTROLS.map(({ name, fixture, tamper }) => {
    const step = examples[fixture].trace[0];
    const beats = presentationBeats([step]);
    tamper(beats);
    const { findings } = reviewCues(step, beats);
    return { name, fixture, caught: findings.length > 0, findings };
  });
  const flags = [
    ...positives.filter((p) => !p.pass).map((p) => `positive fixture failed: ${p.name}`),
    ...negatives.filter((n) => !n.caught).map((n) => `negative control not caught: ${n.name}`),
  ];
  // Fixture coverage itself must hold: at least one counter and one no-counter attack.
  const roles = positives.flatMap((p) => p.cues.map((c) => c.role));
  if (!roles.includes("counter")) flags.push("coverage: no fixture shows a counter cue");
  if (!positives.find((p) => p.name === "sheriff-into-cover")?.cues.some((c) => c.role === "attack")) flags.push("coverage: cover fixture has no attack cue");
  return { pass: flags.length === 0, positives, negatives, flags };
}

let report;
try {
  report = run();
} catch (error) {
  report = { pass: false, positives: [], negatives: [], flags: [`error: ${error.stack ?? error}`] };
}
if (process.argv.includes("--json")) console.log(JSON.stringify(report, null, 2));
else {
  for (const p of report.positives) {
    console.log(`${p.pass ? "PASS" : "FAIL"} ${p.name}: ${p.cues.map((c) => `${c.role}(${c.source})@${c.contactMs}ms`).join(" -> ") || "no combat cues"}`);
    for (const f of p.findings) console.log(`  ${f}`);
  }
  for (const n of report.negatives) console.log(`${n.caught ? "CAUGHT" : "MISSED"} control ${n.name}: ${n.findings[0] ?? "no finding"}`);
  for (const f of report.flags) console.log(`FLAG ${f}`);
  console.log(report.pass ? "attack cues: pass" : "attack cues: FAIL");
}
process.exitCode = report.pass ? 0 : 1;
