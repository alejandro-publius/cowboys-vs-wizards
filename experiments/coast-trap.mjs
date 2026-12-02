// Codex CLI, PR 288 at d016834. Run: node experiments/coast-trap.mjs
// Does protecting troops with Bear Trap recover wins that Coast loses with Foghorn?
import assert from "node:assert/strict";
import {chooseArcMove} from "../src/game/showdown/arc-cardplay-policy.js";
import {cardOf} from "../src/game/showdown/cards.js";
import {applyAction, attackOf, attackOutcome, createShowdown, legalActions, opponent, viewFor} from "../src/game/showdown/rules.js";
import {createArcDuel} from "../src/match/showdown-arc-cardplay.js";

const FOGHORN = "cowboy-foghorn-1", BEAR_TRAP = "cowboy-bear-trap-1";
const seats = ["cowboy", "wizard"];

function play(state) {
  let contact = null;
  while (!state.result) {
    const view = viewFor(state, state.active);
    const own = view.sides[view.active], rival = view.sides[opponent(view.active)];
    assert.ok(!("seed" in view || "deck" in own || "deck" in rival || "hand" in rival || "traps" in rival));
    const legal = legalActions(state);
    const action = chooseArcMove(view, legal, attackOf, attackOutcome);
    assert.ok(legal.includes(action));
    const step = applyAction(state, action);
    if (!contact && view.active === "wizard" && rival.trapCount && action.type === "attack") {
      const attacker = own.board[action.slot];
      const target = action.target === "base" ? "base" : rival.board[action.target].cardId;
      const hit = step.events.find(event => event.type === "attack");
      contact = {
        position: {turn: view.turn, attacker: attacker.cardId, health: attacker.health, target},
        stopped: step.events.some(event => event.type === "trap" && event.stopped),
        targetLeft: hit?.targetLeft ?? null, baseDamage: hit?.baseDamage ?? 0,
      };
    }
    state = step.state;
  }
  return {winner: state.result.winner, turns: state.turn, contact};
}

function playPair(seed, first) {
  const coast = createArcDuel("veiled-coast", seed, {first});
  coast.sides.wizard = createShowdown(seed, {first, evenFight: true}).sides.wizard;
  const alternate = structuredClone(coast);
  // Replace the single physical card in its dealt slot, preserving both hands and draw orders otherwise.
  const {hand, deck} = alternate.sides.cowboy;
  assert.deepEqual([...hand, ...deck].filter(id => cardOf(id).kind === "trap"), [FOGHORN]);
  const zone = hand.includes(FOGHORN) ? hand : deck;
  zone[zone.indexOf(FOGHORN)] = BEAR_TRAP;

  const foghorn = play(coast), bearTrap = play(alternate);
  assert.deepEqual(foghorn.contact?.position, bearTrap.contact?.position);
  if (!foghorn.contact) assert.deepEqual(foghorn, bearTrap);
  const target = foghorn.contact?.position.target;
  const firstTarget = target === undefined ? "none" : target === "base" ? "base" : "troop";
  const swing = Number(bearTrap.winner === "cowboy") - Number(foghorn.winner === "cowboy");
  return {seed, first, foghorn, bearTrap, swing, firstTarget};
}

function median(values) {
  values.sort((a, b) => a - b);
  return (values[Math.floor((values.length - 1) / 2)] + values[Math.floor(values.length / 2)]) / 2;
}

function outcomes(rows) {
  return {
    pairs: rows.length,
    foghornWins: rows.filter(row => row.foghorn.winner === "cowboy").length,
    bearTrapWins: rows.filter(row => row.bearTrap.winner === "cowboy").length,
    gained: rows.filter(row => row.swing === 1).length, lost: rows.filter(row => row.swing === -1).length,
  };
}

// Both ranges, the slot swap and the first-contact comparison are fixed before either run.
for (const [split, start, count] of [["training", 58_721_000, 128], ["heldout", 91_407_000, 512]]) {
  const pairs = [], seedEffects = [];
  for (let seed = start; seed < start + count; seed++) {
    const both = seats.map(first => playPair(seed, first));
    pairs.push(...both);
    seedEffects.push((both[0].swing + both[1].swing) / 2);
  }
  const effect = seedEffects.reduce((sum, n) => sum + n, 0) / count;
  // Approximate 95% interval for the paired win-rate difference, with both seats clustered by seed.
  const se = Math.sqrt(seedEffects.reduce((sum, n) => sum + (n - effect) ** 2, 0) / (count * (count - 1)));
  const example = split === "training" && pairs.find(row => row.firstTarget === "troop" && row.bearTrap.contact.stopped && row.swing === 1);
  console.log(JSON.stringify({
    split, firstSeed: start, lastSeed: start + count - 1, seeds: count, duels: 2 * pairs.length,
    ...outcomes(pairs),
    deltaPoints: 100 * effect, approximate95Points: [100 * (effect - 1.96 * se), 100 * (effect + 1.96 * se)],
    draws: {foghorn: pairs.filter(row => row.foghorn.winner === null).length, bearTrap: pairs.filter(row => row.bearTrap.winner === null).length},
    medianTurns: {foghorn: median(pairs.map(row => row.foghorn.turns)), bearTrap: median(pairs.map(row => row.bearTrap.turns))},
    byOpener: Object.fromEntries(seats.map(first => [first, outcomes(pairs.filter(row => row.first === first))])),
    firstWizardAttackWhileTrapArmed: Object.fromEntries(["troop", "base", "none"].map(target => {
      const rows = pairs.filter(row => row.firstTarget === target);
      return [target, {...outcomes(rows), foghornStops: rows.filter(row => row.foghorn.contact?.stopped).length,
        bearTrapStops: rows.filter(row => row.bearTrap.contact?.stopped).length}];
    })),
    ...(example && {firstTrainingTroopStopThatGainedAWin: example}),
  }));
}
