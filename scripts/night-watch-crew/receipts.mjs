// KNA-05 / KNA-06: work order, worker receipts and the conductor's receipt check for the Night Watch
// Crew selective-retry trial. No browser here: this module only reads files and asks git.
//
// A work order pins the case and the two intended commits. A worker receipt records the commit it
// actually played, the order digest and worker digest it ran under, and its observation. The check
// reads receipts as data: valid ones are retained byte for byte, stale ones are listed for rerun.
import {createHash} from "node:crypto";
import {execFileSync} from "node:child_process";
import {readFileSync} from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";

export const ORDER_SCHEMA = "night-watch-crew-order/1";
export const RECEIPT_SCHEMA = "night-watch-crew-receipt/1";
export const ITEMS = ["baseline", "candidate"];
// Files whose blobs a receipt records at the commit it played. The check recomputes them with git.
export const SOURCE_PATHS = ["src/ui/showdown-screen.js", "src/match/showdown-practice.js", "src/app.js"];
const here = path.dirname(fileURLToPath(import.meta.url));
export const WORKER_FILES = ["receipts.mjs", "probe.mjs", "night-watch-crew.mjs"].map((f) => path.join(here, f));
const SHA = /^[0-9a-f]{40}$/;

export const sha256 = (data) => createHash("sha256").update(data).digest("hex");

// Key-sorted JSON, so a digest does not depend on how a file was formatted.
export function canonical(value) {
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  if (value && typeof value === "object") return `{${Object.keys(value).sort().map((k) => `${JSON.stringify(k)}:${canonical(value[k])}`).join(",")}}`;
  return JSON.stringify(value);
}

export function git(repo, args) {
  return execFileSync("git", ["-C", repo, ...args], {encoding: "utf8", stdio: ["ignore", "pipe", "pipe"]}).trim();
}

export function resolveCommit(repo, ref) {
  const out = git(repo, ["rev-parse", "--verify", "--end-of-options", `${ref}^{commit}`]);
  if (!SHA.test(out)) throw new Error(`${ref} is not a commit in ${repo}`);
  return out;
}

export function blobAt(repo, commit, file) {
  try { return git(repo, ["rev-parse", "--verify", "--quiet", `${commit}:${file}`]) || null; } catch { return null; }
}

export const sourcesAt = (repo, commit) => Object.fromEntries(SOURCE_PATHS.map((f) => [f, blobAt(repo, commit, f)]));

export function workerDigest(files = WORKER_FILES) {
  return sha256(files.map((f) => `${path.basename(f)}\0${sha256(readFileSync(f))}\n`).join(""));
}

export function loadOrder(file) {
  const order = JSON.parse(readFileSync(file, "utf8"));
  const problems = [];
  if (order.schema !== ORDER_SCHEMA) problems.push(`schema is not ${ORDER_SCHEMA}`);
  if (!order.case?.id || !order.case?.route) problems.push("case.id and case.route are required");
  for (const item of ITEMS) if (!SHA.test(order.items?.[item]?.commit ?? "")) problems.push(`items.${item}.commit must be a full SHA`);
  if (order.items?.baseline?.commit === order.items?.candidate?.commit) problems.push("baseline and candidate must differ");
  if (problems.length) throw new Error(`Invalid work order ${file}: ${problems.join("; ")}`);
  return {order, digest: sha256(canonical(order))};
}

// One receipt against the order. Verdicts: valid, stale (rerun this item), rejected (receipt disagrees
// with git about its own commit), malformed (unreadable). Reasons are plain sentences for the ledger.
export function checkReceipt(receipt, {order, digest}, {repo, worker = workerDigest()} = {}) {
  if (!receipt || receipt.schema !== RECEIPT_SCHEMA || !ITEMS.includes(receipt.item) || !SHA.test(receipt.commit ?? "")
      || typeof receipt.observation !== "object" || receipt.observation === null) {
    return {verdict: "malformed", reasons: ["not a complete night-watch-crew-receipt/1 for a known item"]};
  }
  const observation = receipt.observation;
  if (!observation.error && (typeof observation.repeatsTurnAnnouncement !== "boolean"
      || !Number.isSafeInteger(observation.statusMutations) || observation.statusMutations < 0
      || typeof observation.statusBefore !== "string" || typeof observation.statusAfter !== "string"
      || typeof observation.cancelHiddenAfter !== "boolean" || typeof observation.promptAfter !== "string")) {
    return {verdict: "malformed", reasons: ["the receipt is missing its measured cancel interaction"]};
  }
  const intended = order.items[receipt.item].commit;
  const stale = [];
  if (receipt.commit !== intended) stale.push(`played ${receipt.commit.slice(0, 12)}, the order names ${intended.slice(0, 12)}`);
  if (receipt.order?.sha256 !== digest) stale.push("recorded under a different work order");
  if (receipt.case !== order.case.id) stale.push(`case ${receipt.case} is not ${order.case.id}`);
  if (receipt.worker?.sha256 !== worker) stale.push("recorded by a different worker version");
  if (repo) {
    const actual = sourcesAt(repo, receipt.commit);
    const wrong = SOURCE_PATHS.filter((f) => receipt.sources?.[f] !== actual[f]);
    if (wrong.length) return {verdict: "rejected", reasons: [`recorded sources disagree with git at ${receipt.commit.slice(0, 12)}: ${wrong.join(", ")}`]};
  }
  if (receipt.observation.error) stale.push(`worker failed: ${receipt.observation.error}`);
  return stale.length ? {verdict: "stale", reasons: stale} : {verdict: "valid", reasons: []};
}

// The conductor's decision over one receipt per item (missing = stale). `rerun` names only the items
// that need a new worker; valid receipts are retained as they are.
export function checkReceipts(receiptsByItem, loaded, options) {
  const items = {};
  for (const item of ITEMS) {
    const entry = receiptsByItem[item];
    if (!entry) { items[item] = {verdict: "stale", reasons: ["no receipt"], sha256: null}; continue; }
    let receipt = null;
    try { receipt = JSON.parse(entry.bytes); } catch { /* malformed below */ }
    const result = checkReceipt(receipt, loaded, options);
    if (result.verdict !== "malformed" && receipt.item !== item) {
      items[item] = {verdict: "stale", reasons: [`receipt is for ${receipt.item}`], sha256: sha256(entry.bytes)};
    } else items[item] = {...result, sha256: sha256(entry.bytes)};
  }
  const rerun = ITEMS.filter((i) => items[i].verdict === "stale");
  const blocked = ITEMS.filter((i) => ["rejected", "malformed"].includes(items[i].verdict));
  return {items, rerun, blocked, complete: rerun.length === 0 && blocked.length === 0};
}

// What a player would notice, compared across the two intended commits.
export function compareObservations(base, cand) {
  const keys = ["repeatsTurnAnnouncement", "statusMutations", "statusBefore", "statusAfter", "cancelHiddenAfter", "promptAfter"];
  const differences = keys.filter((k) => canonical(base[k]) !== canonical(cand[k]));
  return {same: differences.length === 0, differences};
}
