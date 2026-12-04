import assert from "node:assert/strict";
import { test } from "node:test";
import { attackExample } from "../../src/ui/showdown-3d/attack-preview.js";
import { createCombatAudio } from "../../src/ui/showdown-3d/combat-audio.js";
import { presentationBeats } from "../../src/ui/showdown-3d/event-positions.js";

function preview(card, mode, options) {
  return presentationBeats(attackExample(card, mode).trace, options)[0];
}

const lastCall = preview("cowboy-sheriff", "last-call", { match: true });
const runeCannon = preview("wizard-wizard", "attack");
const sheriff = preview("cowboy-sheriff", "attack");
const spellStudy = preview("wizard-wizard", "clockwork");

function audioFixture(decoding = Promise.resolve()) {
  const started = [];
  let unlocks = 0;
  class AudioContext {
    state = "suspended";
    resume() {
      unlocks++;
      this.state = "running";
      return Promise.resolve();
    }
    async decodeAudioData(data) {
      await decoding;
      return { id: new Uint8Array(data)[0], duration: 3 };
    }
    createBufferSource() {
      return {
        stops: 0,
        connect() {},
        start(when, offset) { started.push({ source: this, when, offset }); },
        stop() { this.stops++; },
      };
    }
  }

  const audio = createCombatAudio({
    "last-call": new Uint8Array([1]),
    "rune-cannon": new Uint8Array([2]),
    "gatling-sweep": new Uint8Array([3]),
    "green-pixel-cage": new Uint8Array([4]),
  }, AudioContext);

  function control() {
    return audio.bindToggle({
      setAttribute(name, value) { this[name] = value; },
      addEventListener(_name, callback) { this.click = callback; },
    });
  }

  return { audio, control, started, unlocks: () => unlocks };
}

test("combat audio unlocks on opt-in and plays one cue at each matching beat's current time", async () => {
  const { audio, control, started, unlocks } = audioFixture();
  const duelToggle = control();
  const galleryToggle = control();
  const match = audio.createPlayback();
  assert.equal(duelToggle["aria-pressed"], "false");

  match.frame(lastCall, 0);
  assert.equal(unlocks(), 0);
  assert.equal(started.length, 0);

  await duelToggle.click();
  assert.equal(unlocks(), 1);
  assert.equal(galleryToggle["aria-pressed"], "true");
  match.frame(lastCall, 400);
  assert.equal(started.length, 0, "opting in waits for the next beat");
  match.clear();

  match.frame(lastCall, 25);
  match.frame(lastCall, 880);
  assert.equal(started.length, 1);
  assert.deepEqual([started[0].source.buffer.id, started[0].when, started[0].offset], [1, 0, 0.025]);

  match.frame(runeCannon, 30);
  assert.equal(started[0].source.stops, 1);
  assert.equal(started.length, 2);
  assert.deepEqual([started[1].source.buffer.id, started[1].offset], [2, 0.03]);
  match.frame(spellStudy, 0);
  match.frame(sheriff, 0);
  assert.equal(started[1].source.stops, 1);
  assert.equal(started.length, 2);
});

test("a new stage replaces the current cue, and mute cancels sound across stages", async () => {
  const { audio, control, started } = audioFixture();
  const toggle = control();
  await toggle.click();
  const duel = audio.createPlayback(), gallery = audio.createPlayback();

  duel.frame(lastCall, 0);
  gallery.frame(runeCannon, 0);
  assert.equal(started[0].source.stops, 1);
  duel.clear();
  assert.equal(started[1].source.stops, 0);
  await toggle.click();
  assert.equal(started[1].source.stops, 1);
  assert.equal(toggle["aria-pressed"], "false");

  await toggle.click();
  gallery.frame(runeCannon, 10);
  assert.equal(started.length, 2, "muted audio does not restart mid-beat");
  gallery.clear();
  gallery.frame(runeCannon, 0);
  gallery.clear();
  assert.equal(started[2].source.stops, 1, "closing or replacing the stage stops its cue");
});

test("Gatling Sweep plays one uninterrupted cue across the primary and splash beats", async () => {
  const {audio, control, started} = audioFixture();
  const [primary, sweep, burial] = presentationBeats(attackExample("cowboy-gatling-crew", "attack").trace);
  await control().click();
  const stage = audio.createPlayback();
  stage.frame(primary, 15);
  stage.frame(sweep, 22);
  assert.equal(started.length, 1);
  assert.equal(started[0].source.buffer.id, 3);
  assert.equal(started[0].source.stops, 0);
  stage.frame(burial, 0);
  assert.equal(started[0].source.stops, 1);
});

test("Green Pixel Cage plays one cue through the lock and clears before the counter", async () => {
  const { audio, control, started } = audioFixture();
  const [cage, counter] = presentationBeats(attackExample("wizard-wizard", "cage").trace);
  await control().click();
  const stage = audio.createPlayback();
  stage.frame(cage, 10);
  stage.frame(cage, cage.contact);
  assert.equal(started.length, 1);
  assert.deepEqual([started[0].source.buffer.id, started[0].offset], [4, .01]);
  stage.frame(counter, 0);
  assert.equal(started[0].source.stops, 1);
});

test("late decoding follows the current timeline and cannot revive cleared playback", async () => {
  let decoded;
  const { audio, control, started } = audioFixture(new Promise(resolve => { decoded = resolve; }));
  const sound = control().click();
  const current = audio.createPlayback(), canceled = audio.createPlayback();
  current.frame(runeCannon, 20);
  canceled.frame(lastCall, 10);
  canceled.clear();
  assert.equal(started.length, 0);

  decoded();
  await sound;
  assert.equal(started.length, 0);
  current.frame(runeCannon, 200);
  assert.equal(started.length, 1);
  assert.equal(started[0].offset, 0.2);
});
