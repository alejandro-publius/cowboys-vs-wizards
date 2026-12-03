import assert from "node:assert/strict";
import {fileURLToPath} from "node:url";
import {arcDecks, arcs, boardPreviewCards} from "../../../src/match/showdown-arc-preview.js";
import {PLAYTEST_TYPES} from "../../../src/game/showdown/cards.js";
import {EVEN_FIGHT_DECKS} from "../../../src/game/showdown/rules.js";
import {loadEngine, playDeals} from "../../../scripts/balance-evidence.mjs";
import {measure} from "../../../scripts/check-showdown-arc.mjs";
import {loadBalanceContract} from "../../../scripts/showdown-balance-contract.mjs";

// Fresh training deals. The two previously reported release cohorts use other seeds.
const from = 731491, deals = 400;
const engine = await loadEngine(fileURLToPath(new URL("../../../", import.meta.url)));
const contract = loadBalanceContract();
const cards = boardPreviewCards(arcs.find(arc => arc.id === "frostcrown-divide"));
const switchman = cards.find(card => card.id === "cowboy-switchman");
const stats = PLAYTEST_TYPES[switchman.id];
assert.equal(stats.health, 2);

function play(cards) {
  const decks = arcDecks(cards, EVEN_FIGHT_DECKS, PLAYTEST_TYPES);
  return playDeals({...engine, TYPES: PLAYTEST_TYPES, DECKS: decks,
    createShowdown: (seed, options) => engine.createShowdown(seed, {...options, decks, evenFight: true})}, from, deals);
}

const stock = play([]);
function compare(label, cards, run) {
  const result = measure(stock, run, {from, deals, cards, contract});
  return {label, cowboyWins: result.candidate.results.cowboy, wizardWins: result.candidate.results.wizard,
    draws: result.candidate.results.draw, firstPlayerWins: result.candidate.seats.first,
    swingByOpeningFactionPp: result.seatSwingPp, firstChangedDeal: result.witness,
    factionAndSeatChecks: result.requirements.map(({id, pass}) => ({id, pass}))};
}

const rows = [compare("Stock", [], stock), compare("Two-orb Switchman only", [switchman], play([switchman])),
  compare("Original full arc", cards, play(cards))];
try {
  stats.health = 1;
  rows.push(compare("One-orb Switchman only", [switchman], play([switchman])),
    compare("Full arc with one-orb Switchman", cards, play(cards)));
} finally {
  stats.health = 2;
}
console.log(JSON.stringify({from, to: from + deals - 1, gamesPerArm: deals * 2, rows}, null, 2));
