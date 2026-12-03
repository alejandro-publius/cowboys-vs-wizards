import * as baselineRules from "billy-baseline-rules";
import * as candidateRules from "billy-candidate-rules";
import {viewFor as baselineView} from "billy-baseline-public/contract.js";
import {viewFor as candidateView} from "billy-candidate-public/contract.js";
import {cardOf as baselineCard} from "billy-baseline-public/cards.js";
import {cardOf as candidateCard} from "billy-candidate-public/cards.js";
import {compareReplayPair} from "../../src/game/showdown/portable-replay.js";
import billyPair from "../../proof/replays/billy-attack.json";
import {drawComparison, preparePanels} from "./render.js";
import {openBalanceLab, runSimulation} from "./balance-lab.js";
import {readSeed} from "./balance-range.js";

const byId = id => document.getElementById(id);
const sides = ["baseline", "candidate"];
const rulesetField = Object.hasOwn(billyPair.baseline, "ruleset") ? "ruleset" : "rulesetId";

function bindEngine({createShowdown, applyAction, legalActions}, viewFor, replay) {
  return {createShowdown, applyAction, legalActions, viewFor, [rulesetField]: replay[rulesetField]};
}
const engines = {
  baseline: bindEngine(baselineRules, baselineView, billyPair.baseline),
  candidate: bindEngine(candidateRules, candidateView, billyPair.candidate),
};

// Pins can be JSON descriptors. Reordering a descriptor's keys in an editor preserves its identity.
function identity(value) {
  return JSON.stringify(value, (_, item) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) return item;
    return Object.fromEntries(Object.keys(item).sort().map(key => [key, item[key]]));
  });
}

function runPair(pair) {
  for (const side of sides) {
    const arm = pair?.[side];
    if (arm?.schemaVersion !== 1) throw new Error(`Expected a schemaVersion 1 ${side} replay.`);
    const pinned = billyPair[side][rulesetField];
    if (pinned == null || identity(arm[rulesetField]) !== identity(pinned)) {
      throw new Error(`The ${side} ruleset does not match the engine bundled for that side.`);
    }
  }
  try {
    return compareReplayPair(pair, engines, {seat: "cowboy"});
  } catch {
    // Engine diagnostics may quote a rejected action, including a face-down card ID.
    throw new Error("The pinned engines could not replay this pair. Check its setup and accepted actions.");
  }
}

// Limit the inspection API to the documented seat views, public events and comparison fields.
function inspectedSide({initialView, steps, result}) {
  return {initialView, steps: steps.map(({turn, actionType, events, view}) => ({turn, actionType, events, view})), result};
}

let sample, imported, current;
let move = 0, lastMove = 0, divergenceMove = null;
let fileRequest = 0, linkTimer;
const linkBurst = 8, linkIntervalMs = 450;
let availableLinkWrites = linkBurst, lastRefill = performance.now();
Object.defineProperty(window, "showdownReplayComparison", {get() {
  if (!current) return null;
  const {baseline, candidate, firstDivergence} = current.comparison;
  return structuredClone({baseline: inspectedSide(baseline), candidate: inspectedSide(candidate),
    firstDivergence: firstDivergence && {index: firstDivergence.index, kind: firstDivergence.kind}});
}});

function linkedPosition() {
  const params = new URLSearchParams(location.hash.slice(1));
  const raw = params.get("move");
  const n = Number(raw);
  return {local: params.get("source") === "local", move: /^\d+$/.test(raw) && Number.isSafeInteger(n) ? n : null};
}

function writeMoveLink(duringInput = false) {
  clearTimeout(linkTimer);
  const hash = `#move=${move}${current === imported ? "&source=local" : ""}`;
  if (location.hash === hash) return;
  // Ordinary keys and clicks update immediately. Sustained input must stay below browser history limits.
  const now = performance.now();
  availableLinkWrites = Math.min(linkBurst, availableLinkWrites + (now - lastRefill) / linkIntervalMs);
  lastRefill = now;
  const wait = Math.max(duringInput ? 100 : 0, (1 - availableLinkWrites) * linkIntervalMs);
  if (wait > 0) {
    linkTimer = setTimeout(() => writeMoveLink(), Math.ceil(wait));
    return;
  }
  history.replaceState(null, "", hash);
  availableLinkWrites--;
}

