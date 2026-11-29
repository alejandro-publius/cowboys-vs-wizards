#!/usr/bin/env node
// KNA-05 / KNA-06: Night Watch Crew selective retry on one player-facing Boot Hill case.
// Job instructions for a Crew conductor: scripts/night-watch-crew/CREW-JOB.md.
//
//   work      --order O --item baseline|candidate [--revision REF] --out R [--ledger L] [--run-id ID]
//             one worker: build that commit's graybox, play the case, write a receipt (exit 0; 1 on error)
//   check     --order O --baseline R1 --candidate R2 [--ledger L] [--out D]
//             read receipts as data: exit 0 all valid, 3 rerun the listed stale items, 1 rejected/malformed
//   report    --order O --baseline R1 --candidate R2 --out P [--trigger manual|scheduled] [--run-id ID]
//             [--agree-with PRIOR]   both commits and observations; only from receipts that check valid
//   trial     --order O --dir D      local supervised trial: one stale worker, check, rerun it alone, report
//   scheduled --order O --dir D --agree-with PRIOR [--run-id ID]   the same order, no injected stale worker
import {mkdir, readFile, rm, writeFile, appendFile} from "node:fs/promises";
import {existsSync} from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {ITEMS, RECEIPT_SCHEMA, canonical, checkReceipts, compareObservations, git, loadOrder, resolveCommit, sha256, sourcesAt, workerDigest} from "./receipts.mjs";
import {buildRevision, runCase} from "./probe.mjs";

const repo = git(path.dirname(fileURLToPath(import.meta.url)), ["rev-parse", "--show-toplevel"]);
const [command, ...rest] = process.argv.slice(2);
const opt = (name, fallback) => { const i = rest.indexOf(`--${name}`); return i < 0 ? fallback : rest[i + 1]; };
const need = (name) => { const v = opt(name); if (!v) throw new Error(`--${name} is required`); return v; };
const now = () => new Date().toISOString();
const newRunId = () => `nwc-${now().replace(/[-:.TZ]/g, "").slice(0, 14)}-${process.pid}`;

async function ledger(file, event) {
  if (file) await appendFile(file, JSON.stringify({at: now(), ...event}) + "\n");
}

async function work({orderFile, item, revision, out, ledgerFile, runId}) {
  const loaded = loadOrder(orderFile);
  if (!ITEMS.includes(item)) throw new Error(`--item must be one of ${ITEMS.join(", ")}`);
  const requested = revision ?? loaded.order.items[item].commit;
  const commit = resolveCommit(repo, requested);
  await ledger(ledgerFile, {run: runId, event: "assigned", item, revision: commit, intended: loaded.order.items[item].commit});
  const startedAt = now();
  let build = null, observation;
  try {
    build = await buildRevision(repo, commit, path.join(repo, "node_modules"));
    observation = await runCase(build.file, loaded.order.case.route);
  } catch (error) {
    observation = {error: String(error.message ?? error).split("\n")[0]};
  } finally {
    if (build) await rm(build.dir, {recursive: true, force: true});
  }
  const receipt = {
    schema: RECEIPT_SCHEMA, item, case: loaded.order.case.id, requestedRevision: requested, commit,
    order: {file: path.relative(repo, path.resolve(orderFile)), sha256: loaded.digest},
    worker: {sha256: workerDigest(), node: process.version},
    sources: sourcesAt(repo, commit),
    build: build && {sha256: build.sha256, bytes: build.bytes, log: build.log},
    run: {id: runId ?? null, startedAt, finishedAt: now()},
    observation,
  };
  const bytes = JSON.stringify(receipt, null, 2) + "\n";
  await writeFile(out, bytes);
  await ledger(ledgerFile, {run: runId, event: "result", item, commit, receipt: path.basename(out), sha256: sha256(bytes),
    repeatsTurnAnnouncement: observation.repeatsTurnAnnouncement ?? null, error: observation.error ?? null});
  return {receipt, bytes, sha256: sha256(bytes)};
}

