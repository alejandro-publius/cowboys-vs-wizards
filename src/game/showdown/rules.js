// Showdown rules: a prototype fight where the player chooses every attack.
// Pure: no DOM. Cards, keywords and decks are in cards.js. The full text is RULEBOOK.md.
//
// A turn: draw one card, then play up to one troop, one other card (a spell, a piece of gear
// or a location) and one trap, then act once with each troop (attack or take cover), then end
// the turn. Once a troop acts, no more cards are played that turn, so a troop cannot attack
// and then be tributed for a second attacker.
// An attack: your troop deals its attack to an enemy troop you choose. Damage beyond the
// target's last orb hits its owner's Base. A target that survives hits back.
// A troop in cover keeps that damage off its Base, but it does not hit back.
// A troop may strike a Base directly only when that side has no troops.
// A free troop cannot attack on the turn it arrives. A troop paid for with a tribute can.
// A trap waits face down and springs on the next enemy attack, one trap per attack.
// Drawing from an empty deck costs your Base one orb instead. A seventh card is discarded.
import {mulberry32} from "../frontier-kit/seeded-rng.js";

import {DECKS, effectFor, cardOf, deckIds, has, tributes, typeOf} from "./cards.js";
import {equippedAttacksFor, CHARGED_ATTACKS, chargeLeft} from "./attack-moves.js";

import {chooseArcMove} from "./arc-cardplay-policy.js";
import {arcChoices, beginArcChoice, beforeArcDraw, canBottle, coveredInArc, makeTrade, resolveArcChoice,
  scorch, tickScorch, tradeActions} from "./arc-cardplay-rules.js";

export const BOARD_SIZE = 3;
export const OPENING_HAND = 4;
export const HAND_CAP = 6;
export const TRAP_SLOTS = 2;
// Whoever goes second starts with this many extra cards, to offset the first move.
export const SECOND_PLAYER_CARDS = 1;
// Fixed decks for the optional Even Fight rules. The only exchange is one Wizard Skeleton for an Imp.
export const EVEN_FIGHT_DECKS = Object.freeze({
  cowboy: DECKS.cowboy,
  wizard: Object.freeze({...DECKS.wizard, "wizard-skeleton": 3, "wizard-imp": 2}),
});
// Only a guard against an endless game: an empty deck already ends games.
export const TURN_CAP = 80;

export const opponent = (side) => (side === "cowboy" ? "wizard" : "cowboy");

// mulberry32: the same seed always gives the same deal.
export function random(seed) {
  return mulberry32(seed >>> 0);
}

// ready: whether it may attack on the turn it arrives. Only a troop paid for with a tribute, or one with Quickdraw, may.
const arrive = (cardId, turn, {health = cardOf(cardId).health, paid = false} = {}) =>
  ({cardId, health, attacked: false, stunned: false, cover: false, gear: [], arrived: turn, ready: paid || has(cardId, "quickdraw")});

