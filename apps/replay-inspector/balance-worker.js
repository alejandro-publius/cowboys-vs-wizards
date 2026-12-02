import * as original from "billy-baseline-bot";
import * as proposed from "billy-candidate-bot";
import {measurePairedCohort} from "../../packages/frontier-kit/index.js";
import {play} from "../../src/review/billy-bot-duel.js";
import {playPokerDuel, SEATS} from "../../experiments/boot-hill-poker/engine.js";
import {DEALS, readSeed} from "./balance-range.js";

const games = {
  showdown: {
    playBaseline: (seed, first) => play(original, seed, first),
    playCandidate: (seed, first) => play(proposed, seed, first),
  },
  poker: {
    playBaseline: (seed, first) => playPokerDuel(seed, first, {cowboy: "pat", wizard: "standard"}),
    playCandidate: (seed, first) => playPokerDuel(seed, first, "standard"),
  },
};

function compareDeals({game, seed}) {
  if (!Object.hasOwn(games, game)) throw new Error("Choose Showdown or Boot Hill Poker.");
  const rows = [];
  const result = measurePairedCohort({
    firstSeed: readSeed(seed, DEALS), deals: DEALS, sides: SEATS, ...games[game],
    onPair: row => rows.push(row),
  });
  return {...result, rows};
}

function recordDuel({seed, first}) {
  const deal = readSeed(seed);
  if (!SEATS.includes(first)) throw new Error("Choose a Cowboy or Wizard opening seat.");
  function actions(engine) {
    const moves = [];
    play(engine, deal, first, (_before, _applied, action) => moves.push(action));
    return moves;
  }
  return {baseline: actions(original), candidate: actions(proposed)};
}

self.onmessage = ({data}) => {
  try {
    const result = data.type === "replay" ? recordDuel(data) : compareDeals(data);
    self.postMessage({result});
  } catch (error) {
    self.postMessage({error: error.message});
  }
};