async function readReceipts(files) {
  const entries = {};
  for (const item of ITEMS) if (files[item] && existsSync(files[item])) entries[item] = {bytes: await readFile(files[item], "utf8")};
  return entries;
}

async function check({orderFile, files, ledgerFile, runId}) {
  const decision = checkReceipts(await readReceipts(files), loadOrder(orderFile), {repo});
  for (const item of ITEMS) {
    await ledger(ledgerFile, {run: runId, event: "checked", item, verdict: decision.items[item].verdict, reasons: decision.items[item].reasons, sha256: decision.items[item].sha256});
  }
  return decision;
}

async function report({orderFile, files, trigger = "manual", runId, agreeWith, triggeredAt}) {
  const loaded = loadOrder(orderFile);
  const decision = checkReceipts(await readReceipts(files), loaded, {repo});
  if (!decision.complete) throw new Error(`receipts do not check valid: ${JSON.stringify(decision.items)}`);
  const receipts = Object.fromEntries(await Promise.all(ITEMS.map(async (i) => [i, JSON.parse(await readFile(files[i], "utf8"))])));
  const observed = (i) => {
    const o = receipts[i].observation;
    return {commit: receipts[i].commit, html: receipts[i].build.sha256, repeatsTurnAnnouncement: o.repeatsTurnAnnouncement,
      statusMutations: o.statusMutations, statusBefore: o.statusBefore, statusAfter: o.statusAfter,
      feedbackMutations: o.feedbackMutations, promptAfter: o.promptAfter, cancelHiddenAfter: o.cancelHiddenAfter,
      receiptSha256: decision.items[i].sha256};
  };
  const out = {
    schema: "night-watch-crew-report/1", case: loaded.order.case, order: {sha256: loaded.digest}, trigger,
    triggeredAt: triggeredAt ?? now(), run: runId ?? null,
    baseline: observed("baseline"), candidate: observed("candidate"),
    comparison: compareObservations(receipts.baseline.observation, receipts.candidate.observation),
  };
  if (agreeWith) {
    const prior = JSON.parse(await readFile(agreeWith, "utf8"));
    const same = (i) => prior[i].commit === out[i].commit && canonical(compareObservations(prior[i], out[i]).differences) === "[]";
    out.agreement = {with: path.relative(repo, path.resolve(agreeWith)), priorRun: prior.run, sameOrder: prior.order.sha256 === out.order.sha256,
      baseline: same("baseline"), candidate: same("candidate")};
    out.agreement.agrees = out.agreement.sameOrder && out.agreement.baseline && out.agreement.candidate;
  }
  return out;
}

async function trial({orderFile, dir}) {
  const {order} = loadOrder(orderFile);
  const stale = order.trial?.staleCandidate;
  if (!stale) throw new Error("the order has no trial.staleCandidate");
  await mkdir(dir, {recursive: true});
  const runId = newRunId(), ledgerFile = path.join(dir, "ledger.jsonl");
  const files = {baseline: path.join(dir, "baseline.receipt.json"), candidate: path.join(dir, "candidate.receipt.json")};
  // Round 1: the baseline worker gets its intended commit; the candidate worker is handed a stale one on purpose.
  const base = await work({orderFile, item: "baseline", out: files.baseline, ledgerFile, runId});
  const first = await work({orderFile, item: "candidate", revision: stale, out: path.join(dir, "candidate.stale.receipt.json"), ledgerFile, runId});
  await writeFile(files.candidate, first.bytes);
  const round1 = await check({orderFile, files, ledgerFile, runId});
  if (round1.items.baseline.verdict !== "valid" || canonical(round1.rerun) !== canonical(["candidate"])) {
    throw new Error(`round 1 did not isolate the stale candidate: ${JSON.stringify(round1)}`);
  }
  // Round 2: reassign only what the check listed. The valid baseline receipt is not touched.
  for (const item of round1.rerun) {
    await ledger(ledgerFile, {run: runId, event: "reassigned", item, reasons: round1.items[item].reasons});
    await work({orderFile, item, out: files[item], ledgerFile, runId});
  }
  const round2 = await check({orderFile, files, ledgerFile, runId});
  const retained = sha256(await readFile(files.baseline, "utf8")) === base.sha256;
  await ledger(ledgerFile, {run: runId, event: "retained", item: "baseline", sha256: base.sha256, unchanged: retained});
  if (!round2.complete || !retained) throw new Error(`round 2 incomplete or baseline changed: ${JSON.stringify(round2)}`);
  const result = await report({orderFile, files, runId});
  result.selectiveRetry = {
    staleRevision: first.receipt.commit, staleReasons: round1.items.candidate.reasons,
    workersRun: {baseline: 1, candidate: 2}, baselineRetainedUnchanged: retained, baselineReceiptSha256: base.sha256,
  };
  await writeFile(path.join(dir, "report.json"), JSON.stringify(result, null, 2) + "\n");
  return result;
}

