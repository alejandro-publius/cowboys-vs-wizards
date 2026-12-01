// Listen mode (src/ui/showdown-listen.js): speech only after start(), only public combat and status lines,
// cancelled on stop, handoff and when the screen may not speak, and absent without Web Speech.
import assert from "node:assert/strict";
import test from "node:test";
import {cardOf, DECKS} from "../../src/game/showdown/cards.js";
import {presentEvent} from "../../src/game/showdown/presenter.js";
import {applyAction, createShowdown, legalActions} from "../../src/game/showdown/rules.js";
import {createListen, listenLines, speechOf, SPOKEN_EVENTS} from "../../src/ui/showdown-listen.js";

function fakeSpeech() {
  const log = [];
  class SpeechSynthesisUtterance { constructor(text) { this.text = text; } }
  const speechSynthesis = {speak: (u) => log.push(["speak", u.text]), cancel: () => log.push(["cancel"])};
  return {log, env: {speechSynthesis, SpeechSynthesisUtterance}};
}

test("without Web Speech, Listen is unavailable and every call is silent and safe", () => {
  for (const env of [{}, {speechSynthesis: {speak() {}}}, {SpeechSynthesisUtterance: class {}}, null]) {
    assert.equal(speechOf(env), null);
    const listen = createListen({env});
    assert.equal(listen.available, false);
    assert.equal(listen.start("Listen is on."), false);
    assert.equal(listen.on, false);
    listen.say(["Turn 2: the Wizards."]);
    listen.cancel();
    listen.stop();
  }
});

test("nothing is spoken before start(), the player's gesture", () => {
  const {log, env} = fakeSpeech();
  const listen = createListen({env});
  assert.equal(listen.available, true);
  listen.say(["Turn 2: the Wizards."]);
  listen.cancel();
  assert.deepEqual(log.filter(([kind]) => kind === "speak"), []);
  assert.equal(listen.start("Listen is on. Boot Hill · turn 1 · your turn"), true);
  assert.deepEqual(log.at(-1), ["speak", "Listen is on. Boot Hill · turn 1 · your turn"]);
  listen.say(["Turn 2: the Wizards.", ""]);
  assert.deepEqual(log.at(-1), ["speak", "Turn 2: the Wizards."]);
});

test("stop cancels and silences; a disallowed say (curtain, hidden screen) cancels instead of speaking", () => {
  const {log, env} = fakeSpeech();
  const listen = createListen({env});
  listen.start("Listen is on.");
  log.length = 0;
  listen.say(["Turn 3: the Cowboys."], false);
  assert.deepEqual(log, [["cancel"]]);
  listen.stop();
  assert.equal(listen.on, false);
  assert.deepEqual(log, [["cancel"], ["cancel"]]);
  listen.say(["Turn 4: the Wizards."]);
  assert.equal(log.length, 2, "nothing after stop");
});

test("hidden events are never spoken: draws, burns, set traps, summons, tribute, gear, location, wards, cover", () => {
  const card = (type) => `${type}-1`;
  const hidden = [
    {type: "draw", side: "wizard"},
    {type: "burn", side: "cowboy", cardId: card("cowboy-sheriff")},
    {type: "set", side: "wizard"},
    {type: "summon", side: "cowboy", cardId: card("cowboy-billy")},
    {type: "tribute", side: "cowboy", cardId: card("cowboy-sheriff")},
  ];
  assert.deepEqual(listenLines(hidden), []);
  for (const type of ["draw", "burn", "set", "summon", "tribute", "gear", "location", "ward", "wardfade", "cover", "raise"]) {
    assert.ok(!SPOKEN_EVENTS.includes(type), type);
  }
  const turn = {type: "turn", side: "wizard", turn: 2};
  assert.deepEqual(listenLines([turn, ...hidden]), [presentEvent(turn)]);
  assert.deepEqual(listenLines(undefined), []);
});

// Two-seat games over the starter decks with full state: no spoken line names a card that is only in a hand,
// a deck or a face-down trap slot after the action.
test("over played duels no spoken line names a hand, deck or face-down card", () => {
  let spoken = 0;
  const nameOf = (id) => cardOf(id).name;
  for (let seed = 0; seed < 30; seed += 1) {
    let state = createShowdown(seed, {decks: DECKS});
    for (let step = 0; step < 300 && !state.result; step += 1) {
      const legal = legalActions(state);
      const action = legal.find((a) => a.type === "attack") ?? legal.find((a) => a.type !== "end" && a.type !== "cover") ?? legal.find((a) => a.type === "end");
      const before = state;
      const applied = applyAction(state, action);
      state = applied.state;
      const lines = listenLines(applied.events);
      spoken += lines.length;
      const publicNames = new Set();
      const hiddenNames = new Set();
      for (const s of [before, state]) for (const side of Object.values(s.sides)) {
        for (const troop of side.board) if (troop) for (const id of [troop.cardId, ...troop.gear]) publicNames.add(nameOf(id));
        for (const id of side.discard) publicNames.add(nameOf(id));
      }
      if (state.location) publicNames.add(nameOf(state.location.cardId));
      for (const side of Object.values(state.sides)) for (const id of [...side.hand, ...side.deck, ...side.traps]) hiddenNames.add(nameOf(id));
      for (const line of lines) for (const name of hiddenNames) {
        if (!publicNames.has(name)) assert.ok(!new RegExp(`\\b${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`).test(line), `seed ${seed}: "${line}" names hidden ${name}`);
      }
    }
  }
  assert.ok(spoken > 100, `spoken ${spoken}`);
});
