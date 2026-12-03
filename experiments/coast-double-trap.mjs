// Keep the Coast's Foghorn and find out whether adding Bear Trap in Lasso's slot changes its matchups.
import assert from "node:assert/strict";
import {ARC_PLANS, createArcDuel} from "../src/match/showdown-arc-cardplay.js";
import {chooseArcMove} from "../src/game/showdown/arc-cardplay-policy.js";
import {applyAction, attackOf, attackOutcome, createShowdown, legalActions, viewFor} from "../src/game/showdown/rules.js";

const firstSeed = 947200, deals = 256;
const regions = [{name: "Stock", id: null}, ...ARC_PLANS];
function play(state) {
  while (!state.result) {
    const move = chooseArcMove(viewFor(state, state.active), legalActions(state), attackOf, attackOutcome);
    state = applyAction(state, move).state;
  }
  return state.result.winner === "cowboy";
}
for (const wizard of regions) {
  const results = {original: 0, doubleTrap: 0, gained: 0, lost: 0};
  const byOpener = {cowboy: [0, 0], wizard: [0, 0]};
  for (let seed = firstSeed; seed < firstSeed + deals; seed++) {
    for (const first of ["cowboy", "wizard"]) {
      const coast = createArcDuel("veiled-coast", seed, {first});
      const opposingDuel = wizard.id ? createArcDuel(wizard.id, seed, {first}) : createShowdown(seed, {first, evenFight: true});
      coast.sides.wizard = opposingDuel.sides.wizard;
      const alternate = structuredClone(coast);
      const {hand, deck} = alternate.sides.cowboy;
      const cards = [...hand, ...deck];
      assert.ok(cards.includes("cowboy-foghorn-1") && !cards.includes("cowboy-bear-trap-1"));
      assert.equal(cards.filter(card => card === "cowboy-lasso-1").length, 1);
      const zone = hand.includes("cowboy-lasso-1") ? hand : deck;
      zone[zone.indexOf("cowboy-lasso-1")] = "cowboy-bear-trap-1";
      const before = play(coast), after = play(alternate);
      results.original += Number(before);
      results.doubleTrap += Number(after);
      results.gained += Number(!before && after);
      results.lost += Number(before && !after);
      byOpener[first][0] += Number(before);
      byOpener[first][1] += Number(after);
    }
  }
  console.log(JSON.stringify({wizard: wizard.name, firstSeed, deals, gamesPerDeck: deals * 2, ...results, byOpener}));
}
