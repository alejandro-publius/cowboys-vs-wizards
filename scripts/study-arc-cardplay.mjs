// Matched, shuffled deals with the same public-information policy on stock and arc decks.
// Usage: node scripts/study-arc-cardplay.mjs [first seed] [deal count]
import {ARC_PLANS, createArcDuel} from "../src/match/showdown-arc-cardplay.js";
import {chooseArcMove} from "../src/game/showdown/arc-cardplay-policy.js";
import {applyAction, attackOf, attackOutcome, createShowdown, legalActions, viewFor} from "../src/game/showdown/rules.js";

const from = Number(process.argv[2] ?? 700000), count = Number(process.argv[3] ?? 400);
if (!Number.isSafeInteger(from) || from < 0 || !Number.isSafeInteger(count) || count < 1 || from+count>2**32) throw new Error("Invalid seed range");
for (const arc of [null,...ARC_PLANS]) {
  const wins = {cowboy:0,wizard:0,draw:0}, turns = [];
  let decisions = 0, gamesWithChoice = 0;
  for (let seed = from; seed < from+count; seed++) for (const first of ["cowboy","wizard"]) {
    let state = arc ? createArcDuel(arc.id,seed,{first}) : createShowdown(seed,{evenFight:true,first});
    let madeChoice = false;
    while (!state.result) {
      const actions=legalActions(state);
      const action=chooseArcMove(viewFor(state,state.active),actions,attackOf,attackOutcome);
      if (actions.length>1 && (action.type==="choose" || action.type==="trade")) {
        decisions++; madeChoice=true;
      }
      state=applyAction(state,action).state;
    }
    wins[state.result.winner ?? "draw"]++;
    turns.push(state.turn);
    if (madeChoice) gamesWithChoice++;
  }
  turns.sort((a,b)=>a-b);
  const mid=turns.length/2;
  console.log(JSON.stringify({arc:arc?.name ?? "Stock Even Fight",from,deals:count,games:turns.length,wins,
    medianTurns:(turns[mid-1]+turns[mid])/2,decisions,gamesWithChoice}));
}
