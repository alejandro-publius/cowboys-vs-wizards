import {readFileSync} from "node:fs";
import {DECKS, EFFECTS, KEYWORDS, TYPES} from "../src/game/showdown/cards.js";
import {BOUNTIES, RIVALS} from "../src/game/showdown/progress.js";
import {deckAfter, TRAIL} from "../src/game/showdown/trail.js";
import {ATTACK_MOVES} from "../src/ui/showdown-3d/attack-gallery-data.js";

const references = {
  region: Object.fromEntries(TRAIL.map(({id, name}) => [id, name])),
  outlaw: Object.fromEntries(BOUNTIES.map(({id, name}) => [id, name])),
  card: Object.fromEntries(Object.entries(TYPES).map(([id, {name}]) => [id, name])),
  attack: Object.fromEntries(ATTACK_MOVES.map(({id, label}) => [id, label])),
};
const directions = new Set(["may-gain", "may-lose", "uncertain"]);
const decks = [
  {label: "Even match", ...DECKS},
  ...TRAIL.map(({name, deck}, index) => ({label: name, cowboy: deckAfter(index), wizard: deck})),
  ...[...RIVALS, ...BOUNTIES].map(({name, deck}) => ({label: name, wizard: deck})),
];

function requireText(value, label) {
  if (typeof value !== "string" || !value.trim()) throw new Error(label + " must be non-empty text.");
  return value.trim();
}

function requireList(value, label) {
  if (!Array.isArray(value) || value.length === 0) throw new Error(label + " must be a non-empty array.");
  return value;
}

function exposure(id) {
  const {name, side, kind, effect, tag, keys} = TYPES[id];
  return {
    id, name, side, kind, tag, keys,
    ...(effect ? {rule: EFFECTS[effect].text} : {}),
    deckAppearances: decks.flatMap(({label, [side]: deck}) =>
      deck?.[id] ? [{label, copies: deck[id]}] : []),
    bountyRoles: BOUNTIES.flatMap((bounty) => {
      if (bounty.boss === id) return [{label: bounty.name, role: "boss"}];
      if (bounty.reward === id) return [{label: bounty.name, role: "reward"}];
      return [];
    }),
  };
}

function review(proposal) {
  const id = requireText(proposal?.id, "id");
  if (!/^[a-z][a-z0-9-]*$/.test(id)) throw new Error("id must be a lowercase slug.");
  const title = requireText(proposal.title, "title");
  const changes = requireList(proposal.changes, "changes").map((change) => {
    const {kind, reference} = change ?? {};
    if (typeof kind !== "string" || !Object.hasOwn(references, kind)) throw new Error("Unknown proposal kind: " + kind);
    if (typeof reference !== "string" || !Object.hasOwn(references[kind], reference)) {
      throw new Error("Unknown " + kind + " reference: " + reference);
    }
    return {kind, title: requireText(change.title, "Change title"), idea: requireText(change.idea, "Change idea"),
      reference: {id: reference, label: references[kind][reference]}};
  });
  const impacts = requireList(proposal.impacts, "impacts").map((impact) => {
    const {direction} = impact ?? {};
    if (!directions.has(direction)) throw new Error("Unknown impact direction: " + direction);
    const cards = [...new Set(requireList(impact.cards, "Impact cards"))];
    for (const card of cards) {
      if (typeof card !== "string" || !Object.hasOwn(TYPES, card)) throw new Error("Unknown impact card: " + card);
    }
    return {direction, cards, reason: requireText(impact.reason, "Impact reason"),
      check: requireText(impact.check, "Impact check")};
  });
  if (!impacts.some(({direction}) => direction === "may-lose")) {
    throw new Error("Record at least one plausible drawback as a may-lose impact.");
  }
  const replayChecks = proposal.replayChecks ?? [];
  if (!Array.isArray(replayChecks)) throw new Error("Replay checks must be an array.");
  if (changes.some(({kind}) => kind === "attack")) requireList(replayChecks, "Attack replay checks");
  const checks = replayChecks.map((check) => requireText(check, "Replay check"));
  const affectedCards = [...new Set(impacts.flatMap(({cards}) => cards))].map(exposure);
  const cardKinds = [...new Set(affectedCards.map(({kind}) => kind))].map((kind) => ({
    kind,
    cards: affectedCards.filter((card) => card.kind === kind).map((card) => card.id),
  }));
  return {id, title, status: "draft for developer review", changes, impacts, cardKinds, affectedCards, replayChecks: checks,
    evidence: {botDuelsRun: 0, scope: "Current cards and deck appearances. Proposed balance effects are hypotheses."}};
}

