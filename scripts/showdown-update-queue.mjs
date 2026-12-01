// Developer-only review queue for saved Showdown update drafts.
// Every proposal check runs scripts/review-showdown-update.mjs in a bounded subprocess,
// so the proposal schema, fingerprints and approval rules stay in one place.
// The queue reads files and prints a summary. It does not publish, deploy, schedule or run duels.
import {spawnSync} from "node:child_process";
import {createHash} from "node:crypto";
import {readdirSync, readFileSync, statSync, writeFileSync} from "node:fs";
import {extname, join, relative, resolve} from "node:path";
import {fileURLToPath} from "node:url";

const reviewer = fileURLToPath(new URL("./review-showdown-update.mjs", import.meta.url));
const maxDrafts = 25;
const maxBytes = 256 * 1024;
const timeoutMs = 30_000;
const usage = "Usage: node scripts/showdown-update-queue.mjs <proposal-dir|proposal.json|draft.jsonl>... " +
  "[--decisions <dir>] [--format json|md] [--out <file>]\n" +
  "Decision records are *.decision.json files in a proposal directory or in --decisions <dir>, matched by proposalId.";

const display = (path) => relative(process.cwd(), path) || ".";
const isDecision = (path) => path.endsWith(".decision.json");
const isDraft = (path) => !isDecision(path) && [".json", ".jsonl"].includes(extname(path));

function listDir(dir) {
  return readdirSync(dir, {withFileTypes: true}).filter((entry) => entry.isFile())
    .map((entry) => join(dir, entry.name)).sort();
}

function parseArgs(argv) {
  const options = {inputs: [], decisionDirs: [], format: "json", out: undefined};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--decisions" || arg === "--format" || arg === "--out") {
      const value = argv[++i];
      if (!value) throw new Error(arg + " needs a value.\n" + usage);
      if (arg === "--decisions") options.decisionDirs.push(resolve(value));
      else if (arg === "--format") options.format = value;
      else options.out = resolve(value);
    } else if (arg.startsWith("--")) {
      throw new Error("Unknown option " + arg + ".\n" + usage);
    } else {
      options.inputs.push(resolve(arg));
    }
  }
  if (!options.inputs.length) throw new Error(usage);
  if (!["json", "md"].includes(options.format)) throw new Error("--format must be json or md.");
  return options;
}

function collect({inputs, decisionDirs}) {
  const drafts = [];
  const decisions = [];
  for (const input of inputs) {
    if (statSync(input).isDirectory()) {
      for (const path of listDir(input)) {
        if (isDecision(path)) decisions.push(path);
        else if (isDraft(path)) drafts.push(path);
      }
    } else if (isDecision(input)) {
      decisions.push(input);
    } else {
      drafts.push(input);
    }
  }
  for (const dir of decisionDirs) decisions.push(...listDir(dir).filter((path) => extname(path) === ".json"));
  const unique = (paths) => [...new Set(paths)];
  const queue = unique(drafts);
  if (queue.length > maxDrafts) throw new Error("Queue holds at most " + maxDrafts + " drafts; got " + queue.length + ".");
  return {drafts: queue, decisions: unique(decisions)};
}

function runReviewer(args) {
  const result = spawnSync(process.execPath, [reviewer, ...args], {
    encoding: "utf8", timeout: timeoutMs, maxBuffer: 4 * 1024 * 1024, stdio: ["ignore", "pipe", "pipe"],
  });
  if (result.error) return {status: null, stdout: "", stderr: result.error.message};
  return {status: result.status, stdout: result.stdout, stderr: result.stderr.trim()};
}

function parseJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

function fileSha256(path) {
  return createHash("sha256").update(readFileSync(path)).digest("hex");
}

// Decisions are matched only by their own proposalId; unreadable records are reported, never guessed.
function readDecisions(paths) {
  const byId = new Map();
  const unmatched = [];
  for (const path of paths) {
    const size = statSync(path).size;
    const record = size <= maxBytes ? parseJson(readFileSync(path, "utf8")) : undefined;
    const id = record && typeof record === "object" && !Array.isArray(record) ? record.proposalId : undefined;
    if (typeof id !== "string" || !id) {
      unmatched.push({path: display(path), problem: "Not a JSON object with a proposalId."});
      continue;
    }
    byId.set(id, [...(byId.get(id) ?? []), path]);
  }
  return {byId, unmatched};
}

function invalid(path, problem, canHash = true) {
  return {draft: display(path), id: null, state: "invalid", fileSha256: canHash ? fileSha256(path) : null, problems: [problem],
    next: "Fix or redraft the proposal, then rerun: node scripts/review-showdown-update.mjs review " + display(path)};
}

