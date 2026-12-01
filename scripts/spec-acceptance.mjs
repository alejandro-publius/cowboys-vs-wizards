import {spawnSync} from "node:child_process";
import {createHash} from "node:crypto";
import {readFileSync, realpathSync} from "node:fs";
import {join, relative, resolve} from "node:path";
import {fileURLToPath} from "node:url";
import {run} from "node:test";
import {collect, trace} from "./trace.mjs";

const checkout = fileURLToPath(new URL("../", import.meta.url));
const FULL_SHA = /^[0-9a-f]{40}$/i;
const USAGE = "Usage: node scripts/spec-acceptance.mjs SPEC-DIRECTORY-NAME [--expect-sha FULL-40-HEX-COMMIT]";

// Git output as bytes, or null when the command fails. The root alone selects the repository.
function git(root, args) {
  const env = {...process.env, GIT_OPTIONAL_LOCKS: "0"};
  for (const name of ["GIT_DIR", "GIT_WORK_TREE", "GIT_INDEX_FILE", "GIT_OBJECT_DIRECTORY", "GIT_CEILING_DIRECTORIES"]) delete env[name];
  const result = spawnSync("git", args, {cwd: root, env, maxBuffer: 1 << 28});
  return result.error || result.status !== 0 ? null : result.stdout;
}

function isGitRoot(root) {
  const top = git(root, ["rev-parse", "--show-toplevel"])?.toString().trim();
  try { return Boolean(top) && realpathSync(top) === realpathSync(root); } catch { return false; }
}

const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");

// HEAD and the SHA-256 of the bytes on disk now. Never the index, a status line or a filename.
function snapshot(root, paths) {
  const head = git(root, ["rev-parse", "--verify", "--quiet", "HEAD^{commit}"])?.toString().trim() || null;
  const files = paths.map((path) => {
    let bytes = null;
    try { bytes = readFileSync(join(root, path)); } catch {}
    return {path, sha256: bytes && sha256(bytes), text: bytes?.toString("utf8")};
  });
  return {head, files};
}

const publicRevision = ({head, files}) => ({head, files: files.map(({path, sha256}) => ({path, sha256}))});

// A deleted test can disappear from the trace, and an imported module can affect its result
// without appearing in the trace. Check the whole checkout as well as the named inputs.
function checkWorkTree(root, expected, issues, kind) {
  const status = git(root, ["status", "--porcelain=v1", "-z", "--no-renames", "--untracked-files=all", "--ignore-submodules=none"]);
  if (!status) {
    issues.push({kind, expected, reason: "git status failed while checking the working tree"});
    return;
  }
  const reported = new Set(issues.map(({at}) => at));
  const reason = kind === "revision-changed" ? "working tree changed while tests ran" : "working tree or index differs from the expected commit";
  for (const entry of status.toString("utf8").split("\0").filter(Boolean)) {
    const at = entry.slice(3);
    if (!reported.has(at)) issues.push({kind, expected, at, reason});
  }
}

function exactIssues(root, expected, snap, read) {
  const issues = [];
  if (git(root, ["rev-parse", "--verify", "--quiet", `${expected}^{commit}`])?.toString().trim() !== expected) {
    issues.push({kind: "revision-mismatch", expected, reason: `commit ${expected} is not in this repository`});
    return issues;
  }
  if (snap.head !== expected) issues.push({kind: "revision-mismatch", expected, head: snap.head, reason: "HEAD is not the expected commit"});
  for (const file of snap.files) {
    if (file.text !== read.get(file.path)) issues.push({kind: "revision-mismatch", expected, at: file.path, reason: "file changed while the spec was read"});
    const blob = git(root, ["cat-file", "blob", `${expected}:${file.path}`]);
    if (!blob) issues.push({kind: "revision-mismatch", expected, at: file.path, reason: "file is not in the expected commit"});
    else if (sha256(blob) !== file.sha256) issues.push({kind: "revision-mismatch", expected, at: file.path, reason: "working-tree bytes differ from the expected commit", sha256: file.sha256, committed: sha256(blob)});
  }
  checkWorkTree(root, expected, issues, "revision-mismatch");
  return issues;
}

