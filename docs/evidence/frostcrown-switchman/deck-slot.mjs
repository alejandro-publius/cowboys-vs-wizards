// Reproduce the deck-slot alternatives in an isolated process. The playable draft keeps its original values.
import assert from "node:assert/strict";
import {fileURLToPath} from "node:url";
import {arcDecks, arcs, boardPreviewCards} from "../../../src/match/showdown-arc-preview.js";
import {PLAYTEST_TYPES} from "../../../src/game/showdown/cards.js";
import {EVEN_FIGHT_DECKS} from "../../../src/game/showdown/rules.js";
import {loadEngine, playDeals} from "../../../scripts/balance-evidence.mjs";
import {measure} from "../../../scripts/check-showdown-arc.mjs";
import {loadBalanceContract} from "../../../scripts/showdown-balance-contract.mjs";

const confirmation = process.argv[2] === "--confirm";
if (process.argv.length > (confirmation ? 3 : 2)) throw new Error("Usage: node deck-slot.mjs [--confirm]");
const from = confirmation ? 921800 : 831250;
const deals = confirmation ? 400 : 200;
const contract = loadBalanceContract();
const engine = await loadEngine(fileURLToPath(new URL("../../../", import.meta.url)));
const cards = boardPreviewCards(arcs.find(arc => arc.id === "frostcrown-divide"));
const riderSlot = cards.map(card => card.id === "cowboy-switchman" ? {...card, replaces: "cowboy-outrider"} : card);

function play(cards) {
  const decks = arcDecks(cards, EVEN_FIGHT_DECKS, PLAYTEST_TYPES);
  return playDeals({...engine, TYPES: PLAYTEST_TYPES, DECKS: decks,
    createShowdown: (seed, options) => engine.createShowdown(seed, {...options, decks, evenFight: true})}, from, deals);
}
const stock = play([]);
function report(label, list) {
  const result = measure(stock, list.length ? play(list) : stock, {from, deals, cards: list, contract});
  console.log(JSON.stringify({label, from, deals, cowboyWins: result.candidate.results.cowboy,
    totalGames: deals * 2, firstPlayerWins: result.candidate.seats.first,
    swingByOpeningFactionPp: result.seatSwingPp, gamesPlayedByCard: Object.fromEntries(result.exposure.map(card => [card.id, card.played.games])),
    verdicts: result.requirements.map(({id, pass}) => ({id, pass}))}));
}
const inRiderSlot = riderSlot.filter(card => card.id === "cowboy-switchman");
const conductor = riderSlot.filter(card => card.id === "wizard-whiteout-conductor");
const plate = riderSlot.filter(card => card.id === "cowboy-boiler-plate");
const switchmanStats = PLAYTEST_TYPES["cowboy-switchman"];
const conductorStats = PLAYTEST_TYPES["wizard-whiteout-conductor"];
assert.equal(switchmanStats.health, 2);
assert.equal(conductorStats.health, 3);
report("Stock", []);
try {
  if (!confirmation) {
    report("Original full arc", cards);
    report("Switchman in the Outrider slot", inRiderSlot);
    report("Full arc, Switchman in the Outrider slot", riderSlot);
  }
  switchmanStats.health = 1;
  if (!confirmation) report("Full arc, one-orb Switchman in the original slot", cards);
  report("One-orb Switchman in the Outrider slot", inRiderSlot);
  if (!confirmation) report("Full arc, one-orb Switchman in the Outrider slot", riderSlot);

  // Conductor replaces a four-orb Wizard. Keep its attack and summon cost, and restore that fourth orb.
  conductorStats.health = 4;
  report("Four-orb Conductor alone", conductor);
  report("Boiler Plate alone", plate);
  report("Full arc, one-orb Switchman in the Outrider slot and four-orb Conductor", riderSlot);
} finally {
  switchmanStats.health = 2;
  conductorStats.health = 3;
}
