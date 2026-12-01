// Lantern Race: a miniature two-sided rules demo for the Frontier kit's paired balance gate.
// It is not a game route and shares no rules with Showdown or Boot Hill Poker.
// Pure: no DOM, filesystem, network or clock. The only randomness is the kit's seeded generator.
//
// Two lamplighters, "sun" and "moon", take turns lighting lanterns on a shared street.
// The first to light GOAL lanterns wins. If neither has after TURN_LIMIT turns, the game is a draw.
// On each turn the active lamplighter draws one die (1-6):
//   1    the wind blows, nothing is lit
//   2-5  light 1 lantern
//   6    light 2 lanterns
// Faction powers:
//   sun  "Kindle":  when sun is behind at the start of its turn, a 1 lights 1 lantern instead of nothing.
//   moon "Eclipse": when moon draws a 6 while sun has at least GOAL - 3 lanterns lit, moon lights its 2 lanterns
//                   and also snuffs 1 of sun's.
//                   (Variants below decide whether moon has Eclipse at all.)
//
// Variants are explicit data so a baseline and a candidate are two values of the same rules:
//   eclipse    moon has the Eclipse power
//   rushFirst  the opener's first die counts as a 6 (a deliberately seat-biased control)
import {mulberry32} from "../../seeded-rng.js";

export const SIDES = Object.freeze(["sun", "moon"]);
export const GOAL = 8;
export const TURN_LIMIT = 40;

export const VARIANTS = Object.freeze({
  // Biased baseline: Sun keeps Kindle, Moon has no power, so Sun is favored.
  "biased": Object.freeze({eclipse: false, rushFirst: false}),
  // Deliberate fix: give Moon its Eclipse power.
  "eclipse": Object.freeze({eclipse: true, rushFirst: false}),
  // Same fix plus a first-turn rush for the opener. Factions stay close, the opening seat gains.
  "eclipse-rush": Object.freeze({eclipse: true, rushFirst: true}),
});

export function variant(name) {
  if (!Object.hasOwn(VARIANTS, name)) throw new Error(`unknown variant ${JSON.stringify(name)}; use ${Object.keys(VARIANTS).join(", ")}`);
  return VARIANTS[name];
}

// Plays one complete game and returns the outcome shape the kit expects: {winner, endTurn}.
// The die stream depends only on the seed, so a baseline and a candidate on the same seed and opener
// see identical draws and differ only where their rules differ.
export function playLanternRace(seed, first, rules) {
  if (!SIDES.includes(first)) throw new Error(`first must be "sun" or "moon", got ${JSON.stringify(first)}`);
  const next = mulberry32(seed);
  const lit = {sun: 0, moon: 0};
  let active = first;
  for (let turn = 1; turn <= TURN_LIMIT; turn++) {
    const other = active === "sun" ? "moon" : "sun";
    let die = 1 + Math.floor(next() * 6);
    if (rules.rushFirst && turn === 1) die = 6;
    if (die === 6) {
      lit[active] += 2;
      if (active === "moon" && rules.eclipse && lit.sun >= GOAL - 3) lit.sun -= 1;
    } else if (die >= 2 || (active === "sun" && lit.sun < lit.moon)) {
      lit[active] += 1;
    }
    if (lit[active] >= GOAL) return {winner: active, endTurn: turn};
    active = other;
  }
  return {winner: "draw", endTurn: TURN_LIMIT};
}
