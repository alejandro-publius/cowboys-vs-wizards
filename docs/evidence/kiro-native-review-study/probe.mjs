import { createHash } from "node:crypto";
import { createServer } from "node:http";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const caseId = process.argv[2];
const load = (path) => import(pathToFileURL(resolve(path)));
const digest = (bytes) => createHash("sha256").update(bytes).digest("hex");
const observations = {
  async N4() {
    const { createShowdown, applyAction, legalActions } = await load(
      "src/game/showdown/rules.js",
    );
    const { TYPES, tributes } = await load("src/game/showdown/cards.js");
    const type = Object.keys(TYPES).find(
      (id) =>
        id.startsWith("cowboy-") &&
        TYPES[id].kind === "troop" &&
        tributes(id) === 1,
    );
    assert.ok(type);
    const payable = type + "-71";
    const state = createShowdown(7, {
      first: "cowboy",
      opening: { cowboy: [{ type: "cowboy-sheriff" }] },
    });
    state.sides.cowboy.hand[0] = payable;
    const old = JSON.stringify(state);
    const action = legalActions(state).find(
      (a) => a.type === "summon" && a.cardId === payable,
    );
    assert.deepEqual(action.tributes, [0]);
    const result = applyAction(state, action).state;
    return {
      inputPreserved: JSON.stringify(state) === old,
      returnedPays: result.sides.cowboy.discard.includes("cowboy-sheriff-0"),
      summonedInVacatedSlot: result.sides.cowboy.board[0]?.cardId === payable,
    };
  },
  async U7() {
    const { verifyLive } = await load("scripts/verify-build-identity.mjs");
    const html = "<!doctype html><title>Showdown</title>";
    const htmlSha256 = digest(html);
    const server = createServer((req, res) => {
      if (req.url.startsWith("/build.json")) {
        res.setHeader("Content-Type", "application/json");
        res.end(
          JSON.stringify({
            version: 1,
            commit: "b".repeat(40),
            builtAt: "2026-12-01T00:00:00.000Z",
            indexHtmlSha256: htmlSha256,
          }),
        );
      } else res.end(html);
    });
    await new Promise((done) => server.listen(0, "127.0.0.1", done));
    try {
      await verifyLive({
        url: "http://127.0.0.1:" + server.address().port + "/",
        commit: "a".repeat(40),
        htmlSha256,
        attempts: 1,
        log() {},
      });
      return { acceptedWrongCommit: true };
    } catch (e) {
      assert.match(e.message, /is not the expected/);
      return { acceptedWrongCommit: false };
    } finally {
      await new Promise((done) => server.close(done));
    }
  },
  async C2() {
    const { decideAttempt } = await load("scripts/contest-balance.mjs");
    const set = {
      flips: { same: 0 },
      baseline: { games: 400, seatSkew: 2 },
      candidate: { cowboyShare: 50, wizardShare: 50, seatSkew: 6 },
    };
    const d = decideAttempt({
      violations: [],
      properties: { baseline: { passed: true }, candidate: { passed: true } },
      sets: { tune: set, holdout: set },
      policy: { band: [45, 55], seatTolerancePp: 1, sets: ["tune", "holdout"] },
    });
    return { verdict: d.verdict, failedCohorts: d.reasons.length };
  },
  async H8() {
    const { createShowdown, applyAction, legalActions } = await load(
      "src/game/showdown/rules.js",
    );
    const results = [];
    for (const [side, other, troop] of [
      ["cowboy", "wizard", "cowboy-sheriff"],
      ["wizard", "cowboy", "wizard-skeleton"],
    ]) {
      const state = createShowdown(7, {
        first: side,
        baseOrbs: { [side]: 5, [other]: 1 },
        opening: { [side]: [{ type: troop }] },
      });
      state.turn = 5;
      const attack = legalActions(state).find(
        (a) => a.type === "attack" && a.target === "base",
      );
      assert.ok(attack);
      results.push(applyAction(state, attack).state.result);
    }
    return results;
  },
  async Z6() {
    const rules = await load("src/game/showdown/rules.js");
    const { compareReplayPair } = await load(
      "src/game/showdown/portable-replay.js",
    );
    const setup = {
      seed: 7,
      deckIds: { cowboy: "starter-cowboy", wizard: "starter-wizard" },
      options: { first: "cowboy" },
    };
    const original = { commit: "c".repeat(40), variant: "original" };
    const proposal = {
      ...original,
      variant: "billy-attack-1-test-only",
      cardSha256: "a".repeat(64),
      proposalSeal: "b".repeat(64),
    };
    const replay = (ruleset) => ({
      schemaVersion: 1,
      ruleset,
      setup,
      actions: [],
    });
    const engine = { ...rules, ruleset: original };
    try {
      compareReplayPair(
        { baseline: replay(original), candidate: replay(proposal) },
        { baseline: engine, candidate: engine },
      );
      return { acceptedWrongVariant: true };
    } catch (e) {
      assert.match(e.message, /Engine ruleset mismatch at candidate/);
      return { acceptedWrongVariant: false };
    }
  },
};
assert.ok(Object.hasOwn(observations, caseId));
console.log(JSON.stringify(await observations[caseId]()));
