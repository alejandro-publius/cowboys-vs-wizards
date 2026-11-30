import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {mkdtempSync, mkdirSync, rmSync, writeFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {tmpdir} from "node:os";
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
    const r = await review(process.argv[2], process.cwd()); console.log(JSON.stringify(r)); process.exitCode = r.passed ? 0 : 1;`);
  return (name = "control") => {
    const env = {...process.env};
    delete env.NODE_TEST_CONTEXT;
    const result = spawnSync(process.execPath, ["check.mjs", name], {cwd: root, env, encoding: "utf8", timeout: 20000});
    assert.ifError(result.error);
    return {exit: result.status, report: result.stdout.trim() && JSON.parse(result.stdout), stderr: result.stderr};
  };
}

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