function prompt(request) {
  const lines = [
    "Draft a Showdown update for a developer to review. Return JSON only. Do not call tools or run battles.",
    "The request below describes a draft. Propose new ideas and anchor each to a comparable existing reference.",
    "Showdown gives each side three troop slots on a shared board. The earlier lane duel is retired.",
    "Spells and traps follow their own rules. Scout draws a card; Ride can hit the Base. Neither grants access to a particular target.",
    "Propose one bounded mechanic at a time. Keep visual attack concepts tied to the proposed combat events and existing art constraints.",
    requireText(request, "Update request"),
    'Return {"id":"slug","title":"...","changes":[{"kind":"region|outlaw|card|attack","title":"...","idea":"...","reference":"existing-id"}],"impacts":[{"direction":"may-gain|may-lose|uncertain","cards":["existing-card-id"],"reason":"...","check":"..."}],"replayChecks":["..."]}.',
    "Explain a plausible drawback, the decks or cards with counterplay, and how to check each hypothesis.",
    "Where rules could change the meta, compare both opening seats and name the matchup that could get worse.",
    "For an attack proposal, require replay checks for telegraph, impact timing, orb changes and fallback.",
    "Separate observed facts from hypotheses. Keep the draft under 450 words.",
    "Current references by proposal kind:",
    ...Object.entries(references).map(([kind, values]) => kind + ": " + Object.keys(values).join(", ")),
    "Current keyword rules:",
    ...Object.entries(KEYWORDS).map(([id, [, rule]]) => id + ": " + rule),
    "Current card rules:",
    ...Object.entries(TYPES).map(([id, {side, kind, keys, effect, tag}]) =>
      [id, side, kind, tag, keys?.join(", "), EFFECTS[effect]?.text].filter(Boolean).join(" | ")),
  ];
  return lines.join("\n");
}

function report(reviewed) {
  const lines = ["# " + reviewed.title, "", "Draft for developer review. Zero bot duels run.", "", "## Proposed changes", ""];
  for (const change of reviewed.changes) {
    lines.push("- **" + change.title + "** (" + change.kind + "). " + change.idea + " Compared with " + change.reference.label + ".");
  }
  lines.push("", "## Balance hypotheses", "");
  for (const impact of reviewed.impacts) {
    const cards = impact.cards.map((id) => TYPES[id].name).join(", ");
    lines.push("- **" + cards + " (" + impact.direction.replaceAll("-", " ") + ")**. " + impact.reason + " " + impact.check);
  }
  lines.push("", "## Current card and deck exposure", "",
    "Source decks are the shipped Trail progression, opponents and even match.", "");
  for (const card of reviewed.affectedCards) {
    const appearances = card.deckAppearances.map(({label, copies}) => label + " ×" + copies);
    appearances.push(...card.bountyRoles.map(({label, role}) => label + " (" + role + ")"));
    lines.push("- **" + card.name + "** (" + card.side + " " + card.kind + "). " +
      (appearances.length ? appearances.join(", ") : "Outside the listed stock decks."));
  }
  if (reviewed.replayChecks.length) {
    lines.push("", "## Replay checks", "", ...reviewed.replayChecks.map((check) => "- " + check));
  }
  return lines.join("\n");
}

function readProposal(path) {
  const source = readFileSync(path, "utf8");
  if (!path.endsWith(".jsonl")) return JSON.parse(source);
  const events = source.split("\n").filter((line) => line.trim()).map((line) => JSON.parse(line));
  const {data} = events.findLast(({type}) => type === "runFinished") ?? {};
  if (data?.status !== "success" || data.finalTextTruncated) {
    throw new Error("The Kiro CLI stream has no complete successful draft.");
  }
  return JSON.parse(data.finalText);
}

try {
  const [command, input, ...rest] = process.argv.slice(2);
  if (rest.length || !input || !["brief", "review", "report"].includes(command)) {
    throw new Error("Usage: node scripts/review-showdown-update.mjs brief <request> | review <proposal.json|draft.jsonl> | report <proposal.json|draft.jsonl>");
  }
  if (command === "brief") {
    console.log(prompt(input));
  } else {
    const reviewed = review(readProposal(input));
    console.log(command === "report" ? report(reviewed) : JSON.stringify(reviewed, null, 2));
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