function queueItem(path, decisions) {
  const file = statSync(path);
  if (!file.isFile() || file.size > maxBytes) return invalid(path, "Expected a draft file under " + maxBytes + " bytes.", false);
  const reviewed = runReviewer(["review", path]);
  if (reviewed.status !== 0) return invalid(path, reviewed.stderr || "Reviewer exited " + reviewed.status + ".");
  const draft = parseJson(reviewed.stdout);
  const digest = runReviewer(["digest", path]);
  const fingerprint = digest.status === 0 ? parseJson(digest.stdout) : undefined;
  if (!draft || !fingerprint) return invalid(path, digest.stderr || "Reviewer output was not JSON.");

  const item = {
    draft: display(path),
    id: draft.id,
    title: draft.title,
    kinds: [...new Set(draft.changes.map(({kind}) => kind))],
    changes: draft.changes.map(({kind, title, reference}) => ({kind, title, reference: reference.id})),
    affectedCards: draft.affectedCards.map(({id, name, side, kind}) => ({id, name, side, kind})),
    silhouetteChecks: draft.changes.filter(({silhouette}) => silhouette).map(({title, silhouette}) =>
      ({change: title, compare: silhouette.compare, cue: silhouette.cue, phoneCheck: silhouette.phoneCheck})),
    replayChecks: draft.replayChecks,
    presentationChecks: draft.changes.filter(({presentation}) => presentation).map(({title, presentation}) =>
      ({change: title, ...presentation})),
    fingerprint,
    fileSha256: fileSha256(path),
  };
  const records = decisions.get(draft.id) ?? [];
  if (records.length === 0) {
    return {...item, state: "awaiting decision", decision: null, problems: [],
      next: "Review with: node scripts/review-showdown-update.mjs report " + item.draft +
        ". Then save every digest field plus reviewer and decision as " + draft.id + ".decision.json."};
  }
  if (records.length > 1) {
    return {...item, state: "invalid", decision: records.map(display),
      problems: ["More than one decision record names " + draft.id + "."], next: "Keep one decision record."};
  }
  const [record] = records;
  const checked = runReviewer(["check-approval", path, record]);
  const result = checked.status === 0 || checked.status === 2 ? parseJson(checked.stdout) : undefined;
  if (!result) {
    return {...item, state: "invalid", decision: display(record), problems: [checked.stderr || "Approval check failed."],
      next: "Fix the decision record " + display(record) + "."};
  }
  const mismatched = result.problems.filter((problem) => problem.includes("mismatch"));
  const state = result.approved ? "matching approval" : mismatched.length ? "stale" : "awaiting decision";
  const next = {
    "matching approval": "Approved for the targeted checks above. This queue grants no deploy or publish permission.",
    stale: "The draft or its shipped data changed since the decision. Re-review and record a new decision.",
    "awaiting decision": "The decision record matches this draft but is not an approval. Record \"decision\": \"approved\" with a reviewer, or leave it parked.",
  }[state];
  return {...item, state, decision: display(record), problems: result.problems, deployPermission: false, next};
}

function markdown(queue) {
  const lines = ["# Showdown update review queue", "", "Developer-only. Zero bot duels run. No publish, deploy or schedule.", ""];
  for (const item of queue.items) {
    lines.push("## " + (item.title ?? item.draft), "", "- Draft: `" + item.draft + "`", "- State: **" + item.state + "**");
    if (item.id) {
      lines.push("- ID: `" + item.id + "`", "- Kinds: " + item.kinds.join(", "),
        "- Affected cards: " + item.affectedCards.map(({id}) => id).join(", "),
        "- Approval digest: `" + item.fingerprint.approvalDigest + "`");
    }
    lines.push("- File SHA-256: `" + item.fileSha256 + "`");
    for (const check of item.silhouetteChecks ?? []) {
      lines.push("- Silhouette: " + check.change + " vs " + check.compare.join(", ") + ". " + check.phoneCheck);
    }
    for (const check of item.replayChecks ?? []) lines.push("- Replay: " + check);
    for (const check of item.presentationChecks ?? []) {
      lines.push("- Bound presentation: " + check.change + " against `" + check.card + "` (" + check.mode + "). " + check.contact);
    }
    if (item.fingerprint?.presentationSha256) lines.push("- Presentation digest: `" + item.fingerprint.presentationSha256 + "`");
    for (const problem of item.problems) lines.push("- Problem: " + problem);
    lines.push("- Next: " + item.next, "");
  }
  for (const {path, problem} of queue.unmatchedDecisions) lines.push("- Unmatched decision `" + path + "`: " + problem);
  return lines.join("\n") + "\n";
}

try {
  const options = parseArgs(process.argv.slice(2));
  const {drafts, decisions} = collect(options);
  if ([...drafts, ...decisions].includes(options.out)) throw new Error("The output path names a draft or decision.");
  const {byId, unmatched} = readDecisions(decisions);
  const items = drafts.map((path) => queueItem(path, byId));
  const ids = new Set(items.map(({id}) => id));
  for (const [id, paths] of byId) {
    if (!ids.has(id)) unmatched.push(...paths.map((path) => ({path: display(path), problem: "No queued draft has id " + id + "."})));
  }
  const counts = Object.fromEntries(["awaiting decision", "matching approval", "stale", "invalid"]
    .map((state) => [state, items.filter((item) => item.state === state).length]));
  const queue = {schema: "showdown-update-queue/1", botDuelsRun: 0, deployPermission: false, counts, items,
    unmatchedDecisions: unmatched};
  const text = options.format === "md" ? markdown(queue) : JSON.stringify(queue, null, 2) + "\n";
  if (options.out) writeFileSync(options.out, text);
  else process.stdout.write(text);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
