// Acceptance check for a Kiro showdown-update/2 character proposal once a candidate troop model exists.
// It measures the implemented candidate with scripts/showdown-silhouettes.mjs at the default desktop and
// phone board masks and compares it with the two existing troops named in the reviewed silhouette plan.
// Mechanical failures: invalid proposal, ambiguous or plan-less change, missing or non-troop IDs, a candidate
// that is one of its own comparisons, and exact duplicate masks against any registered troop. Overlap is
// reported as information only. Passing grants no aesthetic approval and no release permission.
//
//   node scripts/check-showdown-proposal-silhouettes.mjs --proposal <proposal.json|draft.jsonl> --candidate <troop-id>
//     [--change <index>] [--out <directory>]
//
// Exit 0: mechanical checks passed. Exit 2: a check failed (evidence still written). Exit 1: usage or runtime error.
import {createHash} from "node:crypto";
import {execFileSync, spawnSync} from "node:child_process";
import {mkdirSync, readFileSync, statSync, writeFileSync} from "node:fs";
import {dirname, join, relative, resolve} from "node:path";
import {parseArgs} from "node:util";
import {fileURLToPath} from "node:url";
import {TYPES} from "../src/game/showdown/cards.js";
import {escape, graphic, measureRoster, overlap} from "./showdown-silhouettes.mjs";

const SCHEMA = "showdown-proposal-silhouettes/1";
const VIEWS = ["desktop", "phone"];
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const reviewer = join(root, "scripts/review-showdown-update.mjs");
const inputs = ["scripts/check-showdown-proposal-silhouettes.mjs", "scripts/showdown-silhouettes.mjs",
  "scripts/review-showdown-update.mjs", "src/ui/showdown-3d/card-models.js", "src/ui/showdown-3d/table-camera.js",
  "src/game/showdown/cards.js"];

function canonical(value) {
  if (Array.isArray(value)) return "[" + value.map(item => canonical(item ?? null)).join(",") + "]";
  if (value && typeof value === "object") {
    return "{" + Object.keys(value).sort().filter(key => value[key] !== undefined)
      .map(key => JSON.stringify(key) + ":" + canonical(value[key])).join(",") + "}";
  }
  return JSON.stringify(value);
}
const sha256 = data => createHash("sha256").update(data).digest("hex");
const hashValue = value => sha256(canonical(value));
const maskHashes = masks => Object.fromEntries(VIEWS.map(view => [view, sha256(masks[view].join("\n"))]));

function git() {
  const run = args => execFileSync("git", args, {cwd: root, encoding: "utf8"});
  try {
    const status = run(["status", "--porcelain=v1", "--untracked-files=all"]).split("\n").filter(Boolean);
    const dirtyPaths = status.map(line => line.slice(3));
    return {commit: run(["rev-parse", "HEAD"]).trim(), dirty: status.length > 0, dirtyPaths,
      dirtyInputs: inputs.filter(path => dirtyPaths.includes(path))};
  } catch (error) {
    return {commit: null, dirty: null, error: "git unavailable: " + error.message.split("\n")[0]};
  }
}

// The shipped reviewer validates the plan and computes its approval digest; it runs its CLI on import, so spawn it.
function reviewerCall(command, proposalPath) {
  const result = spawnSync(process.execPath, [reviewer, command, proposalPath], {cwd: root, encoding: "utf8", timeout: 30_000});
  if (result.status !== 0) return {ok: false, error: (result.stderr || result.stdout || result.error?.message || "").trim() || "exit " + result.status};
  return {ok: true, value: JSON.parse(result.stdout)};
}

