import {isDealSeed} from "./seed.js";

const isObject = value => value !== null && typeof value === "object" && !Array.isArray(value);
export const isReplaySeat = value => value === "cowboy" || value === "wizard";

// Deterministic JSON for replay data. Object member order is immaterial. Array order is evidence.
export function canonicalReplayJson(value) {
  if (Array.isArray(value)) return "[" + value.map(canonicalReplayJson).join(",") + "]";
  if (isObject(value)) {
    const fields = Object.keys(value).sort().map(key => JSON.stringify(key) + ":" + canonicalReplayJson(value[key]));
    return "{" + fields.join(",") + "}";
  }
  return JSON.stringify(value);
}

export class ReplayInputError extends Error {}

function check(condition, message) {
  if (!condition) throw new ReplayInputError(message);
}

// Paths in errors are ours. A diagnostic must never echo a supplied key, card or action.
function fields(value, required, optional, path) {
  check(isObject(value) && required.every(key => Object.hasOwn(value, key)) &&
    Object.keys(value).every(key => required.includes(key) || optional.includes(key)), "Invalid fields at " + path);
}

export function validatePair(pair) {
  fields(pair, ["baseline", "candidate"], [], "pair");
  for (const side of ["baseline", "candidate"]) {
    const replay = pair[side];
    fields(replay, ["schemaVersion", "ruleset", "setup", "actions"], [], side);
    check(replay.schemaVersion === 1, "Unsupported schemaVersion at " + side);
    const id = replay.ruleset;
    const proposal = id?.variant !== "original";
    fields(id, proposal ? ["commit", "variant", "cardSha256", "proposalSeal"] : ["commit", "variant"], [], side + ".ruleset");
    check(typeof id.commit === "string" && /^[0-9a-f]{40}$/.test(id.commit), "Expected a pinned commit at " + side + ".ruleset");
    if (proposal) {
      check(typeof id.variant === "string" && /^[a-z0-9-]+-test-only$/.test(id.variant) &&
        [id.cardSha256, id.proposalSeal].every(hash => typeof hash === "string" && /^[0-9a-f]{64}$/.test(hash)),
      "Invalid test-only proposal identity at " + side + ".ruleset");
    }
    const setup = replay.setup;
    fields(setup, ["seed", "deckIds", "options"], [], side + ".setup");
    check(isDealSeed(setup.seed), "Expected a uint32 seed at " + side + ".setup");
    fields(setup.deckIds, ["cowboy", "wizard"], [], side + ".setup.deckIds");
    check(setup.deckIds.cowboy === "starter-cowboy" && setup.deckIds.wizard === "starter-wizard",
      "Unsupported deck ID at " + side + ".setup.deckIds");
    const options = setup.options;
    fields(options, [], ["first", "baseOrbs", "secondPlayerCards"], side + ".setup.options");
    if (Object.hasOwn(options, "first")) check(isReplaySeat(options.first), "Invalid starting seat at " + side);
    if (Object.hasOwn(options, "baseOrbs")) {
      const bases = options.baseOrbs;
      const positive = n => Number.isSafeInteger(n) && n > 0;
      if (isObject(bases)) fields(bases, ["cowboy", "wizard"], [], side + ".setup.options.baseOrbs");
      check(isObject(bases) ? positive(bases.cowboy) && positive(bases.wizard) : positive(bases),
        "Invalid starting Base orbs at " + side);
    }
    if (Object.hasOwn(options, "secondPlayerCards")) {
      check(Number.isInteger(options.secondPlayerCards) && options.secondPlayerCards >= 0 && options.secondPlayerCards <= 2,
        "Expected 0 to 2 second-player cards at " + side);
    }
    check(Array.isArray(replay.actions), "Expected accepted actions at " + side + ".actions");
  }
}

// Resolve by complete identity, independently for each recording (including original/original).
// trustedEngines comes from a caller-controlled loader, never from a replay's JSON.
export function resolveReplayEngines(pair, trustedEngines) {
  validatePair(pair);
  const selected = {};
  for (const side of ["baseline", "candidate"]) {
    const identity = canonicalReplayJson(pair[side].ruleset);
    const engine = Object.values(trustedEngines).find(item => item.ruleset && canonicalReplayJson(item.ruleset) === identity);
    check(engine, "Unsupported ruleset at " + side);
    selected[side] = engine;
  }
  return selected;
}
