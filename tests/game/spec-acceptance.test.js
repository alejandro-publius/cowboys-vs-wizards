import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {createHash} from "node:crypto";
import {appendFileSync, existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {devNull, tmpdir} from "node:os";
import {join} from "node:path";
import test from "node:test";

const verifier = new URL("../../scripts/spec-acceptance.mjs", import.meta.url).href;

function fixture(t, requirements, source) {
  const root = mkdtempSync(join(tmpdir(), "kiro-acceptance-"));
  t.after(() => rmSync(root, {recursive: true, force: true}));
  const spec = join(root, ".kiro/specs/control");
  mkdirSync(spec, {recursive: true});
  writeFileSync(join(spec, "requirements.md"), "# Control\n\n## Requirements\n" + requirements + "\n");
  writeFileSync(join(root, "control.test.mjs"), 'import test from "node:test";\nimport assert from "node:assert/strict";\n' + source);
  writeFileSync(join(root, "check.mjs"), `import {review} from ${JSON.stringify(verifier)};
    const r = await review(process.argv[2], process.cwd(), {expectSha: process.argv[3]}); console.log(JSON.stringify(r)); process.exitCode = r.passed ? 0 : 1;`);
  const check = (name = "control", expectSha) => {
    const env = {...process.env};
    delete env.NODE_TEST_CONTEXT;
    const args = ["check.mjs", name, ...(expectSha ? [expectSha] : [])];
    const result = spawnSync(process.execPath, args, {cwd: root, env, encoding: "utf8", timeout: 20000});
    assert.ifError(result.error);
    return {exit: result.status, report: result.stdout.trim() && JSON.parse(result.stdout), stderr: result.stderr};
  };
  check.root = root;
  return check;
}

// A local repository in the fixture. Isolated from the user's global and system Git settings.
function git(root, ...args) {
  const env = {...process.env, GIT_CONFIG_GLOBAL: devNull, GIT_CONFIG_NOSYSTEM: "1"};
  for (const name of ["GIT_DIR", "GIT_WORK_TREE", "GIT_INDEX_FILE"]) delete env[name];
  const result = spawnSync("git", ["-c", "user.name=Fixture", "-c", "user.email=fixture@example.invalid",
    "-c", "commit.gpgsign=false", "-c", "core.autocrlf=false", ...args], {cwd: root, env, encoding: "utf8"});
  assert.equal(result.status, 0, result.stderr);
  return result.stdout.trim();
}

function commitAll(root, message) {
  git(root, "add", "-A");
  git(root, "commit", "-q", "--no-verify", "-m", message);
  return git(root, "rev-parse", "HEAD");
}

function gitFixture(t, source) {
  const check = fixture(t, requirement, source);
  git(check.root, "init", "-q");
  return {check, root: check.root, head: commitAll(check.root, "fixture")};
}

const digest = (root, path) => createHash("sha256").update(readFileSync(join(root, path))).digest("hex");
const revisionIssues = (report) => report.issues.filter((i) => i.kind.startsWith("revision-"));

const requirement = "- REV-1: The checker SHALL verify the declared result.";

test("SAC-1: records a fresh result at its declared source line", (t) => {
  const result = fixture(t, requirement, 'test("REV-1: result", () => assert.equal(2, 2));')();
  assert.equal(result.exit, 0, result.stderr);
  assert.deepEqual(result.report.clauses[0].checks, [{at: "control.test.mjs:3", title: "REV-1: result", outcomes: ["passed"]}]);
});

test("SAC-2: detects a broken assertion, runtime skip, todo, unreachable test and an unlinked clause", (t) => {
  const ids = [1, 2, 3, 4, 5];
  const requirements = ids.map((i) => requirement.replace("REV-1", "REV-" + i)).join("\n");
  const result = fixture(t, requirements, [
    'test("REV-1: result", () => assert.equal(1, 2));',
    'test("REV-2: skip", (t) => t.skip("disabled"));',
    'test("REV-3: todo", (t) => t.todo("pending"));',
    'if (false) test("REV-4: absent", () => assert.ok(true));',
  ].join("\n"))();
  assert.equal(result.exit, 1);
  assert.deepEqual(result.report.clauses.map((c) => c.checks.flatMap((r) => r.outcomes)), [
    ["failed"], ["skipped"], ["todo"], ["unobserved"], [],
  ]);
});

test("SAC-3: rejects ambiguous or unknown specs and unrelated failures in a linked file", (t) => {
  const check = fixture(t, requirement, 'test("REV-1: result", () => assert.ok(true));\ntest("other", () => assert.fail("broken setup"));');
  const result = check();
  assert.equal(result.exit, 1);
  assert.equal(result.report.clauses[0].passed, true);
  assert.ok(result.report.issues.some((i) => i.title === "other"));
  assert.match(check("missing").stderr, /Unknown spec/);
  const duplicate = fixture(t, requirement + "\n" + requirement, "")();
  assert.ok(duplicate.report.issues.some((i) => i.kind === "duplicate"));
  const malformed = fixture(t, "Does something.", "")();
  assert.ok(malformed.report.issues.some((i) => i.kind === "no-clauses"));
});

test("SAC-2: the Kiro completion hook blocks an unsupported success and lets the worker report the error", () => {
  const gate = fileURLToPath(new URL("../../scripts/contest-release-gate.mjs", import.meta.url));
  const env = {...process.env, KIRO_REVIEW_SPEC: "nonexistent-spec-control"};
  delete env.NODE_TEST_CONTEXT;
  const handoff = (severity) => spawnSync(process.execPath, [gate, "completion"], {
    env, encoding: "utf8", input: JSON.stringify({tool_name: "send_message", tool_input: {severity}}),
  });
  const refused = handoff("success");
  assert.equal(refused.status, 2);
  assert.match(refused.stderr, /Spec handoff refused.*Unknown spec/);
  assert.equal(handoff("error").status, 0);
});

const script = fileURLToPath(verifier);

test("SAC-4: records HEAD and the on-disk digests of the spec and linked test file for a Git root only", (t) => {
  const plain = fixture(t, requirement, 'test("REV-1: result", () => assert.ok(true));')();
  assert.equal(plain.exit, 0, plain.stderr);
  assert.equal("revision" in plain.report, false);

  const {check, root, head} = gitFixture(t, 'test("REV-1: result", () => assert.ok(true));');
  const result = check();
  assert.equal(result.exit, 0, result.stderr);
  assert.deepEqual(Object.keys(result.report), ["spec", "passed", "clauses", "issues", "revision"]);
  assert.deepEqual(result.report.revision, {head, files: [
    {path: ".kiro/specs/control/requirements.md", sha256: digest(root, ".kiro/specs/control/requirements.md")},
    {path: "control.test.mjs", sha256: digest(root, "control.test.mjs")},
  ]});
  const exact = check("control", head);
  assert.equal(exact.exit, 0, exact.stderr);
  assert.deepEqual(exact.report.issues, []);
  assert.equal(exact.report.revision.expected, head);
});

test("SAC-5: --expect-sha fails closed on a missing or wrong commit, uncommitted or staged bytes and a non-Git root", (t) => {
  const {check, root, head} = gitFixture(t, 'test("REV-1: result", () => assert.ok(true));');
  const missing = check("control", "0".repeat(40));
  assert.equal(missing.exit, 1);
  assert.match(revisionIssues(missing.report)[0].reason, /not in this repository/);

  const marker = join(root, "dirty-test-ran");
  appendFileSync(join(root, "control.test.mjs"),
    '\nimport {writeFileSync} from "node:fs"; writeFileSync("dirty-test-ran", "ran");\n');
  const dirty = check("control", head);
  assert.equal(dirty.exit, 1);
  assert.equal(existsSync(marker), false, "unverified tests never run in exact mode");
  assert.deepEqual(revisionIssues(dirty.report).map((i) => [i.at, i.reason]),
    [["control.test.mjs", "working-tree bytes differ from the expected commit"]]);
  git(root, "add", "control.test.mjs");
  assert.equal(check("control", head).exit, 1, "a staged index entry is not the named commit");

  writeFileSync(join(root, ".gitignore"), "/dirty-test-ran\n");
  const next = commitAll(root, "edit and ignore its instrumentation output");
  const stale = check("control", head);
  assert.equal(stale.exit, 1);
  assert.ok(revisionIssues(stale.report).some((i) => i.reason === "HEAD is not the expected commit" && i.head === next));
  assert.equal(check("control", next).exit, 0);

  const plain = fixture(t, requirement, 'test("REV-1: result", () => assert.ok(true));')("control", head);
  assert.equal(plain.exit, 1);
  assert.equal(revisionIssues(plain.report)[0].kind, "revision-unavailable");
});

test("SAC-5: --expect-sha rechecks identity after a linked test rewrites its own file", (t) => {
  const {check, head} = gitFixture(t, [
    'import {appendFileSync} from "node:fs";',
    'test("REV-1: result", () => appendFileSync(new URL(import.meta.url), "\\n// written by the test\\n"));',
  ].join("\n"));
  const result = check("control", head);
  assert.equal(result.exit, 1);
  assert.equal(result.report.clauses[0].passed, true);
  assert.deepEqual(revisionIssues(result.report).map((i) => [i.kind, i.at]), [["revision-changed", "control.test.mjs"]]);
});

test("SAC-5: --expect-sha refuses a checkout with a deleted linked test", (t) => {
  const {check, root} = gitFixture(t, 'test("REV-1: result", () => assert.ok(true));');
  const extra = join(root, "extra.test.mjs");
  writeFileSync(extra, 'import test from "node:test";\nimport assert from "node:assert/strict";\ntest("REV-1: second check", () => assert.fail("broken at HEAD"));\n');
  const head = commitAll(root, "Add a second linked check");
  const failedAtHead = check("control", head);
  assert.equal(failedAtHead.exit, 1);
  assert.ok(failedAtHead.report.issues.some(({kind}) => kind === "failed-test"));
  rmSync(extra);
  const deleted = check("control", head);
  assert.equal(deleted.exit, 1);
  assert.ok(revisionIssues(deleted.report).some(({at}) => at === "extra.test.mjs"));
  assert.deepEqual(deleted.report.clauses[0].checks[0].outcomes, ["unobserved"]);
  assert.equal(check().exit, 0, "non-strict reviews still inspect the working tree");
});

test("SAC-5: --expect-sha refuses modified or untracked dependencies before running tests", (t) => {
  const {check, root} = gitFixture(t, [
    'import {value} from "./support.mjs";',
    'test("REV-1: result", () => assert.equal(value, 2));',
  ].join("\n"));
  const dependency = join(root, "support.mjs");
  writeFileSync(dependency, "export const value = 1;\n");
  const head = commitAll(root, "Commit a failing dependency");
  writeFileSync(dependency, "export const value = 2;\n");
  assert.equal(check().exit, 0);
  const changed = check("control", head);
  assert.equal(changed.exit, 1);
  assert.ok(revisionIssues(changed.report).some(({at}) => at === "support.mjs"));
  assert.deepEqual(changed.report.clauses[0].checks[0].outcomes, ["unobserved"]);

  const withoutDependency = gitFixture(t, [
    'import {value} from "./local.mjs";',
    'test("REV-1: result", () => assert.equal(value, 2));',
  ].join("\n"));
  writeFileSync(join(withoutDependency.root, "local.mjs"), "export const value = 2;\n");
  const untracked = withoutDependency.check("control", withoutDependency.head);
  assert.equal(untracked.exit, 1);
  assert.ok(revisionIssues(untracked.report).some(({at}) => at === "local.mjs"));
});

test("SAC-5: --expect-sha rechecks a dependency after the linked tests run", (t) => {
  const {check, root} = gitFixture(t, [
    'import {appendFileSync} from "node:fs";',
    'import {value} from "./support.mjs";',
    'test("REV-1: result", () => { assert.equal(value, 2); appendFileSync(new URL("./support.mjs", import.meta.url), "// changed\\n"); });',
  ].join("\n"));
  writeFileSync(join(root, "support.mjs"), "export const value = 2;\n");
  const head = commitAll(root, "Commit a dependency that the linked check rewrites");
  const result = check("control", head);
  assert.equal(result.exit, 1);
  assert.equal(result.report.clauses[0].passed, true);
  assert.ok(revisionIssues(result.report).some(({kind, at}) => kind === "revision-changed" && at === "support.mjs"));
});

test("SAC-5: an invalid or missing --expect-sha value is a usage error with exit 2", () => {
  const env = {...process.env};
  delete env.NODE_TEST_CONTEXT;
  for (const args of [["spec-acceptance", "--expect-sha"], ["spec-acceptance", "--expect-sha", "abc123"],
    ["spec-acceptance", "--expect-sha", "g".repeat(40)], ["spec-acceptance", "--expect-sha=" + "a".repeat(39)],
    ["spec-acceptance", "extra"], []]) {
    const result = spawnSync(process.execPath, [script, ...args], {env, encoding: "utf8", timeout: 20000});
    assert.equal(result.status, 2, args.join(" "));
    assert.match(result.stderr, /Usage: node scripts\/spec-acceptance\.mjs/);
  }
});
