// BSP-1..4: new opponents use only the acting seat's information. The archived policy is a positive control.
import test from "node:test";
import assert from "node:assert/strict";
import fc from "fast-check";
import {practiceDuel} from "../../src/match/showdown-practice.js";
import {viewFor} from "../../src/game/showdown/contract.js";
import {applyAction, createShowdown, legalActions, opponent, playTurn} from "../../src/game/showdown/rules.js";

const openingLesson = practiceDuel(0).duel.botOptions;

function inferAction(before, applied) {
  return legalActions(before).find((action) => {
    const candidate = applyAction(before, action);
    return JSON.stringify(candidate) === JSON.stringify(applied);
  }) ?? {events: applied.events};
}

function collectFirstStep(state, level, options) {
  let chosen = null;
  playTurn(state, level, (before, applied) => {
    if (chosen === null) chosen = inferAction(before, applied);
  }, options);
  return chosen;
}

// Every action chosen by the bot BEFORE a hidden trap springs or an unseen card is drawn/burned.
function collectPreRevealActions(state, level, options) {
  const side = state.active;
  const actions = [];
  let revealed = false;
  playTurn(state, level, (before, applied) => {
    if (revealed) return;
    actions.push(inferAction(before, applied));
    if (applied.events.some((e) => e.type === "trap" || ((e.type === "draw" || e.type === "burn") && e.side === side))) {
      revealed = true;
    }
  }, options);
  return actions;
}

function permuteByKey(items, keys) {
  return items
    .map((item, idx) => ({item, key: keys[idx] ?? idx, idx}))
    .sort((a, b) => (a.key - b.key) || (a.idx - b.idx))
    .map((entry) => entry.item);
}

const CORPUS = (() => {
  const out = [];
  for (let seed = 0; seed < 32; seed++) {
    for (const first of ["cowboy", "wizard"]) {
      let state = createShowdown(seed, {first});
      for (let step = 0; step < 8 && !state.result; step++) {
        out.push(state);
        state = playTurn(state, step % 2 === 0 ? 0 : 2, undefined, {seatPrivate: true}).state;
      }
    }
  }
  return out;
})();

test("BSP-2 & BSP-3: seed 6 reproduces the archived leak and keeps new beginner choices independent of hidden cards (issue #223)", () => {
  const first = createShowdown(6, {first: "wizard"});
  const second = structuredClone(first);
  const pile = second.sides.cowboy.deck;
  [pile[0], pile[1]] = [pile[1], pile[0]];
  assert.deepEqual(viewFor(first, "wizard"), viewFor(second, "wizard"));

  // Keep the original diagnostic as a positive control for an actual historical recording.
  let snapA, snapB;
  playTurn(first, 0, (_before, applied) => { snapA ??= applied.events[0]; }, {seatPrivate: false});
  playTurn(second, 0, (_before, applied) => { snapB ??= applied.events[0]; }, {seatPrivate: false});
  assert.equal(snapA.cardId, "wizard-jack-o-lantern-1");
  assert.equal(snapB.cardId, "wizard-skeleton-1");

  for (const options of [undefined, openingLesson, {seatPrivate: true}, {seatPrivate: null}]) {
    assert.deepEqual(collectFirstStep(first, 0, options), collectFirstStep(second, 0, options));
    assert.deepEqual(collectPreRevealActions(first, 0, options), collectPreRevealActions(second, 0, options));
  }
});

// Follow the same first-legal Cowboy clicks as showdown-session.test.js, through each recorded practice deal.
test("the two Boot Hill practice deals replay under the archived, experimental and current policies", () => {
  function play(seed, options) {
    const {duel} = practiceDuel(seed);
    let state = createShowdown(seed, duel.options);
    while (!state.result) {
      if (state.active === "wizard") {
        state = playTurn(state, 0, undefined, options ?? duel.botOptions).state;
      } else {
        const legal = legalActions(state);
        const action = legal.find((move) => move.type === "attack")
          ?? legal.find((move) => move.type !== "end" && move.type !== "cover")
          ?? legal.find((move) => move.type === "end");
        state = applyAction(state, action).state;
      }
    }
    return [state.result.winner, state.turn];
  }
  for (const [seed, snapshot, candidate, current] of [
    [0, ["cowboy", 26], ["cowboy", 28], ["wizard", 20]],
    [60, ["cowboy", 26], ["wizard", 26], ["cowboy", 24]],
  ]) {
    assert.deepEqual(play(seed), current);
    assert.deepEqual(play(seed, {seatPrivate: false}), snapshot);
    assert.deepEqual(play(seed, {seatPrivate: true}), candidate);
  }
});