// baseOrbs is one number for both sides or {cowboy, wizard}; decks is {cowboy, wizard} card counts (cards.js DECKS by default).
// opening is {cowboy, wizard} lists of {type, health} troops already on the board, for a bounty's boss.
// arrivals is {cowboy, wizard} lists of {type, turn, health}: a boss that lands by itself at the start of its side's turn `turn`, or the first turn after with a free slot.
export function createShowdown(seed, {
  baseOrbs, first, secondPlayerCards = SECOND_PLAYER_CARDS, decks = {}, opening = {}, arrivals = {}, evenFight = false,
  attackCharges = false, attackLoadouts = {},
} = {}) {
  const next = random(seed);
  const sides = {};
  for (const side of ["cowboy", "wizard"]) {
    const deck = deckIds(side, decks[side] ?? (evenFight ? EVEN_FIGHT_DECKS[side] : undefined));
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(next() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    const base = baseOrbs?.[side] ?? baseOrbs ?? 5;
    const board = Array(BOARD_SIZE).fill(null);
    // A troop that opens on the board has been there since before turn 1, so it does not rest.
    (opening[side] ?? []).forEach(({type, health}, slot) => { board[slot] = arrive(`${type}-0`, 0, {health}); });
    sides[side] = {base, baseMax: base, hand: [], deck, board, traps: [], discard: []};
  }
  const starter = next() < .5 ? "cowboy" : "wizard";
  first ??= starter;
  for (const side of ["cowboy", "wizard"]) {
    sides[side].hand = sides[side].deck.splice(0, OPENING_HAND + (side === first ? 0 : secondPlayerCards));
  }
  if (evenFight && baseOrbs === undefined) {
    const second = sides[opponent(first)];
    second.base = second.baseMax = 7;
  }
  const landing = ["cowboy", "wizard"].flatMap((side) => (arrivals[side] ?? []).map((arrival) => ({side, ...arrival})));
  const charges = attackCharges ? {attackCharges: true, attackLoadouts: structuredClone(attackLoadouts)} : {};
  return {seed, ...(evenFight ? {evenFight: true} : {}), ...charges, turn: 1, active: first, first, summonUsed: false, castUsed: false, setUsed: false, attacking: false, location: null, arrivals: landing, result: null, sides};
}

// A troop's attack now: its card, its gear, and the location if the location names its tag.
export function attackOf(state, troop) {
  const card = cardOf(troop.cardId);
  const gear = troop.gear.reduce((sum, id) => sum + effectFor(cardOf(id).effect).attack, 0);
  const aura = state.location && effectFor(cardOf(state.location.cardId).effect).tag === card.tag ? 1 : 0;
  return card.attack + gear + aura;
}

// Free troops rest on the turn they arrive; tribute-summoned and Quickdraw troops strike at once.
export const canAttack = (state, troop) => Boolean(troop) && state.turn > 1 && !troop.attacked && !troop.stunned
  && attackOf(state, troop) > 0
  && !(troop.arrived === state.turn && !troop.ready);

const combinations = (items, size) => size === 0 ? [[]]
  : items.flatMap((item, i) => combinations(items.slice(i + 1), size - 1).map((rest) => [item, ...rest]));

// What the troop in `slot` may attack: Guard troops first; the Base when it is undefended, or past the troops for a rider.
function targetsFor(state, slot) {
  const enemy = state.sides[opponent(state.active)];
  const troops = enemy.board.flatMap((troop, at) => (troop ? [at] : []));
  const guards = troops.filter((at) => has(enemy.board[at].cardId, "guard"));
  const open = troops.length === 0 || (guards.length === 0 && has(state.sides[state.active].board[slot].cardId, "ride"));
  return [...(guards.length ? guards : troops), ...(open ? ["base"] : [])];
}

function canUseMove(state, slot, target, move, defender) {
  if (!defender || defender.cover || (move.foe && typeOf(defender.cardId) !== move.foe)) return false;
  if (!move.finisher && !move.stampede) return true;
  const {targetLeft, baseDamage} = attackOutcome(state, slot, target, move.id);
  if (targetLeft !== 0) return false;
  if (!move.stampede) return true;
  // The combined Stampede scene covers exactly one lethal hit and Sweep across a full line.
  return !baseDamage && !defender.ward && state.sides[opponent(state.active)].board.every(Boolean)
    && state.sides[state.active].board.some(troop => troop && typeOf(troop.cardId) === "cowboy-mounted-billy");
}

// Both the spell menu and Hellfire damage use the same cover rule for this duel.
const exposedToSpell = (state, troop) => troop && !(state.evenFight && troop.cover);

// Every action the active side may take now. One entry per card type, so copies are not listed twice.
export function legalActions(state) {
  if (state.result) return [];
  if (state.arc?.choice) return arcChoices(state);
  const own = state.sides[state.active];
  const enemy = state.sides[opponent(state.active)];
  const slots = [...own.board.keys()];
  const actions = state.arc ? tradeActions(state) : [];
  const seen = new Set();
  for (const cardId of state.attacking ? [] : own.hand) {
    const card = cardOf(cardId);
    if (seen.has(card.name)) continue;
    seen.add(card.name);
    if (card.kind === "troop" && !state.summonUsed) {
      const occupied = slots.filter((slot) => own.board[slot]);
      for (const paid of combinations(occupied, tributes(cardId))) {
        if (occupied.length - paid.length < BOARD_SIZE) actions.push({type: "summon", cardId, tributes: paid});
      }
    }
    if (card.kind === "spell" && !state.castUsed) {
      if (state.arc && card.effect === "bottle") {
        if (canBottle(state)) actions.push({type: "spell", cardId});
      } else if (card.effect === "ward") {
        if (own.board.some(Boolean)) actions.push({type: "spell", cardId});
      } else if (!effectFor(card.effect).target) {
        if (enemy.board.some((troop) => exposedToSpell(state, troop))) actions.push({type: "spell", cardId});
      } else {
        enemy.board.forEach((troop, target) => {
          if (!exposedToSpell(state, troop) || has(troop.cardId, "ghostly") || (card.effect === "tie" && troop.stunned)) return;
          actions.push({type: "spell", cardId, target});
        });
      }
    }
    if (card.kind === "gear" && !state.castUsed) {
      for (const slot of slots) if (own.board[slot]) actions.push({type: "gear", cardId, slot});
    }
    // Playing the location that is already in play would do nothing.
    if (card.kind === "location" && !state.castUsed && (!state.location || cardOf(state.location.cardId).name !== card.name)) actions.push({type: "location", cardId});
    if (card.kind === "trap" && !state.setUsed && own.traps.length < TRAP_SLOTS) actions.push({type: "set", cardId});
  }
  for (const slot of slots) {
    const troop = own.board[slot];
    if (canAttack(state, troop)) {
      const moves = state.attackCharges
        ? equippedAttacksFor(troop.cardId, state.attackLoadouts).slice(1).filter(move => chargeLeft(state.turn, troop, move) === 0)
        : [];
      for (const target of targetsFor(state, slot)) {
        actions.push({type: "attack", slot, target});
        for (const move of moves) {
          if (canUseMove(state, slot, target, move, enemy.board[target])) actions.push({type: "attack", slot, target, move: move.id});
        }
      }
    }
    // Any troop that has not acted may take cover, even one that just arrived.
    if (troop && !troop.attacked && !troop.cover) actions.push({type: "cover", slot});
  }
  actions.push({type: "end"});
  return actions;
}

const sameAction = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// A defeated troop goes to its owner's graveyard, with any gear it carried.
function defeat(side, slot) {
  side.discard.push(side.board[slot].cardId, ...side.board[slot].gear);
  side.board[slot] = null;
}

function finish(next) {
  for (const side of ["cowboy", "wizard"]) {
    if (next.sides[side].base <= 0) next.result = {winner: opponent(side), reason: "base"};
  }
}

function draw(next, sideName, events, {fatigue = false} = {}) {
  const side = next.sides[sideName];
  if (!side.deck.length) {
    if (!fatigue) return;
    side.base = Math.max(0, side.base - 1);
    events.push({type: "fatigue", side: sideName});
    return;
  }
  const cardId = side.deck.shift();
  if (side.hand.length >= HAND_CAP) {
    side.discard.push(cardId);
    events.push({type: "burn", side: sideName, cardId});
  } else {
    side.hand.push(cardId);
    events.push({type: "draw", side: sideName});
  }
}

// Golden Ward: a warded troop takes 1 less from its next positive hit, before orbs and overflow.
// Every damage count, forecast or resolved, goes through here.
export const afterWard = (troop, amount) => (amount > 0 && troop.ward ? amount - 1 : amount);

// A positive hit breaks the ward it lands on (afterWard has already taken the 1 off). The event
// is logged after the hit that caused it.
function spendWard(troop, amount, side) {
  if (!(amount > 0 && troop.ward)) return [];
  delete troop.ward;
  return [{type: "wardbreak", side, cardId: troop.cardId}];
}

// One damage instance on a troop of `side`, outside an attack's own exchange. Returns its ward event, if any.
function hurt(troop, amount, side) {
  troop.health = Math.max(0, troop.health - afterWard(troop, amount));
  return spendWard(troop, amount, side);
}

// What one attack would do to the two troops and the Base, without changing anything and
// without traps, Last Stand or Sweep. The screen and the bot both use it.
export function attackOutcome(state, slot, target, move) {
  const attacker = state.sides[state.active].board[slot];
  const enemy = state.sides[opponent(state.active)];
  const attack = attackOf(state, attacker) + (CHARGED_ATTACKS[move]?.bonus ?? 0);
  // Riding past standing troops is a 1-orb strike, whatever the rider's attack.
  if (target === "base") return {baseDamage: enemy.board.some(Boolean) ? 1 : attack, targetLeft: null, attackerLeft: attacker.health};
  const defender = enemy.board[target];
  const dealt = afterWard(defender, attack);
  const targetLeft = Math.max(0, defender.health - dealt);
  // A troop in cover soaks the extra damage and does not hit back.
  const baseDamage = defender.cover ? 0 : Math.max(0, dealt - defender.health);
  const attackerLeft = targetLeft > 0 && !defender.cover ? Math.max(0, attacker.health - afterWard(attacker, attackOf(state, defender))) : attacker.health;
  return {baseDamage, targetLeft, attackerLeft};
}

function attack(next, action, events) {
  const side = next.active;
  const own = next.sides[side];
  const enemySide = opponent(side);
  const enemy = next.sides[enemySide];
  const attacker = own.board[action.slot];
  attacker.attacked = true;
  next.attacking = true;
  const move = CHARGED_ATTACKS[action.move];
  if (move) (attacker.lastChargeUse ??= {})[move.turns] = next.turn;
  const trapAt = next.arc ? enemy.traps.findIndex(id => cardOf(id).effect !== "foghorn" || action.target === "base") : (enemy.traps.length ? 0 : -1);
  if (trapAt >= 0) {
    const [trapId] = enemy.traps.splice(trapAt, 1);
    enemy.discard.push(trapId);
    const effect = cardOf(trapId).effect;
    const broke = effect === "snare" ? hurt(attacker, 2, side) : [];
    const stopped = effect === "hex" || effect === "foghorn" || attacker.health === 0;
    events.push({type: "trap", side: enemySide, cardId: trapId, target: attacker.cardId, left: attacker.health, stopped}, ...broke);
    if (attacker.health === 0) defeat(own, action.slot);
    if (stopped) return;
  }
  const outcome = attackOutcome(next, action.slot, action.target, action.move);
  events.push({type: "attack", side, cardId: attacker.cardId, target: action.target === "base" ? "base" : enemy.board[action.target].cardId,
    covered: action.target !== "base" && enemy.board[action.target].cover,
    hitBack: action.target !== "base" && outcome.targetLeft > 0 && !enemy.board[action.target].cover ? attackOf(next, enemy.board[action.target]) : 0,
    ...outcome, ...(move ? {move: move.id} : {})});
  if (action.target !== "base") {
    const defender = enemy.board[action.target];
    const hitBack = outcome.targetLeft > 0 && !defender.cover ? attackOf(next, defender) : 0;
    defender.health = outcome.targetLeft;
    attacker.health = outcome.attackerLeft;
    events.push(...spendWard(defender, attackOf(next, attacker) + (move?.bonus ?? 0), enemySide), ...spendWard(attacker, hitBack, side));
    // Last Stand: the one defeated takes an orb off the one still standing.
    for (const [fallen, standing] of [[defender, attacker], [attacker, defender]]) {
      if (fallen.health === 0 && standing.health > 0 && has(fallen.cardId, "laststand")) {
        const broke = hurt(standing, 1, standing === defender ? enemySide : side);
        events.push({type: "laststand", side: fallen === defender ? enemySide : side, cardId: fallen.cardId, target: standing.cardId, left: standing.health}, ...broke);
      }
    }
    if (defender.health === 0) defeat(enemy, action.target);
    if (has(attacker.cardId, "sweep")) {
      const swept = enemy.board.flatMap((troop, slot) => (troop && slot !== action.target ? [slot] : []));
      const broke = swept.flatMap((slot) => hurt(enemy.board[slot], 1, enemySide));
      for (const slot of swept) if (enemy.board[slot].health === 0) defeat(enemy, slot);
      if (swept.length) events.push({type: "sweep", side, cardId: attacker.cardId, count: swept.length}, ...broke);
    }
    if (attacker.health === 0) defeat(own, action.slot);
  }
  enemy.base = Math.max(0, enemy.base - outcome.baseDamage);
}

// Preview a legal target from the active player's view. A face-down trap can change whether
// the strike lands. Resolve the untrapped strike on a copy, including Last Stand and Sweep.
export function forecastAttack(view, slot, target, move) {
  const state = structuredClone(view);
  const defender = state.sides[opponent(state.active)];
  defender.traps = [];
  const events = [];
  attack(state, {slot, target, move}, events);
  return {events, defendingBoard: defender.board};
}

// Discards are oldest first. Both the summon and its public preview skip non-Undead cards.
export const newestUndeadIndex = (discard) =>
  discard.findLastIndex((id) => cardOf(id).kind === "troop" && cardOf(id).tag === "Undead");

// Applies one legal action. Returns {state, events}; throws on an illegal one.
export function applyAction(state, action) {
  if (!legalActions(state).some((legal) => sameAction(legal, action))) throw new Error(`illegal action ${JSON.stringify(action)}`);
  const next = structuredClone(state);
  const side = next.active;
  const own = next.sides[side];
  const enemySide = opponent(side);
  const enemy = next.sides[enemySide];
  const events = [];
  const fromHand = () => own.hand.splice(own.hand.indexOf(action.cardId), 1);
  if (action.type === "choose") {
    resolveArcChoice(next, action.pick, events, draw, random);
  } else if (action.type === "trade") {
    makeTrade(next, action.cardId, events, draw);
  } else if (action.type === "summon") {
    for (const slot of action.tributes) {
      events.push({type: "tribute", side, cardId: own.board[slot].cardId});
      defeat(own, slot);
    }
    fromHand();
    own.board[own.board.indexOf(null)] = arrive(action.cardId, next.turn, {paid: action.tributes.length > 0});
    next.summonUsed = true;
    events.push({type: "summon", side, cardId: action.cardId});
    if (has(action.cardId, "scout")) draw(next, side, events);
    const risen = has(action.cardId, "raise") ? newestUndeadIndex(own.discard) : -1;
    if (risen >= 0 && own.board.includes(null)) {
      const [cardId] = own.discard.splice(risen, 1);
      own.board[own.board.indexOf(null)] = arrive(cardId, next.turn, {health: 1});
      events.push({type: "raise", side, cardId});
    }
    if (next.arc) beginArcChoice(next, cardOf(action.cardId).ability);
  } else if (action.type === "spell") {
    const effect = cardOf(action.cardId).effect;
    fromHand();
    own.discard.push(action.cardId);
    next.castUsed = true;
    if (next.arc && effect === "bottle") {
      beginArcChoice(next, "bottle");
      return {state: next, events};
    }
    if (next.arc && effect === "witchfire") {
      scorch(next, enemySide, action.target, events);
      return {state: next, events};
    }
    // Golden Ward: every friendly troop on the board now gets one charge (a recast refreshes it to one).
    if (effect === "ward") {
      for (const troop of own.board.filter(Boolean)) {
        troop.ward = 1;
        events.push({type: "ward", side, cardId: action.cardId, target: troop.cardId});
      }
    }
    const hit = effect === "ward" ? [] : effect === "hellfire" ? enemy.board.flatMap((troop, slot) => (exposedToSpell(next, troop) ? [slot] : [])) : [action.target];
    for (const slot of hit) {
      const troop = enemy.board[slot];
      const broke = effect === "tie" ? [] : hurt(troop, 1, enemySide);
      if (effect === "tie") troop.stunned = true;
      events.push({type: "spell", side, cardId: action.cardId, target: troop.cardId, left: troop.health, stunned: effect === "tie"}, ...broke);
      if (troop.health === 0) defeat(enemy, slot);
    }
  } else if (action.type === "gear") {
    const troop = own.board[action.slot];
    fromHand();
    troop.gear.push(action.cardId);
    troop.health += effectFor(cardOf(action.cardId).effect).orbs;
    next.castUsed = true;
    events.push({type: "gear", side, cardId: action.cardId, target: troop.cardId});
    if (next.arc && cardOf(action.cardId).effect === "satchel") draw(next, side, events);
  } else if (action.type === "location") {
    fromHand();
    // One location for the whole table: a new one sends the old one to its owner's graveyard.
    if (next.location) next.sides[next.location.side].discard.push(next.location.cardId);
    next.location = {cardId: action.cardId, side};
    next.castUsed = true;
    events.push({type: "location", side, cardId: action.cardId});
  } else if (action.type === "set") {
    fromHand();
    own.traps.push(action.cardId);
    next.setUsed = true;
    events.push({type: "set", side});
  } else if (action.type === "cover") {
    const troop = own.board[action.slot];
    troop.cover = troop.attacked = true;
    next.attacking = true;
    events.push({type: "cover", side, cardId: troop.cardId});
    if (next.arc) coveredInArc(next, action.slot, events);
  } else if (action.type === "attack") {
    const stokes = next.arc && cardOf(own.board[action.slot].cardId).ability === "stoke";
    attack(next, action, events);
    if (stokes && action.target !== "base" && events.some(event => event.type === "attack")) {
      scorch(next, enemySide, action.target, events);
    }
    finish(next);
  } else {
    if (next.arc) tickScorch(next, events, hurt, defeat);
    for (const troop of own.board) if (troop) troop.stunned = false;
    next.active = enemySide;
    next.turn += 1;
    next.summonUsed = next.castUsed = next.setUsed = next.attacking = false;
    // The side whose turn begins stands its troops up: they may act again and leave cover.
    for (const troop of enemy.board) if (troop) troop.attacked = troop.cover = false;
    events.push({type: "turn", side: enemySide, turn: next.turn});
    // Its unused wards expire before it acts again.
    for (const troop of enemy.board) {
      if (!troop?.ward) continue;
      delete troop.ward;
      events.push({type: "wardfade", side: enemySide, cardId: troop.cardId});
    }
    // A boss due this turn lands on the first free slot. It was not paid for, so it rests like any free troop.
    for (const due of next.arrivals.filter((arrival) => arrival.side === enemySide && arrival.turn <= next.turn)) {
      if (!enemy.board.includes(null)) break;
      enemy.board[enemy.board.indexOf(null)] = arrive(`${due.type}-0`, next.turn, {health: due.health});
      next.arrivals = next.arrivals.filter((arrival) => arrival !== due);
      events.push({type: "summon", side: enemySide, cardId: `${due.type}-0`});
    }
    if (next.turn > TURN_CAP) {
      const [a, b] = [next.sides.cowboy.base, next.sides.wizard.base];
      next.result = {winner: a === b ? null : a > b ? "cowboy" : "wizard", reason: "turn-cap"};
    } else {
      if (next.arc) beforeArcDraw(next, events);
      draw(next, enemySide, events, {fatigue: true});
      finish(next);
    }
  }
  return {state: next, events};
}

// The opponent: tries every way to play out its turn and keeps the best final position.
function evaluate(state, side) {
  if (state.result) return state.result.winner === side ? 10000 : state.result.winner === null ? 0 : -10000;
  const own = state.sides[side];
  const enemy = state.sides[opponent(side)];
  const hits = (s) => s.board.map((troop) => (troop ? attackOf(state, troop) : 0));
  const strongest = {[side]: Math.max(...hits(enemy)), [opponent(side)]: Math.max(...hits(own))};
  const worth = (troop, name) => {
    // Cover is worth having when the other side's hardest hit would spill onto the Base, and a cost when it would not.
    const cover = !troop.cover ? 0 : strongest[name] > troop.health ? 1.5 : -1;
    return (2 * attackOf(state, troop) + troop.health + 2 * cardOf(troop.cardId).keys.length) * (troop.stunned ? .5 : 1) + cover;
  };
  const material = (s, name) => s.board.reduce((sum, troop) => sum + (troop ? worth(troop, name) : 0), 0);
  // An empty board is an open Base: count the hits the other side's troops would land.
  const exposed = own.board.some(Boolean) ? 0 : hits(enemy).reduce((sum, hit) => sum + hit, 0);
  const location = !state.location ? 0 : state.location.side === side ? 2 : -2;
  return 8 * (own.base - enemy.base) + material(own, side) - material(enemy, opponent(side)) - 6 * exposed + own.hand.length + 3 * own.traps.length + location;
}

// What the level-2 bot may know: the other side's traps are removed, and its own deck is put in a
// fixed order, because the order is hidden from its owner too.
function knowable(state) {
  const view = structuredClone(state);
  view.sides[opponent(state.active)].traps = [];
  view.sides[state.active].deck.sort();
  return view;
}

// A Scout drawing from a non-empty deck reveals a card the bot cannot know yet. The card is
// taken back out of the plan's view: it still counts as one more card in hand (or nothing, if
// the hand was full and it burned), but the rest of the plan cannot play it.
function hideDraw(next, side, events) {
  const drawn = events.find((event) => (event.type === "draw" || event.type === "burn") && event.side === side);
  if (!drawn) return null;
  if (drawn.type === "draw") next.sides[side].hand.pop();
  else next.sides[side].discard.pop();
  return drawn.type === "draw" ? 1 : 0;
}

// The list of actions for the active side's turn. It plans as if the other side had no traps
// set, because it cannot see them. A plan ends with {type: "end"}, or stops right after a Scout
// that draws, scored without the unseen card; playTurn plans again once the card is in hand.
export function planTurn(state) {
  if (state.arc) return state.result ? [] : [chooseArcMove(viewFor(state, state.active), legalActions(state), attackOf, attackOutcome)];
  const side = state.active;
  let best = null;
  const seen = new Set();
  (function explore(current, plan, cut, unseen) {
    const key = JSON.stringify([current.sides, current.location, current.summonUsed, current.castUsed, current.setUsed, current.attacking, unseen]);
    if (seen.has(key)) return;
    seen.add(key);
    for (const action of legalActions(current)) {
      // Cover is decided once the attacks are chosen (below): trying it at every step triples the search for the same result.
      if (action.type === "cover") continue;
      let next = current;
      let nextCut = cut;
      let nextUnseen = unseen;
      if (action.type !== "end") {
        const applied = applyAction(current, action);
        next = applied.state;
        const hidden = cut === null ? hideDraw(next, side, applied.events) : null;
        if (hidden !== null) [nextCut, nextUnseen] = [plan.length + 1, hidden];
      }
      if (action.type !== "end" && !next.result) {
        explore(next, [...plan, action], nextCut, nextUnseen);
        continue;
      }
      const steps = [...plan];
      if (action.type === "end") {
        for (const cover of legalActions(current).filter((each) => each.type === "cover")) {
          const covered = applyAction(next, cover).state;
          if (evaluate(covered, side) > evaluate(next, side)) [next, steps[steps.length]] = [covered, cover];
        }
      }
      const value = evaluate(next, side) + nextUnseen;
      const full = [...steps, action];
      if (!best || value > best.value) best = {value, plan: nextCut === null ? full : full.slice(0, nextCut)};
    }
  })(knowable(state), [], null, 0);
  return best.plan;
}

// The public table and this seat's private zones. Screens and the beginner bot use the same view.
export function viewFor(state, side) {
  const seen = (name) => {
    const {hand, deck, traps, ...open} = state.sides[name];
    return {...open, handCount: hand.length, deckCount: deck.length, trapCount: traps.length,
      ...(name === side ? {hand, traps} : {})};
  };
  const {sides, seed, ...table} = state;
  return structuredClone({...table, viewer: side, sides: {[side]: seen(side), [opponent(side)]: seen(opponent(side))}});
}

function positionHash(position) {
  let hash = 0;
  for (const char of JSON.stringify(position)) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return hash;
}

// Fixed recordings can request the original tie-break. New games choose from the acting seat's view.
function beginnerAction(state, {seatPrivate = true, openingLesson = false} = {}) {
  const moves = legalActions(state).filter(action => action.type !== "end" && action.type !== "cover");
  if (!moves.length) return {type: "end"};
  if (seatPrivate === false) {
    const sides = structuredClone(state.sides);
    sides[opponent(state.active)].traps = [];
    return moves[positionHash(sides) % moves.length];
  }
  const view = viewFor(state, state.active);
  const hash = positionHash(view);
  // The regular beginner and the original seat-view experiment use the same public tie-break.
  if (!openingLesson) return moves[hash % moves.length];

  // Boot Hill teaches attacking first. On alternating turns its Wizard attacks before playing cards.
  const attackFirst = Math.floor((view.turn - 1) / 2) % 2 === 0;
  const attacks = attackFirst ? moves.filter(action => action.type === "attack") : [];
  const choices = attacks.length ? attacks : moves;
  return choices[Math.floor(mulberry32(hash)() * choices.length)];
}

function simpleStep(state, level, botOptions) {
  if (level === 0) return beginnerAction(state, botOptions);
  const side = state.active;
  const blind = structuredClone(state);
  blind.sides[opponent(side)].traps = [];
  const moves = legalActions(blind).filter(action => action.type !== "end");
  let best = {type: "end"};
  let value = evaluate(blind, side);
  for (const action of moves) {
    const after = evaluate(applyAction(blind, action).state, side);
    if (after > value) [best, value] = [action, after];
  }
  return best;
}

// Plays the active side's whole turn with the bot. Level 2 plans the whole turn; 0, 1 and 1.5 are weaker opponents.
// A sprung trap or a Scout draw changes what level 2 knows, so the rest of its plan is made again.
// New opponents choose from the acting seat's view. Only fixed recordings pass {seatPrivate: false}.
export function playTurn(state, level = 2, onAction, botOptions) {
  if (state.result) return {state, events: []};
  const side = state.active;
  // Level 1.5 plans every other turn of its own and plays the rest as level 1.
  if (state.arc) level = 2; // Every trial uses the same public-information policy.
  if (level === 1.5) level = Math.floor(state.turn / 2) % 2 ? 1 : 2;
  const events = [];
  let plan = level === 2 ? planTurn(state) : [simpleStep(state, level, botOptions)];
  while (!state.result && state.active === side) {
    if (!plan.length) {
      if (level !== 2) break;
      plan = planTurn(state);
    }
    const applied = applyAction(state, plan.shift());
    onAction?.(state, applied);
    state = applied.state;
    events.push(...applied.events);
    if (state.result || state.active !== side) break;
    if (level !== 2) plan = [simpleStep(state, level, botOptions)];
    // A sprung trap changes the board and the bot's own draw reveals a card: plan again from the actual state.
    else if (applied.events.some((event) => event.type === "trap" || ((event.type === "draw" || event.type === "burn") && event.side === side))) plan = planTurn(state);
  }
  return {state, events};
}
