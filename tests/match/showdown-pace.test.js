// K-088: ?pace=fast shortens only incidental waits around the illustrated Showdown's playback.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { TYPES } from "../../src/game/showdown/cards.js";
import { attackExample, attackPreviews } from "../../src/ui/showdown-3d/attack-preview.js";
import { presentationBeats } from "../../src/ui/showdown-3d/event-positions.js";
import { DEFAULT_PACE, FAST_PACE, replayIntro, showdownPace } from "../../src/ui/showdown-3d/pace.js";

const source = (name) => readFileSync(new URL(`../../src/ui/showdown-3d/${name}`, import.meta.url), "utf8");
const troops = Object.keys(TYPES).filter((id) => TYPES[id].kind === "troop");
const timeline = (beats) => beats.map(({ kind, duration, contact, targets }) => ({ kind, duration, contact, targets }));

// The "Watch all troops" reel as scene.js and gallery.js schedule it: per entry, the closeup
// intro, the beats back to back, then the reel gap. Also returns each contact's absolute time.
function reel(pace) {
  let clock = 0;
  const contacts = [];
  const entries = troops.map((id) => {
    const beats = presentationBeats(attackExample(id, attackPreviews(id)[0][0]).trace);
    clock += replayIntro(pace, beats);
    for (const beat of beats) {
      contacts.push({ id, kind: beat.kind, at: clock + beat.contact });
      clock += beat.duration;
    }
    const entry = { id, beats: timeline(beats) };
    clock += pace.reelGap;
    return entry;
  });
  return { total: clock - pace.reelGap, entries, contacts };
}

test("only ?pace=fast opts in, and reduced motion keeps the defaults", () => {
  assert.equal(showdownPace(""), DEFAULT_PACE);
  assert.equal(showdownPace("?seed=0"), DEFAULT_PACE);
  for (const value of ["slow", "FAST", "1", ""]) assert.equal(showdownPace(`?pace=${value}`), DEFAULT_PACE);
  assert.equal(showdownPace("?pace=fast"), FAST_PACE);
  assert.equal(showdownPace("?board=1&seed=0&pace=fast"), FAST_PACE);
  assert.equal(showdownPace("?pace=fast", true), DEFAULT_PACE);
  assert.deepEqual(DEFAULT_PACE, { replayIntro: 550, reelGap: 460 });
  assert.ok(FAST_PACE.replayIntro < DEFAULT_PACE.replayIntro && FAST_PACE.reelGap < DEFAULT_PACE.reelGap);
});

test("Last Call keeps its default intro because its camera pullback is timed from it", () => {
  assert.equal(replayIntro(FAST_PACE, [{ kind: "last-call" }]), DEFAULT_PACE.replayIntro);
  assert.equal(replayIntro(FAST_PACE, [{ kind: "gun" }]), FAST_PACE.replayIntro);
  assert.equal(replayIntro(DEFAULT_PACE, [{ kind: "gun" }]), DEFAULT_PACE.replayIntro);
});

test("fast reel keeps every beat, contact and order; only waits between them shrink", () => {
  const slow = reel(DEFAULT_PACE), fast = reel(FAST_PACE);
  assert.deepEqual(fast.entries, slow.entries);
  assert.deepEqual(fast.contacts.map(({ id, kind }) => [id, kind]), slow.contacts.map(({ id, kind }) => [id, kind]));
  const saved = troops.length * (DEFAULT_PACE.replayIntro - FAST_PACE.replayIntro) +
    (troops.length - 1) * (DEFAULT_PACE.reelGap - FAST_PACE.reelGap);
  assert.equal(slow.total - fast.total, saved);
  // Inside each entry the contact offsets from its first beat are unchanged.
  for (const id of troops) {
    const offsets = (r) => { const c = r.contacts.filter((x) => x.id === id); return c.map((x) => x.at - c[0].at); };
    assert.deepEqual(offsets(fast), offsets(slow), id);
  }
  console.log(`K-088 reel (${troops.length} troops): default ${slow.total} ms, fast ${fast.total} ms, saved ${saved} ms`);
});

test("match playback has no intro, and the waits come from the pace module", () => {
  const scene = source("scene.js"), gallery = source("gallery.js");
  assert.match(scene, /const intro = closeup \? replayIntro\(showdownPace\(location\.search, REDUCED\.matches\), beats\) : 0;/);
  assert.doesNotMatch(scene, /closeup \? 550/);
  assert.equal((gallery.match(/reelGap\(\)\)/g) ?? []).length, 2);
  assert.doesNotMatch(gallery, /setTimeout\([^;]*, 460\)/);
  assert.match(gallery, /showdownPace\(location\.search, window\.matchMedia\("\(prefers-reduced-motion: reduce\)"\)\.matches\)/);
});
