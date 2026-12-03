import assert from "node:assert/strict";
import test from "node:test";
import {PLAYTEST_TYPES, TYPES, deckIds} from "../../src/game/showdown/cards.js";
import {EVEN_FIGHT_DECKS} from "../../src/game/showdown/rules.js";
import {arcDecks, arcPreview, arcs, boardPreviewCards} from "../../src/match/showdown-arc-preview.js";
import {arcProblems, measure} from "../../scripts/check-showdown-arc.mjs";
import {loadBalanceContract} from "../../scripts/showdown-balance-contract.mjs";

test("an arc keeps each deck the same size and only replaces the named faction's card", () => {
  const decks = arcDecks([{id: "wizard-golden-ward", replaces: "wizard-skeleton", kind: "spell"}]);
  assert.deepEqual(decks.cowboy, EVEN_FIGHT_DECKS.cowboy);
  assert.equal(decks.wizard["wizard-skeleton"], 2);
  assert.equal(decks.wizard["wizard-golden-ward"], 1);
  assert.equal(EVEN_FIGHT_DECKS.wizard["wizard-skeleton"], 3);
  assert.equal(Object.values(decks.wizard).reduce((n, count) => n + count, 0), 16);
  const order = deckIds("wizard", EVEN_FIGHT_DECKS.wizard);
  order[order.indexOf("wizard-skeleton-3")] = "wizard-golden-ward-1";
  assert.deepEqual(deckIds("wizard", decks.wizard), order);
  assert.throws(() => arcDecks([{id: "wizard-golden-ward", replaces: "cowboy-sheriff", kind: "spell"}]), /its faction/);
});

test("planned arcs with missing catalog cards cannot be loaded as playable previews", () => {
  assert.equal(arcPreview("unknown"), null);
  const absent = {id: "wizard-test-missing", replaces: "wizard-skeleton", kind: "troop"};
  assert.equal(arcProblems({cards: [absent]}, {TYPES}, EVEN_FIGHT_DECKS).length, 1);
  for (const arc of arcs) {
    const cards = boardPreviewCards(arc);
    const preview = arcPreview(arc.id);
    if (cards.some(card => !Object.hasOwn(PLAYTEST_TYPES, card.id))) assert.equal(preview, null);
    else assert.deepEqual(preview?.options.decks, arcDecks(cards));
  }
});

test("the balance review preserves exact replay witnesses and detects first-seat bias", () => {
  const contract = loadBalanceContract();
  const baseline = {outcomes: "ccww", decksSha256: "base"};
  const candidate = {outcomes: "cwcw", decksSha256: "candidate"};
  const result = measure(baseline, candidate, {from: 100000, deals: 2, cards: [], contract});
  assert.deepEqual(result.witness, {seed: 100000, first: "wizard", baseline: "c", candidate: "w"});
  assert.deepEqual(result.seatSwingPp, {cowboy: 50, wizard: -50});
  assert.deepEqual(result.requirements.map(x => x.pass), [true, false]);
  assert.deepEqual(result.outcomes, {baseline: "ccww", candidate: "cwcw"});
});
