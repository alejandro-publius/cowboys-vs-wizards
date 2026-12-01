import {createHash} from "node:crypto";
import {readFileSync} from "node:fs";
import {DECKS, EFFECTS, KEYWORDS, TYPES} from "../src/game/showdown/cards.js";
import {BOUNTIES, RIVALS} from "../src/game/showdown/progress.js";
import {deckAfter, TRAIL} from "../src/game/showdown/trail.js";
import {ATTACK_MOVES} from "../src/ui/showdown-3d/attack-gallery-data.js";
import {attackExample} from "../src/ui/showdown-3d/attack-preview.js";
import {presentationBeats} from "../src/ui/showdown-3d/event-positions.js";
import {measureRoster} from "./showdown-silhouettes.mjs";

const draftSchema = "showdown-update/2";
let roster;
const silhouettes = () => (roster ??= measureRoster());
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

function reviewSilhouette(value, reference) {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Character changes need a silhouette plan.");
  const compare = [...new Set(requireList(value.compare, "Silhouette competitors"))];
  if (compare.length !== 2 || compare.some(id => !Object.hasOwn(TYPES, id) || TYPES[id].kind !== "troop")) {
    throw new Error("Compare against two distinct current troops.");
  }
  if (TYPES[reference]?.kind === "troop" && !compare.includes(reference)) {
    throw new Error("Include the proposal's referenced troop in its silhouette comparison.");
  }
  return {compare, cue: requireText(value.cue, "Silhouette cue"),
    phoneCheck: requireText(value.phoneCheck, "Phone silhouette check")};
}

// Optional on attack changes: names the live card and gallery mode whose current presentation the review saw.
function reviewPresentation(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Attack presentation must be an object.");
  const card = requireText(value.card, "Presentation card");
  const mode = requireText(value.mode, "Presentation mode");
  if (!Object.hasOwn(TYPES, card)) throw new Error("Unknown presentation card: " + card);
  if (!attackExample(card, mode)) throw new Error("No gallery preview " + mode + " for " + card + ".");
  return {card, mode, cue: requireText(value.cue, "Presentation cue"),
    contact: requireText(value.contact, "Presentation contact change")};
}

