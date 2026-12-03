import assert from "node:assert/strict";
import test from "node:test";
import {TYPES} from "../../src/game/showdown/cards.js";
import {attackPreviews} from "../../src/ui/showdown-3d/attack-preview.js";
import {bookSpread, setBookMove} from "../../src/ui/showdown-3d/character-book.js";
import printRows from "../../assets/cards/scroll-art.json" with {type: "json"};

test("all 30 playable prints, including both captured creatures, occupy distinct square cells", () => {
  assert.deepEqual(printRows.map(row => row.length), [6, 6, 6, 6, 6]);
  assert.deepEqual(printRows.flat().sort(), Object.keys(TYPES).sort());
});

test("changing portraits is silent and each play click opens the selected move once", () => {
  const events = [];
  const button = {
    focus() { events.push("focus"); },
    setAttribute(key, value) { this[key] = value; },
  };
  const play = id => events.push(id);
  const examples = {"cowboy-billy": "Attack", "cowboy-captured-dragon": "Sweep", "wizard-bone-wall": "Guard", "wizard-hellfire": "Cast"};
  for (const [id, card] of Object.entries(TYPES)) {
    setBookMove(button, id, play);
    assert.deepEqual(events, [], id);
    assert.equal(button.hidden, !attackPreviews(id).length, id);
    if (button.hidden) {
      assert.equal(button.onclick, null);
      continue;
    }
    assert.match(button.textContent, /^(Attack|Sweep|Guard|Cast)$/, id);
    if (id in examples) assert.equal(button.textContent, examples[id]);
    assert.equal(button["aria-label"], `${button.textContent} with ${card.name}`);
    button.onclick();
    assert.deepEqual(events.splice(0), ["focus", id], id);
  }
});

for (const side of ["cowboy", "wizard"]) {
  test(`every ${side} card opens on its indexed spread`, () => {
    const roster = Object.entries(TYPES).filter(([, card]) => card.side === side);
    const seen = [];
    const {leaves} = bookSpread(side, 0);
    assert.ok(leaves > 1);
    for (let page = 0; page < leaves; page++) {
      const spread = bookSpread(side, page);
      assert.equal(spread.page, page);
      assert.ok(spread.visible.length > 0);
      for (const [id, card] of spread.visible) {
        assert.equal(TYPES[id], card);
        assert.deepEqual(bookSpread(side, (page + 1) % leaves, id), spread, id);
        seen.push(id);
      }
    }
    assert.deepEqual(seen.sort(), roster.map(([id]) => id).sort());
  });
}

test("the journal keeps playable identities distinct across collections, types and the docked index", () => {
  const collected = (side, kind, compact) => {
    const {leaves} = bookSpread(side, 0, undefined, kind, compact);
    return Array.from({length: leaves}, (_, page) => bookSpread(side, page, undefined, kind, compact))
      .flatMap(spread => spread.visible.map(([id]) => id));
  };
  assert.deepEqual(collected("all").sort(), Object.keys(TYPES).sort());
  const bountyIds = ["cowboy-captured-dragon", "cowboy-captured-wraith", "wizard-dragon", "wizard-lantern-wraith"];
  assert.deepEqual(collected("bounties", "troop").sort(), bountyIds);
  assert.deepEqual(collected("bounties", "spell"), []);
  assert.deepEqual(collected("wizard", "spell").sort(), Object.keys(TYPES).filter(id => TYPES[id].side === "wizard" && TYPES[id].kind === "spell").sort());
  assert.deepEqual(collected("all", undefined, true), collected("all"));
  assert.ok(bookSpread("all", 0, "wizard-golden-ward", "spell").visible.some(([id]) => id === "wizard-golden-ward"));
});
