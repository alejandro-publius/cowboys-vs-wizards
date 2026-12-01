// Attack proposals can bind the current timing and target presentation of one gallery fixture.
// Positive, stale and legacy controls for scripts/review-showdown-update.mjs and the developer queue.
// The stale controls edit only a disposable copy under .artifacts/, never the checkout's source.
import test from "node:test";
import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from "node:fs";
import {join, resolve} from "node:path";

const root = resolve(import.meta.dirname, "../..");
const railYard = join(root, "tasks/showdown-updates/rail-yard.json");

const draft = {
  schema: "showdown-update/2",
  id: "rune-cannon-gate-flash",
  title: "Rune Cannon: Gate Flash",
  changes: [{
    kind: "attack",
    title: "Gate Flash",
    idea: "Flash each brass gate only as the bright head crosses it. Keep the existing contact beat.",
    reference: "rune-cannon",
    presentation: {
      card: "wizard-wizard",
      mode: "attack",
      cue: "The head crosses all three gates in order before contact.",
      contact: "Sheriff drops from 3 to 1 orb at contact and hits back for 1.",
    },
  }],
  impacts: [{direction: "may-lose", cards: ["wizard-wizard"], reason: "A longer flash could hide the orb row.",
    check: "Compare the orb row at contact with the flash on and off."}],
  replayChecks: ["The target reacts at the existing contact event."],
};

function run(base, script, ...args) {
  const result = spawnSync(process.execPath, [join(base, "scripts", script), ...args], {encoding: "utf8", cwd: base});
  return {status: result.status, stdout: result.stdout, stderr: result.stderr};
}

const review = (base, ...args) => run(base, "review-showdown-update.mjs", ...args);

function scratch() {
  mkdirSync(join(root, ".artifacts"), {recursive: true});
  return mkdtempSync(join(root, ".artifacts", "vfx-identity-test-"));
}

// A disposable copy of the reviewer and the source it imports, inside the checkout so `three` still resolves.
function disposableCopy() {
  const dir = scratch();
  for (const path of ["src", "prototypes/showdown", "assets/audio", "docs/evidence/billy-seat-audit",
    "scripts/review-showdown-update.mjs", "scripts/showdown-silhouettes.mjs", "scripts/showdown-update-queue.mjs"]) {
    cpSync(join(root, path), join(dir, path), {recursive: true});
  }
  return dir;
}

function edit(dir, path, from, to) {
  const file = join(dir, path);
  const source = readFileSync(file, "utf8");
  assert.equal(source.split(from).length, 2, "controlled change must match once: " + from);
  writeFileSync(file, source.replace(from, to));
}

function approvedRecord(dir, draftPath) {
  const digest = review(root, "digest", draftPath);
  assert.equal(digest.status, 0, digest.stderr);
  const record = {...JSON.parse(digest.stdout), reviewer: "test", decision: "approved"};
  const recordPath = join(dir, record.proposalId + ".decision.json");
  writeFileSync(recordPath, JSON.stringify(record));
  return {record, recordPath};
}

