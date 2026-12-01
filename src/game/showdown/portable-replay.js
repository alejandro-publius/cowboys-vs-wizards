import {EVENTS} from "./contract.js";
import {canonicalReplayJson, isReplaySeat, ReplayInputError, validatePair} from "./replay-schema.js";
export {canonicalReplayJson, resolveReplayEngines, ReplayInputError} from "./replay-schema.js";

function publicEvents(events, contract) {
  return events.map(event => {
    if (!Object.hasOwn(contract, event.type)) throw new Error("Replay engine emitted an event outside its public contract");
    const {fields, hidden = []} = contract[event.type];
    const visible = {type: event.type};
    for (const field of fields) {
      if (hidden.includes(field) || !Object.hasOwn(event, field)) continue;
      const value = event[field];
      if (value !== null && !["string", "boolean", "number"].includes(typeof value)) {
        throw new Error("Replay engine emitted a non-scalar public event field");
      }
      visible[field] = value;
    }
    return visible;
  });
}

function resultOf(view) {
  return view.result ? {winner: view.result.winner, reason: view.result.reason, endTurn: view.turn} : null;
}

function start(replay, engine, seat, side) {
  if (!engine || ["createShowdown", "legalActions", "applyAction", "viewFor"].some(name => typeof engine[name] !== "function")) {
    throw new Error("Missing Showdown engine contract at " + side);
  }
  if (engine.ruleset !== undefined && canonicalReplayJson(engine.ruleset) !== canonicalReplayJson(replay.ruleset)) {
    throw new ReplayInputError("Engine ruleset mismatch at " + side);
  }
  const state = engine.createShowdown(replay.setup.seed, replay.setup.options);
  const initialView = engine.viewFor(state, seat);
  return {state, engine, seat, actions: replay.actions, trace: {initialView, steps: [], result: resultOf(initialView)}};
}

function advance(run, index) {
  const {engine, actions, trace, state} = run;
  if (index >= actions.length || trace.illegalAction) return null;
  const key = canonicalReplayJson(actions[index]);
  // Historical applyAction compares property insertion order. Submit the engine's own
  // legal object after matching all keys/values in the supplied JSON, including tribute order.
  const action = engine.legalActions(state).find(legal => canonicalReplayJson(legal) === key);
  if (!action) {
    trace.illegalAction = {index, turn: state.turn};
    return {illegal: true};
  }
  const applied = engine.applyAction(state, action);
  const view = engine.viewFor(applied.state, run.seat);
  trace.steps.push({turn: state.turn, actionType: action.type, events: publicEvents(applied.events, engine.EVENTS ?? EVENTS), view});
  trace.result = resultOf(view);
  run.state = applied.state;
  return {key, events: applied.events};
}

function stepDifference(baseline, candidate, left, right) {
  if (left?.illegal || right?.illegal) return "illegal-action";
  if (!left || !right) return "length";
  if (left.key !== right.key) return "action";
  if (canonicalReplayJson(left.events) !== canonicalReplayJson(right.events)) return "events";
  if (canonicalReplayJson(baseline.state) !== canonicalReplayJson(candidate.state)) return "state";
  return null;
}

function explainDifference(pair, baseline, candidate, divergence) {
  if (divergence?.kind === "action") {
    return {text: "The recordings chose different legal actions. The cause of that choice is unknown."};
  }
  if (divergence?.kind !== "events") return;
  const left = baseline.steps[divergence.index].events;
  const right = candidate.steps[divergence.index].events;
  const at = left.findIndex((event, i) => canonicalReplayJson(event) !== canonicalReplayJson(right[i]));
  const a = left[at], b = right[at];
  if (a?.type !== "attack" || b?.type !== "attack" || a.cardId !== b.cardId || a.target !== b.target ||
      !/^cowboy-billy-\d+$/.test(a.cardId) || !/^wizard-bone-wall-\d+$/.test(a.target) || a.targetLeft === b.targetLeft) return;
  const source = "https://github.com/alejandro-publius/cowboys-vs-wizards/blob/" + pair.baseline.ruleset.commit;
  return {
    text: `Billy's attack left Bone Wall with ${a.targetLeft} orbs in the baseline and ${b.targetLeft} in the candidate.`,
    sources: [
      {label: "Attack rules", url: source + "/prototypes/showdown/RULEBOOK.md#5-attacking"},
      {label: "Billy card source", url: source + "/.kiro/specs/duel-card-pipeline/cards/cowboy-billy.json"},
    ],
  };
}

// Synchronous, seat-scoped playback. A divergence at -1 is in the deal before any action.
// Keep replaying each valid suffix after the first difference so both actual endings survive.
export function compareReplayPair(pair, engines, {seat = "cowboy"} = {}) {
  if (!isReplaySeat(seat)) throw new ReplayInputError("Expected cowboy or wizard for seat");
  validatePair(pair);
  const baseline = start(pair.baseline, engines.baseline, seat, "baseline");
  const candidate = start(pair.candidate, engines.candidate, seat, "candidate");
  let firstDivergence = canonicalReplayJson(baseline.state) === canonicalReplayJson(candidate.state)
    ? null : {index: -1, kind: "initial-state"};
  const length = Math.max(baseline.actions.length, candidate.actions.length);
  for (let index = 0; index < length; index++) {
    const left = advance(baseline, index);
    const right = advance(candidate, index);
    if (!left && !right) break;
    if (!firstDivergence) {
      const kind = stepDifference(baseline, candidate, left, right);
      if (kind) firstDivergence = {index, kind};
    }
  }
  const comparison = {baseline: baseline.trace, candidate: candidate.trace, firstDivergence};
  const explanation = explainDifference(pair, baseline.trace, candidate.trace, firstDivergence);
  if (explanation) comparison.explanation = explanation;
  return comparison;
}