test("BSP-1 & BSP-3: fast-check hidden-information invariance holds across levels 0, 1, 1.5 and 2 for new games and the recorded seat-view experiment", () => {
  const arbCase = fc.record({
    posIndex: fc.integer({min: 0, max: CORPUS.length - 1}),
    level: fc.constantFrom(0, 1, 1.5, 2),
    enemyKeys: fc.array(fc.integer({min: 0, max: 999}), {minLength: 20, maxLength: 20}),
    ownDeckKeys: fc.array(fc.integer({min: 0, max: 999}), {minLength: 20, maxLength: 20}),
    trapVariant: fc.boolean(),
  });

  fc.assert(
    fc.property(arbCase, ({posIndex, level, enemyKeys, ownDeckKeys, trapVariant}) => {
      const base = CORPUS[posIndex];
      const side = base.active;
      const enemySide = opponent(side);
      const perturbed = structuredClone(base);

      const enemy = perturbed.sides[enemySide];
      const unseenEnemy = permuteByKey([...enemy.hand, ...enemy.deck], enemyKeys);
      enemy.hand = unseenEnemy.slice(0, enemy.hand.length);
      enemy.deck = unseenEnemy.slice(enemy.hand.length);

      if (trapVariant && enemy.traps.length > 0) {
        const replacement = enemySide === "cowboy" ? "cowboy-bear-trap-9" : "wizard-hex-9";
        enemy.traps = enemy.traps.map(() => replacement);
      }

      const own = perturbed.sides[side];
      own.deck = permuteByKey(own.deck, ownDeckKeys);

      assert.deepEqual(viewFor(perturbed, side), viewFor(base, side));
      for (const options of [undefined, openingLesson, {seatPrivate: true}]) {
        assert.deepEqual(collectFirstStep(perturbed, level, options), collectFirstStep(base, level, options));
        assert.deepEqual(collectPreRevealActions(perturbed, level, options), collectPreRevealActions(base, level, options));
      }
    }),
    {numRuns: 200, seed: 20261126},
  );
});

test("BSP-4: fast-check catches and shrinks the archived level-0 hidden-deck dependency to an adjacent top-of-deck swap", (t) => {
  const arbSwap = fc.record({
    seed: fc.integer({min: 0, max: 50}),
    first: fc.constantFrom("cowboy", "wizard"),
    i: fc.integer({min: 0, max: 10}),
    j: fc.integer({min: 0, max: 10}),
  });

  const check = fc.check(
    fc.property(arbSwap, ({seed, first, i, j}) => {
      const base = createShowdown(seed, {first});
      const enemySide = opponent(base.active);
      const deck = base.sides[enemySide].deck;
      if (i >= deck.length || j >= deck.length || i === j) return true;
      const swapped = structuredClone(base);
      [swapped.sides[enemySide].deck[i], swapped.sides[enemySide].deck[j]] = [
        swapped.sides[enemySide].deck[j],
        swapped.sides[enemySide].deck[i],
      ];
      return JSON.stringify(collectFirstStep(base, 0, {seatPrivate: false})) === JSON.stringify(collectFirstStep(swapped, 0, {seatPrivate: false}));
    }),
    {numRuns: 150, seed: 20261126},
  );

  assert.equal(check.failed, true, "expected fast-check to catch the archived level-0 hidden-deck leak");
  assert.ok(check.numShrinks >= 1, `expected fast-check shrinking, got numShrinks=${check.numShrinks}`);
  const [counterexample] = check.counterexample;
  t.diagnostic(`shrunk counterexample (${check.numShrinks} shrinks): ${JSON.stringify(counterexample)}`);

  const base = createShowdown(counterexample.seed, {first: counterexample.first});
  const swapped = structuredClone(base);
  const enemyDeck = swapped.sides[opponent(base.active)].deck;
  [enemyDeck[counterexample.i], enemyDeck[counterexample.j]] = [enemyDeck[counterexample.j], enemyDeck[counterexample.i]];
  assert.deepEqual(collectFirstStep(base, 0), collectFirstStep(swapped, 0));
  assert.deepEqual(
    collectFirstStep(base, 0, {seatPrivate: true}),
    collectFirstStep(swapped, 0, {seatPrivate: true}),
  );
});