function showMove(requested, writeLink) {
  move = Math.max(0, Math.min(requested, lastMove));
  const range = byId("move");
  range.value = move;
  const position = move === 0 ? `Opening · 0 of ${lastMove} moves` : `Move ${move} of ${lastMove}`;
  const status = move === divergenceMove ? `${position} · First divergence (${current.comparison.firstDivergence.kind})` : position;
  range.setAttribute("aria-valuetext", status);
  byId("move-status").textContent = status;
  byId("previous").disabled = move === 0;
  byId("next").disabled = move === lastMove;
  drawComparison(current.comparison, move, move === divergenceMove);
  if (writeLink) writeMoveLink();
}

function select(recording, requested, writeLink) {
  current = recording;
  byId("source-name").textContent = recording?.name ?? "Local replay pair";
  byId("restore").hidden = recording === sample;
  byId("pending-file").hidden = Boolean(recording);
  byId("comparison").hidden = !recording;
  if (!recording) return;
  const {baseline, candidate, firstDivergence} = recording.comparison;
  lastMove = Math.max(baseline.steps.length, candidate.steps.length);
  byId("move").max = lastMove;
  byId("move").disabled = lastMove === 0;
  divergenceMove = null;
  if (firstDivergence) {
    divergenceMove = /^(opening|initial)/i.test(firstDivergence.kind) ? 0 : Math.max(0, firstDivergence.index + 1);
  }
  const jump = byId("jump");
  jump.disabled = divergenceMove === null;
  const target = divergenceMove === 0 ? "Opening" : `Move ${divergenceMove}`;
  jump.textContent = firstDivergence ? `Jump to first divergence · ${target}` : "No divergence";
  jump.title = firstDivergence?.kind ?? "";
  showMove(requested ?? divergenceMove ?? 0, writeLink);
}

function followLink() {
  clearTimeout(linkTimer);
  fileRequest++;
  const link = linkedPosition();
  byId("import-error").textContent = "";
  // A local link names a move, but carries no identity for the file it came from.
  select(link.local ? null : sample, link.move, false);
}

byId("previous").addEventListener("click", () => showMove(move - 1, true));
byId("next").addEventListener("click", () => showMove(move + 1, true));
byId("move").addEventListener("input", event => {
  showMove(event.target.valueAsNumber, false);
  writeMoveLink(true);
});
byId("move").addEventListener("change", () => writeMoveLink());
byId("jump").addEventListener("click", () => showMove(divergenceMove, true));
byId("restore").addEventListener("click", () => {
  if (!sample) {
    location.assign(byId("replay-link").href);
    return;
  }
  fileRequest++;
  byId("import-error").textContent = "";
  select(sample, null, true);
});
byId("pair-file").addEventListener("change", async event => {
  const [file] = event.target.files;
  event.target.value = "";
  if (!file) return;
  const request = ++fileRequest;
  byId("import-error").textContent = "";
  let pair;
  try {
    pair = JSON.parse(await file.text());
  } catch {
    if (request === fileRequest) byId("import-error").textContent = "Could not read this file as JSON.";
    return;
  }
  if (request !== fileRequest) return;
  try {
    const comparison = runPair(pair);
    const requested = current ? null : linkedPosition().move;
    imported = {name: file.name, comparison};
    select(imported, requested, true);
  } catch (error) {
    byId("import-error").textContent = error.message;
  }
});

async function openInspector(params) {
  preparePanels({baseline: baselineCard("cowboy-billy").attack, candidate: candidateCard("cowboy-billy").attack}, __BILLY_SOURCE__);
  try {
    if (params.has("deal")) {
      const seed = readSeed(params.get("deal")), first = params.get("first") ?? "cowboy";
      if (!["cowboy", "wizard"].includes(first)) throw new Error("Use cowboy or wizard as the opening seat.");
      byId("source-name").textContent = `Playing seed ${seed}…`;
      byId("pair-file").disabled = true;
      const actions = await runSimulation({type: "replay", seed, first});
      const pair = {};
      for (const side of sides) {
        const arm = billyPair[side];
        pair[side] = {...arm, setup: {...arm.setup, seed, options: {...arm.setup.options, first}}, actions: actions[side]};
      }
      sample = {name: `Seed ${seed} · ${first === "cowboy" ? "Cowboy" : "Wizard"} first`, comparison: runPair(pair)};
      byId("restore").textContent = "Restore this deal";
    } else {
      sample = {name: "Billy and Bone Wall", comparison: runPair(billyPair)};
    }
    followLink();
    window.addEventListener("hashchange", followLink);
  } catch (error) {
    byId("source-name").textContent = "Replay unavailable";
    byId("import-error").textContent = error.message;
    byId("restore").hidden = !params.has("deal");
  } finally {
    byId("pair-file").disabled = false;
  }
}

const params = new URLSearchParams(location.search);
if (params.has("lab")) openBalanceLab(params);
else void openInspector(params);