// The shipped gallery fixture for one card and mode, turned into display beats by the shipped presenter:
// each beat's kind, duration, contact time, source, targets, receivers and the orbs before and at contact.
function presentationEvidence({card, mode}) {
  const example = attackExample(card, mode);
  return {card, mode, summary: example.summary, beats: presentationBeats(example.trace)};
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
  const schema = proposal?.schema;
  if (schema !== undefined && schema !== draftSchema) throw new Error("Unknown proposal schema: " + schema);
  const id = requireText(proposal?.id, "id");
  if (!/^[a-z][a-z0-9-]*$/.test(id)) throw new Error("id must be a lowercase slug.");
  const title = requireText(proposal.title, "title");
  const changes = requireList(proposal.changes, "changes").map((change) => {
    const {kind, reference} = change ?? {};
    if (typeof kind !== "string" || !Object.hasOwn(references, kind)) throw new Error("Unknown proposal kind: " + kind);
    if (typeof reference !== "string" || !Object.hasOwn(references[kind], reference)) {
      throw new Error("Unknown " + kind + " reference: " + reference);
    }
    const needsSilhouette = schema === draftSchema && (kind === "outlaw" || (kind === "card" && TYPES[reference].kind === "troop"));
    const silhouette = needsSilhouette || change.silhouette !== undefined
      ? reviewSilhouette(change.silhouette, reference) : undefined;
    if (change.presentation !== undefined && kind !== "attack") throw new Error("Only attack changes bind a presentation.");
    const presentation = change.presentation !== undefined ? reviewPresentation(change.presentation) : undefined;
    return {kind, title: requireText(change.title, "Change title"), idea: requireText(change.idea, "Change idea"),
      reference: {id: reference, label: references[kind][reference]}, ...(silhouette && {silhouette}),
      ...(presentation && {presentation})};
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
    'Return {"schema":"showdown-update/2","id":"slug","title":"...","changes":[{"kind":"region|outlaw|card|attack","title":"...","idea":"...","reference":"existing-id"}],"impacts":[{"direction":"may-gain|may-lose|uncertain","cards":["existing-card-id"],"reason":"...","check":"..."}],"replayChecks":["..."]}.',
    'For an outlaw or a troop card include "silhouette":{"compare":["current-troop-id","other-troop-id"],"cue":"The distinctive outer shape or gap","phoneCheck":"What a person must see in solid black at phone board scale"} in the change. For a troop card, include its reference in compare. Pick actual near neighbors. Propose one clear shape from the existing art direction and do not claim the new shape has been rendered.',
    "Explain a plausible drawback, the decks or cards with counterplay, and how to check each hypothesis.",
    "Where rules could change the meta, compare both opening seats and name the matchup that could get worse.",
    "For an attack proposal, require replay checks for telegraph, impact timing, orb changes and fallback.",
    'An attack change may add "presentation":{"card":"current-card-id","mode":"gallery-mode","cue":"The readable cue before contact","contact":"The expected orb change at contact"} naming the live card and gallery mode to compare against.',
    "Separate observed facts from hypotheses. Keep the draft under 450 words.",
    "Current references by proposal kind:",
    ...Object.entries(references).map(([kind, values]) => kind + ": " + Object.keys(values).join(", ")),
    "Current keyword rules:",
    ...Object.entries(KEYWORDS).map(([id, [, rule]]) => id + ": " + rule),
    "Current card rules:",
    ...Object.entries(TYPES).map(([id, {side, kind, keys, effect, tag}]) =>
      [id, side, kind, tag, keys?.join(", "), EFFECTS[effect]?.text].filter(Boolean).join(" | ")),
    "Nearest current silhouettes at phone board scale (shape overlap in percent, larger means closer):",
    ...silhouettes().map(({id, nearest}) => id + ": " + nearest.phone.map(({id, overlap}) => id + " " + overlap + "%").join(", ")),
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
  const characterChanges = reviewed.changes.filter(change => change.silhouette);
  const bound = reviewed.changes.filter(change => change.presentation);
  if (bound.length) {
    lines.push("", "## Bound attack presentation", "",
      "The approval digest covers the shipped gallery fixture's beat timing, targets and contact orbs for each card and mode below. A change to any of them makes an earlier decision stale. Rendered pixels still need a human review.");
    for (const {title, presentation} of bound) {
      const beats = presentationEvidence(presentation).beats
        .map(({kind, contact, duration, targets}) => kind + " contact " + contact + "/" + duration + " ms on " +
          targets.map(({side, slot, at}) => side + " " + (at ?? "slot " + slot)).join(", "));
      lines.push("- **" + title + "** against " + TYPES[presentation.card].name + " (" + presentation.mode + "). Cue: " +
        presentation.cue + " At contact: " + presentation.contact + " Current beats: " + beats.join("; ") + ".");
    }
  }
  if (characterChanges.length) {
    lines.push("", "## Planned silhouette checks", "",
      "Render the implemented troop in solid black alongside both comparisons at desktop and phone board scale. A developer checks the planned feature before shipping.");
    for (const {title, silhouette: {compare, cue, phoneCheck}} of characterChanges) {
      lines.push("- **" + title + "** against " + compare.map(id => TYPES[id].name).join(" and ") +
        ". " + cue + " Phone check: " + phoneCheck);
    }
  }
  return lines.join("\n");
}

const shipped = {
  region: Object.fromEntries(TRAIL.map((entry) => [entry.id, entry])),
  outlaw: Object.fromEntries(BOUNTIES.map((entry) => [entry.id, entry])),
  card: TYPES,
  attack: Object.fromEntries(ATTACK_MOVES.map((entry) => [entry.id, entry])),
};

function canonical(value) {
  if (Array.isArray(value)) return "[" + value.map((item) => canonical(item ?? null)).join(",") + "]";
  if (value && typeof value === "object") {
    return "{" + Object.keys(value).sort().filter((key) => value[key] !== undefined && typeof value[key] !== "function")
      .map((key) => JSON.stringify(key) + ":" + canonical(value[key])).join(",") + "}";
  }
  return JSON.stringify(value);
}

const sha256 = (value) => createHash("sha256").update(canonical(value)).digest("hex");

// Approval fingerprints: the validated proposal, and only the shipped data it references or exposes.
function fingerprints(reviewed) {
  const proposal = {id: reviewed.id, title: reviewed.title, replayChecks: reviewed.replayChecks,
    changes: reviewed.changes.map(({kind, title, idea, reference, silhouette, presentation}) =>
      ({kind, title, idea, reference: reference.id, ...(silhouette && {silhouette}), ...(presentation && {presentation})})),
    impacts: reviewed.impacts};
  const cardIds = [...new Set([...reviewed.affectedCards.map(({id}) => id),
    ...reviewed.changes.filter(({kind}) => kind === "card").map(({reference}) => reference.id)])].sort();
  const snapshot = {
    references: reviewed.changes.map(({kind, reference}) => ({kind, id: reference.id, data: shipped[kind][reference.id]})),
    cards: cardIds.map((id) => {
      const {keys = []} = TYPES[id];
      return {card: TYPES[id], ...exposure(id), keywordRules: Object.fromEntries(keys.map((key) => [key, KEYWORDS[key]]))};
    }),
  };
  const comparisonIds = new Set(reviewed.changes.flatMap(change => change.silhouette?.compare ?? []));
  if (comparisonIds.size) {
    snapshot.silhouettes = silhouettes().filter(({id}) => comparisonIds.has(id)).map(({id, masks}) => ({id, masks}));
  }
  const proposalSha256 = sha256(proposal);
  const snapshotSha256 = sha256(snapshot);
  const bound = reviewed.changes.filter(({presentation}) => presentation);
  // Drafts without a bound presentation keep the original four fields and digest.
  if (!bound.length) {
    return {proposalId: reviewed.id, proposalSha256, snapshotSha256,
      approvalDigest: sha256({proposalSha256, snapshotSha256})};
  }
  const presentationSha256 = sha256(bound.map(({presentation}) => presentationEvidence(presentation)));
  return {proposalId: reviewed.id, proposalSha256, snapshotSha256, presentationSha256,
    approvalDigest: sha256({proposalSha256, snapshotSha256, presentationSha256})};
}

function checkApproval(reviewed, record) {
  const current = fingerprints(reviewed);
  const problems = [];
  if (!record || typeof record !== "object" || Array.isArray(record)) throw new Error("Decision record must be a JSON object.");
  if (record.decision !== "approved") problems.push("Decision is " + JSON.stringify(record.decision ?? null) + ", not \"approved\".");
  if (typeof record.reviewer !== "string" || !record.reviewer.trim()) problems.push("Decision record names no reviewer.");
  for (const key of ["proposalId", "proposalSha256", "snapshotSha256", "presentationSha256", "approvalDigest"]) {
    if (key === "presentationSha256" && current[key] === undefined && record[key] === undefined) continue;
    if (record[key] !== current[key]) {
      problems.push(key + " mismatch" + (key === "snapshotSha256" ? " (shipped reference, card or deck data changed)" :
        key === "proposalSha256" ? " (draft changed since review)" :
        key === "presentationSha256" ? " (bound attack timing, targets or contact orbs changed)" : "") + ".");
    }
  }
  return {approved: problems.length === 0, deployPermission: false, current, problems};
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
  const arity = command === "check-approval" ? 1 : 0;
  if (rest.length !== arity || !input || !["brief", "review", "report", "digest", "check-approval"].includes(command)) {
    throw new Error("Usage: node scripts/review-showdown-update.mjs brief <request> | review <proposal.json|draft.jsonl> | report <proposal.json|draft.jsonl>" +
      " | digest <proposal.json|draft.jsonl> | check-approval <proposal.json|draft.jsonl> <decision.json>");
  }
  if (command === "brief") {
    console.log(prompt(input));
  } else if (command === "digest") {
    console.log(JSON.stringify(fingerprints(review(readProposal(input))), null, 2));
  } else if (command === "check-approval") {
    const result = checkApproval(review(readProposal(input)), JSON.parse(readFileSync(rest[0], "utf8")));
    console.log(JSON.stringify(result, null, 2));
    if (!result.approved) process.exitCode = 2;
  } else {
    const reviewed = review(readProposal(input));
    console.log(command === "report" ? report(reviewed) : JSON.stringify(reviewed, null, 2));
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
