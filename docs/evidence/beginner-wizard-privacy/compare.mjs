import assert from "node:assert/strict";
import {applyAction, createShowdown, legalActions, playTurn} from "../../../src/game/showdown/rules.js";
import {duelFor} from "../../../src/game/showdown/progress.js";
import {trailSave} from "../../../src/match/showdown-outrider.js";
import {bootHill} from "../../../src/match/showdown-session.js";

// The first legal attacker is the policy used by the opening Trail acceptance test.
function play(seed, duel, options) {
  let state = createShowdown(seed, duel.options);
  while (!state.result) {
    if (state.active === "wizard") {
      state = playTurn(state, duel.level, undefined, options ?? duel.botOptions).state;
      continue;
    }
    const legal = legalActions(state);
    const action = legal.find(move => move.type === "attack")
      ?? legal.find(move => move.type !== "cover" && move.type !== "end")
      ?? legal.find(move => move.type === "end");
    state = applyAction(state, action).state;
  }
  return [state.result.winner, state.turn];
}

const policies = [
  ["November snapshot", {seatPrivate: false}],
  ["November seat-view experiment", {seatPrivate: true}],
  ["Current default", undefined],
];
for (const [name, options] of policies) {
  const starts = [0, 60].map(seed => play(seed, bootHill(), options));
  const wins = (duel, from, count) => {
    let total = 0;
    for (let seed = from; seed < from + count; seed++) {
      if (play(seed, duel, options)[0] === "cowboy") total++;
    }
    return total;
  };
  const gate = wins(bootHill(), 0, 40);
  if (name === "Current default") assert.ok(gate >= 36);
  const trail = [0, 1, 2].map(count => {
    const duel = duelFor(trailSave(count), "trail");
    return [duel.name, wins(duel, 845100, 400)];
  });
  console.log(JSON.stringify({name, bootHillWinsOutOf40: gate, practice0and60: starts, freshWinsOutOf400: trail}));
}
