#!/usr/bin/env node
// K-055 PR-readiness gate. Read-only: reads one local order file holding a
// coordinator-provided GitHub snapshot and prints READY or HOLD for human
// review. No network, git, pull request writes, approval, deploy or merge.
// Exit 0 READY, 3 HOLD, 2 unusable input.
import { readFileSync, writeFileSync } from 'node:fs';

const DEFAULT_ORDER = '.artifacts/kiro/pr-readiness/order.json';
const SHA = /^[0-9a-f]{40}$/;
const ALLOWED_EXTRA = new Set(['NEUTRAL', 'SKIPPED']);

function out(result, code) {
  writeFileSync(1, JSON.stringify(result, null, 2) + '\n');
  process.exit(code);
}

function unusable(reason, observed = {}) {
  out({ verdict: 'UNUSABLE', observedPr: observed.pr ?? null, observedHead: observed.head ?? null, reasons: [reason] }, 2);
}

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isStr = (v) => typeof v === 'string' && v.length > 0;

const path = process.argv[2] ?? DEFAULT_ORDER;
let order;
try {
  order = JSON.parse(readFileSync(path, 'utf8'));
} catch (err) {
  unusable(`cannot read order ${path}: ${err.message}`);
}

if (!isObj(order)) unusable('order must be a JSON object');
const { expectedPr, expectedHead, requiredChecks, snapshot } = order;
if (!Number.isInteger(expectedPr) || expectedPr <= 0) unusable('expectedPr must be a positive integer');
if (typeof expectedHead !== 'string' || !SHA.test(expectedHead)) unusable('expectedHead must be a full 40-character lowercase SHA');
if (!Array.isArray(requiredChecks) || requiredChecks.length === 0 || !requiredChecks.every(isStr)) {
  unusable('requiredChecks must be a non-empty array of check names');
}
if (new Set(requiredChecks).size !== requiredChecks.length) unusable('requiredChecks contains a duplicate name');
if (!isObj(snapshot)) unusable('snapshot must be an object');

const observed = { pr: snapshot.number ?? null, head: snapshot.headRefOid ?? null };
if (!Number.isSafeInteger(snapshot.number) || snapshot.number <= 0) unusable('snapshot.number must be a positive integer', observed);
if (typeof snapshot.headRefOid !== 'string' || !SHA.test(snapshot.headRefOid)) unusable('snapshot.headRefOid must be a full lowercase SHA', observed);
for (const key of ['state', 'mergeStateStatus']) {
  if (!isStr(snapshot[key])) unusable(`snapshot.${key} must be a string`, observed);
}
if (typeof snapshot.isDraft !== 'boolean') unusable('snapshot.isDraft must be a boolean', observed);
const rollup = snapshot.statusCheckRollup;
if (!Array.isArray(rollup)) unusable('snapshot.statusCheckRollup must be an array', observed);
for (const [i, c] of rollup.entries()) {
  if (!isObj(c) || !isStr(c.name) || !isStr(c.status) || !(c.conclusion === null || typeof c.conclusion === 'string')) {
    unusable(`statusCheckRollup[${i}] must have string name, status and string-or-null conclusion`, observed);
  }
}

// Every condition is checked independently; all failures are reported.
const reasons = [];
if (snapshot.number !== expectedPr) reasons.push(`PR number ${snapshot.number} is not expected ${expectedPr}`);
if (snapshot.headRefOid !== expectedHead) reasons.push(`head ${snapshot.headRefOid} is not expected ${expectedHead}`);
if (snapshot.state !== 'OPEN') reasons.push(`state is ${snapshot.state}, not OPEN`);
if (snapshot.isDraft !== false) reasons.push('pull request is a draft');
if (snapshot.mergeStateStatus !== 'CLEAN') reasons.push(`mergeStateStatus is ${snapshot.mergeStateStatus}, not CLEAN`);

const required = new Set(requiredChecks);
for (const name of requiredChecks) {
  const matches = rollup.filter((c) => c.name === name);
  if (matches.length === 0) reasons.push(`required check ${name} is missing`);
  else if (matches.length > 1) reasons.push(`required check ${name} appears ${matches.length} times`);
  else if (matches[0].status !== 'COMPLETED' || matches[0].conclusion !== 'SUCCESS') {
    reasons.push(`required check ${name} is ${matches[0].status}/${matches[0].conclusion}, not COMPLETED/SUCCESS`);
  }
}
for (const c of rollup) {
  if (required.has(c.name)) continue;
  if (c.status !== 'COMPLETED') reasons.push(`extra check ${c.name} is ${c.status}`);
  else if (c.conclusion !== 'SUCCESS' && !ALLOWED_EXTRA.has(c.conclusion)) {
    reasons.push(`extra check ${c.name} concluded ${c.conclusion}`);
  }
}

const ready = reasons.length === 0;
out({
  verdict: ready ? 'READY' : 'HOLD',
  observedPr: snapshot.number,
  observedHead: snapshot.headRefOid,
  reasons: ready ? ['All readiness conditions passed. Ready for human review.'] : reasons,
}, ready ? 0 : 3);