export function evaluate({reviewed, digest, roster, candidate, changeIndex}) {
  const failures = [];
  if (!digest?.approvalDigest) failures.push("The reviewer did not produce an approval digest.");
  const byId = new Map(roster.map(troop => [troop.id, troop]));
  const planned = reviewed.changes.map((change, index) => ({index, change})).filter(({change}) => change.silhouette);
  let selected = null;
  if (changeIndex !== undefined) {
    const entry = planned.find(({index}) => index === changeIndex);
    if (!entry) failures.push(`change ${changeIndex} has no reviewed silhouette plan (planned changes: ${planned.map(({index}) => index).join(", ") || "none"})`);
    else selected = entry;
  } else if (planned.length === 1) selected = planned[0];
  else failures.push(planned.length ? `proposal has ${planned.length} silhouette plans; pass --change <index> (${planned.map(({index}) => index).join(", ")})`
    : "proposal has no change with a silhouette plan");

  if (!Object.hasOwn(TYPES, candidate)) failures.push(`candidate ${JSON.stringify(candidate)} is not a registered card id`);
  else if (TYPES[candidate].kind !== "troop") failures.push(`candidate ${candidate} is a ${TYPES[candidate].kind}, not a troop`);
  else if (!byId.has(candidate)) failures.push(`candidate ${candidate} has no measured board model`);
  const target = byId.get(candidate);

  const compare = selected?.change.silhouette.compare ?? [];
  for (const id of compare) if (!byId.has(id)) failures.push(`comparison ${id} is missing from the measured roster`);
  if (compare.includes(candidate)) failures.push(`candidate ${candidate} is one of its own planned comparisons, so it is not a distinct new character`);

  const comparisons = compare.filter(id => byId.has(id)).map(id => {
    const other = byId.get(id);
    return {id, name: other.name, side: other.side, maskSha256: maskHashes(other.masks),
      ...(target && {overlapPercent: Object.fromEntries(VIEWS.map(view => [view, overlap(target.masks[view], other.masks[view])]))})};
  });

  const duplicates = [];
  if (target) {
    for (const other of roster) {
      if (other.id === target.id) continue;
      for (const view of VIEWS) if (other.masks[view].join("\n") === target.masks[view].join("\n")) duplicates.push({id: other.id, view});
    }
  }
  for (const {id, view} of duplicates) failures.push(`candidate ${view} mask exactly duplicates ${id}`);

  const candidateRecord = target && {id: target.id, name: target.name, side: target.side, maskSha256: maskHashes(target.masks),
    measuredNearest: target.nearest,
    plannedAreMeasuredNearest: Object.fromEntries(VIEWS.map(view => [view, compare.map(id => target.nearest[view].some(n => n.id === id))]))};

  return {
    mechanical: failures.length ? "failed" : "passed",
    failures,
    change: selected && {index: selected.index, kind: selected.change.kind, title: selected.change.title,
      reference: selected.change.reference.id, silhouette: selected.change.silhouette,
      planSha256: hashValue(selected.change.silhouette)},
    reviewerDigest: digest,
    candidate: candidateRecord ?? {id: candidate},
    comparisons,
    duplicates,
    information: "Overlap divides shared black pixels by black pixels in either mask. It is information only and sets no threshold.",
    approval: {aesthetic: "pending human visual review in solid black and in an actual replay", release: false},
    masks: target ? {[target.id]: target.masks, ...Object.fromEntries(comparisons.map(({id}) => [id, byId.get(id).masks]))} : {},
  };
}

