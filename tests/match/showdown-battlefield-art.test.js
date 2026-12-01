import assert from "node:assert/strict";
import test from "node:test";
import { TRAIL } from "../../src/game/showdown/trail.js";
import { battlefield } from "../../src/ui/showdown-3d/battlefields.js";
import { BOUNTIES, RIVALS } from "../../src/game/showdown/progress.js";

test("each Trail stop after the Boot Hill opening has its own set", () => {
  assert.equal(TRAIL[0].id, "boot-hill");
  const sets = TRAIL.slice(1).map(stop => battlefield(stop.id));
  assert.ok(sets.every(set => set?.terrain.length && typeof set.motion === "function"));
  assert.equal(new Set(sets.map(set => set.decorate)).size, sets.length);
});

test("each rival and Wanted hunt plays on a registered battlefield", () => {
  for (const encounter of [...BOUNTIES, ...RIVALS]) {
    assert.ok(battlefield(encounter.battlefield), encounter.id);
  }
});