async function scheduled({orderFile, dir, agreeWith, runId = newRunId()}) {
  const triggeredAt = now();
  await mkdir(dir, {recursive: true});
  const ledgerFile = path.join(dir, "ledger.jsonl");
  await ledger(ledgerFile, {run: runId, event: "triggered", trigger: "scheduled", triggeredAt});
  const files = {baseline: path.join(dir, "baseline.receipt.json"), candidate: path.join(dir, "candidate.receipt.json")};
  for (const item of ITEMS) await work({orderFile, item, out: files[item], ledgerFile, runId});
  const decision = await check({orderFile, files, ledgerFile, runId});
  if (!decision.complete) throw new Error(`scheduled receipts did not check valid: ${JSON.stringify(decision.items)}`);
  const result = await report({orderFile, files, trigger: "scheduled", runId, agreeWith, triggeredAt});
  await writeFile(path.join(dir, "report.json"), JSON.stringify(result, null, 2) + "\n");
  return result;
}

const files = () => ({baseline: need("baseline"), candidate: need("candidate")});
try {
  let exit = 0, printed;
  if (command === "work") {
    printed = (await work({orderFile: need("order"), item: need("item"), revision: opt("revision"), out: need("out"), ledgerFile: opt("ledger"), runId: opt("run-id")})).receipt;
    if (printed.observation.error) exit = 1;
  } else if (command === "check") {
    printed = await check({orderFile: need("order"), files: files(), ledgerFile: opt("ledger"), runId: opt("run-id")});
    if (opt("out")) await writeFile(opt("out"), JSON.stringify(printed, null, 2) + "\n");
    exit = printed.blocked.length ? 1 : printed.rerun.length ? 3 : 0;
  } else if (command === "report") {
    printed = await report({orderFile: need("order"), files: files(), trigger: opt("trigger", "manual"), runId: opt("run-id"), agreeWith: opt("agree-with")});
    await writeFile(need("out"), JSON.stringify(printed, null, 2) + "\n");
    if (printed.agreement && !printed.agreement.agrees) exit = 4;
  } else if (command === "trial") {
    printed = await trial({orderFile: need("order"), dir: need("dir")});
  } else if (command === "scheduled") {
    printed = await scheduled({orderFile: need("order"), dir: need("dir"), agreeWith: need("agree-with"), runId: opt("run-id")});
    if (!printed.agreement.agrees) exit = 4;
  } else {
    throw new Error("usage: night-watch-crew.mjs work|check|report|trial|scheduled (see the header of this file)");
  }
  console.log(JSON.stringify(printed, null, 2));
  process.exitCode = exit;
} catch (error) {
  console.error(`night-watch-crew: ${error.message}`);
  process.exitCode = 1;
}
