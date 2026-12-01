#!/usr/bin/env node
// Kiro agent profile preflight for Showdown.
//
// Lists the tracked .kiro/agents/*.json profiles, runs the native
// `kiro-cli agent validate --path <profile>` on each one and checks that
// every profile's `name` equals its file basename and is unique.
// The repository permits no exceptions to either ID rule.
//
// Profiles are read only. The script hashes each file before and after
// validation and fails if the validator changed one.
//
// Usage: node scripts/check-kiro-agent-profiles.mjs [--root <git checkout>] [--json]
// Env:   KIRO_CLI overrides the kiro-cli executable (used for failure controls).
//
// Exit codes: 0 all profiles pass; 1 profile or ID failures;
// 2 Kiro CLI missing, auth refused or the checkout cannot be listed.

import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';

let options;
try {
  ({ values: options } = parseArgs({ options: { root: { type: 'string' }, json: { type: 'boolean' } } }));
} catch (error) {
  console.error(error.message);
  process.exit(2);
}
const asJson = options.json;
const root = path.resolve(options.root ?? process.cwd());
const kiro = process.env.KIRO_CLI || 'kiro-cli';
const AUTH_PATTERN = /not (?:logged|signed) in|log ?in required|unauthori[sz]ed|authenticat|expired token|token expired|kiro-cli login/i;

function sha(file) {
  return createHash('sha256').update(readFileSync(file)).digest('hex');
}

function finish(report, code) {
  report.exitCode = code;
  if (asJson) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    for (const line of report.lines) console.log(line);
    console.log(report.summary);
  }
  process.exit(code);
}

const report = { root, kiro, profiles: [], failures: [], warnings: [], lines: [], summary: '' };

const listed = spawnSync('git', ['-C', root, 'ls-files', '-z', '--', '.kiro/agents/*.json'], { encoding: 'utf8' });
if (listed.error || listed.status !== 0) {
  report.summary = `FAIL: cannot list tracked profiles in ${root}: ${listed.error?.message ?? listed.stderr.trim()}`;
  finish(report, 2);
}
const tracked = listed.stdout
  .split('\0')
  .filter((p) => p && path.posix.dirname(p) === '.kiro/agents')
  .sort();
if (tracked.length === 0) {
  report.summary = `FAIL: no tracked .kiro/agents/*.json profiles in ${root}`;
  finish(report, 2);
}

const version = spawnSync(kiro, ['--version'], { encoding: 'utf8' });
if (version.error || version.status !== 0) {
  const why = version.error?.code === 'ENOENT' ? 'not found' : version.error?.message ?? `exit ${version.status}`;
  report.summary = `FAIL: Kiro CLI unavailable (${kiro}: ${why}); no profile was validated`;
  finish(report, 2);
}
report.kiroVersion = version.stdout.trim();

const drift = spawnSync('git', ['-C', root, 'diff', '--name-only', 'HEAD', '--', ...tracked], { encoding: 'utf8' });
for (const p of (drift.stdout ?? '').split('\n').filter(Boolean)) {
  report.warnings.push(`${p}: working tree differs from HEAD; the working-tree file was validated`);
}

const owners = new Map();
for (const rel of tracked) {
  const file = path.join(root, rel);
  const entry = { path: rel, validateExit: null, idOk: false };
  report.profiles.push(entry);
  let before;
  try {
    before = sha(file);
  } catch (error) {
    report.failures.push(`${rel}: cannot read tracked profile: ${error.message}`);
    continue;
  }

  const run = spawnSync(kiro, ['agent', 'validate', '--path', file], { encoding: 'utf8', timeout: 60_000 });
  const output = `${run.stdout ?? ''}${run.stderr ?? ''}`.replace(/\x1b\[[0-9;]*m/g, '').trim();
  entry.validateExit = run.error ? null : run.status;
  if (run.error) {
    report.summary = `FAIL: ${kiro} agent validate could not run for ${rel}: ${run.error.message}`;
    finish(report, 2);
  }
  if (run.status !== 0 && AUTH_PATTERN.test(output)) {
    report.summary = `FAIL: Kiro CLI refused authentication while validating ${rel} (exit ${run.status}): ${output.split('\n')[0]}`;
    finish(report, 2);
  }
  if (run.status !== 0) {
    report.failures.push(`${rel}: kiro-cli agent validate exit ${run.status}: ${output.split('\n').slice(0, 3).join(' | ') || '(no output)'}`);
  }
  const expected = path.basename(rel, '.json');
  let name;
  try {
    if (sha(file) !== before) {
      report.failures.push(`${rel}: profile changed during validation; profiles must stay read only`);
    }
    name = JSON.parse(readFileSync(file, 'utf8')).name;
  } catch (error) {
    report.failures.push(`${rel}: cannot read or parse JSON for the agent ID check: ${error.message}`);
    continue;
  }
  if (typeof name !== 'string' || name !== expected) {
    report.failures.push(`${rel}: agent name ${JSON.stringify(name)} does not match basename "${expected}"`);
  } else {
    entry.idOk = true;
  }
  if (typeof name === 'string') {
    if (owners.has(name)) {
      report.failures.push(`${rel}: duplicate agent name "${name}" (also ${owners.get(name)})`);
      entry.idOk = false;
    } else {
      owners.set(name, rel);
    }
  }
}

const validated = report.profiles.filter((p) => p.validateExit === 0).length;
report.lines.push(...report.warnings.map((w) => `WARN ${w}`), ...report.failures.map((f) => `FAIL ${f}`));
report.counts = { tracked: tracked.length, validatorPassed: validated, idPassed: report.profiles.filter((p) => p.idOk).length, failures: report.failures.length };
report.summary = report.failures.length
  ? `FAIL: ${report.failures.length} problem(s); ${validated}/${tracked.length} passed native validation (${report.kiroVersion})`
  : `PASS: ${tracked.length}/${tracked.length} tracked profiles passed native validation and ID checks (${report.kiroVersion})`;
finish(report, report.failures.length ? 1 : 0);