test("a bound attack presentation adds a presentation digest and approves at the same source", (t) => {
  const dir = scratch();
  t.after(() => rmSync(dir, {recursive: true, force: true}));
  const draftPath = join(dir, "draft.json");
  writeFileSync(draftPath, JSON.stringify(draft));
  const {record, recordPath} = approvedRecord(dir, draftPath);
  assert.match(record.presentationSha256, /^[0-9a-f]{64}$/);

  const checked = review(root, "check-approval", draftPath, recordPath);
  assert.equal(checked.status, 0, checked.stdout + checked.stderr);
  assert.equal(JSON.parse(checked.stdout).deployPermission, false);

  const reported = review(root, "report", draftPath);
  assert.equal(reported.status, 0, reported.stderr);
  assert.match(reported.stdout, /## Bound attack presentation/);
  assert.match(reported.stdout, /contact 1440\/2490 ms on cowboy slot 0/);

  const queue = run(root, "showdown-update-queue.mjs", dir);
  assert.equal(queue.status, 0, queue.stderr);
  const [item] = JSON.parse(queue.stdout).items;
  assert.equal(item.state, "matching approval");
  assert.equal(item.deployPermission, false);
  assert.deepEqual(item.presentationChecks, [{change: "Gate Flash", ...draft.changes[0].presentation}]);
});

test("an old binding goes stale after a disposable timing or target change; Rail Yard stays approved", (t) => {
  const copy = disposableCopy();
  t.after(() => rmSync(copy, {recursive: true, force: true}));
  const records = join(copy, "records");
  mkdirSync(records);
  const draftPath = join(copy, "draft.json");
  writeFileSync(draftPath, JSON.stringify(draft));
  const {recordPath} = approvedRecord(records, draftPath);
  const {recordPath: railRecord} = approvedRecord(records, railYard);
  assert.equal(review(copy, "check-approval", draftPath, recordPath).status, 0, "copy matches before the change");

  const controls = [
    ["src/ui/showdown-3d/event-positions.js", '"wizard-wizard": [2490, 1440]', '"wizard-wizard": [2490, 1500]'],
    ["src/ui/showdown-3d/attack-preview.js", 'const defender = side === "cowboy" ? "wizard-skeleton" : "cowboy-sheriff";',
      'const defender = side === "cowboy" ? "wizard-skeleton" : "cowboy-billy";'],
  ];
  for (const [path, from, to] of controls) {
    const original = readFileSync(join(copy, path), "utf8");
    edit(copy, path, from, to);
    const stale = review(copy, "check-approval", draftPath, recordPath);
    assert.equal(stale.status, 2, path + ": " + stale.stdout + stale.stderr);
    const problems = JSON.parse(stale.stdout).problems;
    assert.ok(problems.some((p) => p.startsWith("presentationSha256 mismatch")), problems.join(" "));
    assert.ok(!problems.some((p) => p.startsWith("proposalSha256") || p.startsWith("snapshotSha256")), problems.join(" "));

    const legacy = review(copy, "check-approval", railYard, railRecord);
    assert.equal(legacy.status, 0, "Rail Yard binds no presentation: " + legacy.stdout);

    const queue = run(copy, "showdown-update-queue.mjs", draftPath, railYard, "--decisions", records);
    assert.equal(queue.status, 0, queue.stderr);
    const states = Object.fromEntries(JSON.parse(queue.stdout).items.map(({id, state}) => [id, state]));
    assert.deepEqual(states, {"rune-cannon-gate-flash": "stale", "rail-yard-signal-cover": "matching approval"});
    writeFileSync(join(copy, path), original);
  }
});

test("legacy drafts keep the four-field digest and reject a stray presentation digest", (t) => {
  const dir = scratch();
  t.after(() => rmSync(dir, {recursive: true, force: true}));
  const {record, recordPath} = approvedRecord(dir, railYard);
  assert.deepEqual(Object.keys(record).slice(0, 4), ["proposalId", "proposalSha256", "snapshotSha256", "approvalDigest"]);
  assert.equal(record.presentationSha256, undefined);
  assert.equal(review(root, "check-approval", railYard, recordPath).status, 0);

  writeFileSync(recordPath, JSON.stringify({...record, presentationSha256: "0".repeat(64)}));
  assert.equal(review(root, "check-approval", railYard, recordPath).status, 2);

  // A presentation-bound draft does not accept a decision recorded before the binding existed.
  const draftPath = join(dir, "draft.json");
  const {presentation, ...unbound} = draft.changes[0];
  writeFileSync(draftPath, JSON.stringify({...draft, changes: [unbound]}));
  const {recordPath: oldRecord} = approvedRecord(dir, draftPath);
  writeFileSync(draftPath, JSON.stringify(draft));
  const checked = JSON.parse(review(root, "check-approval", draftPath, oldRecord).stdout);
  assert.equal(checked.approved, false);
  assert.ok(checked.problems.some((p) => p.startsWith("presentationSha256 mismatch")));
  assert.ok(presentation);
});

test("presentation bindings are validated", (t) => {
  const dir = scratch();
  t.after(() => rmSync(dir, {recursive: true, force: true}));
  const cases = [
    [{...draft.changes[0], kind: "card", reference: "cowboy-lasso"}, /Only attack changes bind a presentation/],
    [{...draft.changes[0], presentation: {...draft.changes[0].presentation, mode: "ride"}}, /No gallery preview ride/],
    [{...draft.changes[0], presentation: {...draft.changes[0].presentation, card: "wizard-nobody"}}, /Unknown presentation card/],
    [{...draft.changes[0], presentation: {...draft.changes[0].presentation, contact: ""}}, /contact change must be non-empty/],
  ];
  for (const [change, error] of cases) {
    const path = join(dir, "bad.json");
    writeFileSync(path, JSON.stringify({...draft, changes: [change]}));
    const result = review(root, "review", path);
    assert.equal(result.status, 1);
    assert.match(result.stderr, error);
  }
});