function contact(result) {
  const {candidate, comparisons, change, masks, mechanical, failures, git: version} = result;
  const rows = [candidate, ...comparisons].filter(row => masks[row.id]).map((row, i) => {
    const info = i === 0 ? "Candidate" : `Planned comparison · overlap desktop ${row.overlapPercent?.desktop ?? "–"}%, phone ${row.overlapPercent?.phone ?? "–"}%`;
    return `<tr><th scope="row">${escape(row.name)}<br><small>${escape(row.id)}</small></th>${VIEWS.map(view => `<td>${graphic(masks[row.id][view], `${row.name}, ${view}`)}</td>`).join("")}<td>${escape(info)}</td></tr>`;
  });
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Proposal silhouette check: ${escape(candidate.id)}</title>
<style>:root{font:16px system-ui;color:#eee6d7;background:#141a23}body{margin:0;padding:24px}main{max-width:1100px;margin:auto;overflow-x:auto}h1{font:700 30px Georgia;margin:0 0 8px}p{color:#c7c0b4}table{border-collapse:collapse}th,td{padding:8px 10px;text-align:left;border-bottom:1px solid #30394a}td svg{background:#e3e0d6;shape-rendering:crispEdges}strong{color:#ffe1aa}</style>
<main><h1>Proposal silhouette check</h1>
<p><strong>Mechanical checks ${escape(mechanical)}.</strong> ${failures.map(escape).join(" ")} Visual review is pending.</p>
${change ? `<p><strong>${escape(change.title)}</strong> (change ${change.index}). Cue: ${escape(change.silhouette.cue)} Phone check: ${escape(change.silhouette.phoneCheck)}</p>` : ""}
<p>Commit ${escape(version.commit)} · dirty ${escape(version.dirty)} · default battle camera, upright stance, solid black.</p>
<table><thead><tr><th>Troop</th><th>Desktop</th><th>Phone</th><th>Note</th></tr></thead><tbody>${rows.join("")}</tbody></table></main></html>
`;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const {values} = parseArgs({options: {proposal: {type: "string"}, candidate: {type: "string"}, change: {type: "string"}, out: {type: "string"}}});
    if (!values.proposal || !/^[a-z][a-z0-9-]*$/.test(values.candidate ?? "") ||
        (values.change !== undefined && !/^\d+$/.test(values.change))) {
      throw new Error("Usage: node scripts/check-showdown-proposal-silhouettes.mjs --proposal <proposal.json|draft.jsonl> --candidate <troop-id> [--change <index>] [--out <directory>]");
    }
    const proposalPath = resolve(values.proposal);
    const file = statSync(proposalPath);
    if (!file.isFile() || file.size > 1024 * 1024) throw new Error("Expected a proposal file under 1 MiB.");
    const proposalBytes = readFileSync(proposalPath);
    const version = git();
    if (!version.commit) throw new Error(version.error);
    const reviewed = reviewerCall("review", proposalPath);
    let result;
    if (!reviewed.ok) {
      result = {mechanical: "failed", failures: ["shipped reviewer rejected the proposal: " + reviewed.error], candidate: {id: values.candidate},
        comparisons: [], duplicates: [], approval: {aesthetic: "pending", release: false}, masks: {}};
    } else {
      const digest = reviewerCall("digest", proposalPath);
      result = evaluate({reviewed: reviewed.value, digest: digest.ok ? digest.value : {error: digest.error},
        roster: measureRoster(), candidate: values.candidate, changeIndex: values.change === undefined ? undefined : Number(values.change)});
    }
    const pinned = {schema: SCHEMA, git: version,
      proposal: {path: relative(root, proposalPath), sha256: sha256(proposalBytes), id: reviewed.value?.id ?? null},
      inputs: Object.fromEntries(inputs.map(path => [path, sha256(readFileSync(join(root, path)))])),
      views: VIEWS, ...result};
    pinned.evidenceSha256 = hashValue({...pinned, evidenceSha256: undefined});
    const out = resolve(values.out ?? join(root, ".artifacts/showdown-proposal-silhouettes", `${pinned.proposal.id ?? "invalid"}--${values.candidate}`));
    mkdirSync(out, {recursive: true});
    writeFileSync(join(out, "result.json"), JSON.stringify(pinned, null, 2) + "\n");
    writeFileSync(join(out, "contact.html"), contact(pinned));
    const overlaps = pinned.comparisons.map(c => `${c.id} desktop ${c.overlapPercent?.desktop ?? "–"}% phone ${c.overlapPercent?.phone ?? "–"}%`).join("; ");
    console.log(`${pinned.mechanical === "passed" ? "PASS" : "FAIL"} ${values.candidate} (commit ${version.commit?.slice(0, 12)}, dirty ${version.dirty})`);
    for (const failure of pinned.failures) console.log("  failed: " + failure);
    if (overlaps) console.log("  overlap (information only): " + overlaps);
    console.log("  aesthetic review pending; release not approved. Evidence: " + relative(root, out));
    if (pinned.mechanical !== "passed") process.exitCode = 2;
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