export async function review(spec, root = checkout, {expectSha} = {}) {
  if (expectSha !== undefined && (typeof expectSha !== "string" || !FULL_SHA.test(expectSha))) {
    throw new Error("--expect-sha needs a full 40-hex commit SHA");
  }
  const expected = expectSha?.toLowerCase();
  const collected = collect(root);
  const index = trace(collected);
  const specs = index.specs.filter((entry) => entry.spec === spec);
  if (!specs.length) throw new Error(`Unknown spec: ${spec}`);
  const sources = specs.map((entry) => entry.file + ":");
  const issues = index.problems.filter((issue) => sources.some((p) => issue.at.startsWith(p)));
  const clauses = index.clauses.filter((clause) => clause.spec === spec);
  const ids = new Set(clauses.map((clause) => clause.key));
  for (const duplicate of index.duplicates.filter((d) => ids.has(d.key))) {
    issues.push({kind: "duplicate", ...duplicate});
  }
  for (const reference of index.unresolved.filter((r) => ids.has(r.token))) {
    issues.push({kind: "rejected-reference", ...reference});
  }
  const files = new Set(clauses.flatMap((clause) => clause.refs.map((ref) => ref.at.slice(0, ref.at.lastIndexOf(":")))));

  // Revision binding (SAC-4, SAC-5): only for the top level of a Git work tree.
  const gitRoot = isGitRoot(root);
  const inputs = [...specs.map((entry) => entry.file), ...[...files].sort()];
  const before = gitRoot ? snapshot(root, inputs) : null;
  if (expected && !gitRoot) {
    issues.push({kind: "revision-unavailable", expected, reason: "--expect-sha needs the top level of a Git work tree as the review root"});
  } else if (expected) {
    const read = new Map([...collected.specs, ...collected.tests].map(({path, text}) => [path, text]));
    issues.push(...exactIssues(root, expected, before, read));
  }

  const observations = new Map();
  // Exact-mode provenance must be valid before any linked test code runs.
  if (files.size && (!expected || !issues.length)) {
    let completed = false;
    for await (const {type, data} of run({files: [...files].map((f) => resolve(root, f)), cwd: root})) {
      if (type === "test:summary" && !data.file) completed = data.success;
      if (type !== "test:pass" && type !== "test:fail") continue;
      const at = `${relative(root, data.file)}:${data.line}`;
      const key = JSON.stringify([at, data.name]);
      const outcome = data.skip ? "skipped" : data.todo ? "todo" : type === "test:pass" ? "passed" : "failed";
      // Loops can register one declaration more than once. Keep every observed result.
      if (!observations.has(key)) observations.set(key, []);
      observations.get(key).push(outcome);
      if (outcome === "failed") issues.push({kind: "failed-test", at, title: data.name, reason: data.details?.error?.message});
    }
    if (!completed) issues.push({kind: "runner-did-not-pass"});
    // Tests can write files or move HEAD, so the checked identity must still hold afterwards.
    if (expected && gitRoot) {
      const after = snapshot(root, inputs);
      if (after.head !== before.head) issues.push({kind: "revision-changed", expected, head: after.head, reason: "HEAD moved while tests ran"});
      after.files.forEach((file, k) => {
        if (file.sha256 !== before.files[k].sha256) issues.push({kind: "revision-changed", expected, at: file.path, reason: "file changed while tests ran"});
      });
      checkWorkTree(root, expected, issues, "revision-changed");
    }
  }
  const results = clauses.map(({key, at, refs}) => {
    const checks = refs.map(({at, title}) => ({at, title, outcomes: observations.get(JSON.stringify([at, title])) ?? ["unobserved"]}));
    const passed = checks.length > 0 && checks.every((check) => check.outcomes.every((o) => o === "passed"));
    return {id: key, at, passed, checks};
  });
  const revision = before && {...publicRevision(before), ...(expected && {expected})};
  return {
    spec, passed: !issues.length && results.length > 0 && results.every((r) => r.passed), clauses: results, issues,
    ...(revision && {revision}),
  };
}

export function parseArgs(argv) {
  let spec, expectSha;
  for (let k = 0; k < argv.length; k++) {
    const arg = argv[k];
    if (arg === "--expect-sha" || arg.startsWith("--expect-sha=")) {
      const value = arg === "--expect-sha" ? argv[++k] : arg.slice("--expect-sha=".length);
      if (expectSha !== undefined) throw new Error(`--expect-sha given twice\n${USAGE}`);
      if (value === undefined || !FULL_SHA.test(value)) throw new Error(`--expect-sha needs a full 40-hex commit SHA\n${USAGE}`);
      expectSha = value.toLowerCase();
    } else if (spec === undefined && !arg.startsWith("--")) spec = arg;
    else throw new Error(USAGE);
  }
  if (spec === undefined) throw new Error(USAGE);
  return {spec, expectSha};
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const {spec, expectSha} = parseArgs(process.argv.slice(2));
    const report = await review(spec, checkout, {expectSha});
    console.log(JSON.stringify(report, null, 2));
    process.exitCode = report.passed ? 0 : 1;
  } catch (error) {
    console.error(error.message);
    process.exitCode = 2;
  }
}
