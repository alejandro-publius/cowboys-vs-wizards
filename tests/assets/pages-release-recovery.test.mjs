import {waitForPagesArtifact} from "../../scripts/read-pages-artifact.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {createHash} from "node:crypto";
import {copyFile, link, lstat, mkdir, mkdtemp, readFile, rm, symlink, writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import path from "node:path";
import {checkedArtifact, checkDownload, checkReleaseRun} from "../../scripts/pages-release-origin.mjs";
import {packRehearsal, restoreRelease, treeManifest} from "../../scripts/pages-release.mjs";
import {writeBuildIdentity} from "../../scripts/write-build-identity.mjs";

const prior = "a".repeat(40), candidate = "b".repeat(40);
const hash = data => createHash("sha256").update(data).digest("hex");
const absent = file => assert.rejects(lstat(file), {code: "ENOENT"});

async function release(t) {
  const work = await mkdtemp(path.join(tmpdir(), "pages-release-test-"));
  t.after(() => rm(work, {recursive: true, force: true}));
  const tree = path.join(work, "staged"), receipt = path.join(work, "receipt");
  const output = path.join(work, "restored");
  for (const dir of ["3d", "replay", ".well-known", "empty"]) await mkdir(path.join(tree, dir), {recursive: true});
  for (const file of ["index.html", "3d/index.html"]) await writeFile(path.join(tree, file), "Showdown\n");
  await writeFile(path.join(tree, "replay/new route.js"), Buffer.from([0, 10, 127, 255]));
  await writeFile(path.join(tree, ".well-known/empty.txt"), "");
  await writeBuildIdentity({dir: tree, commit: prior});
  const manifest = await packRehearsal(tree, prior, receipt);
  const archive = path.join(receipt, "artifact.tar"), record = path.join(receipt, "manifest.json");
  const restore = (commit = prior) => restoreRelease(archive, record, commit, output);
  const repack = (...members) => execFileSync("tar", ["-cf", archive, "-C", tree, ...members], {
    env: {...process.env, LC_ALL: "C", COPYFILE_DISABLE: "1"},
  });
  return {tree, receipt, output, manifest, archive, record, restore, repack};
}

test("every tested path and byte, including a new route, dotfile and empty directory, survives a restore", async t => {
  const r = await release(t);
  assert.deepEqual(r.manifest.files.map(f => f.path), [".well-known/empty.txt", "3d/index.html", "build.json", "index.html", "replay/new route.js"]);
  assert.deepEqual(r.manifest.directories, [".well-known", "3d", "empty", "replay"]);
  assert.equal(r.manifest.files.at(-1).sha256, hash(Buffer.from([0, 10, 127, 255])));
  await rm(r.tree, {recursive: true});
  assert.deepEqual(await r.restore(), r.manifest);
  assert.deepEqual(await readFile(path.join(r.output, "replay/new route.js")), Buffer.from([0, 10, 127, 255]));
  await assert.rejects(r.restore(), {code: "EEXIST"});
});

test("wrong requested revision and a relabeled manifest both refuse the artifact", async t => {
  const r = await release(t);
  await assert.rejects(r.restore(candidate), /release manifest commit/);
  await writeFile(r.record, JSON.stringify({...r.manifest, commit: candidate}));
  await assert.rejects(r.restore(candidate), /build.json commit/);
  await absent(r.output);
});

test("a same-size change outside the root HTML fails its file digest and removes the partial restore", async t => {
  const r = await release(t);
  await writeFile(path.join(r.tree, "replay/new route.js"), Buffer.from([0, 11, 127, 255]));
  r.repack(".");
  await assert.rejects(r.restore(), /sha256: replay\/new route.js/);
  await absent(r.output);
});

test("omitted, additional and duplicate archive entries are refused", async t => {
  const r = await release(t);
  // Separate inodes keep tar from encoding the second entry as a hard link.
  const duplicateDir = path.join(r.receipt, "duplicate");
  await mkdir(duplicateDir);
  await copyFile(path.join(r.tree, "index.html"), path.join(duplicateDir, "index.html"));
  r.repack(".", "-C", duplicateDir, "./index.html");
  await assert.rejects(r.restore(), /Duplicate tar member/);
  await writeFile(path.join(r.tree, "extra"), "extra");
  r.repack(".");
  await assert.rejects(r.restore(), /archived file list/);
  await rm(path.join(r.tree, "extra"));
  await rm(path.join(r.tree, ".well-known/empty.txt"));
  r.repack(".");
  await assert.rejects(r.restore(), /archived file list/);
  await absent(r.output);
});

test("file, directory and hard links are refused in the staged tree and in a tar", async t => {
  const r = await release(t);
  for (const [type, target] of [["symlink", "index.html"], ["symlink", "replay"], ["hardlink", "index.html"]]) {
    const where = path.join(r.tree, "alias");
    if (type === "symlink") await symlink(target, where);
    else await link(path.join(r.tree, target), where);
    await assert.rejects(treeManifest(r.tree, prior), /regular/);
    r.repack(".");
    await assert.rejects(r.restore(), /Unsupported tar member type/);
    await absent(r.output);
    await rm(where);
  }
});

test("linked tar or receipt inputs and an inconsistent /3d/ identity are refused", async t => {
  const r = await release(t);
  const alias = path.join(r.receipt, "alias");
  await symlink(r.record, alias);
  await assert.rejects(restoreRelease(r.archive, alias, prior, r.output), /regular/);
  await rm(alias);
  await symlink(r.archive, alias);
  await assert.rejects(restoreRelease(alias, r.record, prior, r.output), /regular/);
  await writeFile(path.join(r.tree, "3d/index.html"), "another app");
  await assert.rejects(treeManifest(r.tree, prior), /3d\/index.html build identity/);
  await absent(r.output);
});

const repo = "example/showdown";
const workflow = {id: 41, path: ".github/workflows/pages.yml"};
const trusted = {id: 7001, workflow_id: workflow.id, path: workflow.path, repository: {full_name: repo},
  head_repository: {full_name: repo}, head_branch: "main", head_sha: prior, event: "push", status: "completed", conclusion: "success", run_attempt: 2};

test("only the specified successful release workflow and commit on this repository's main qualify", () => {
  const check = (run, commit = prior) => checkReleaseRun(run, workflow, repo, "7001", commit);
  check(trusted);
  check({...trusted, event: "workflow_dispatch"});
  assert.throws(() => check(trusted, candidate), /source run commit/);
  for (const override of [
    {id: 7002}, {workflow_id: 40}, {path: ".github/workflows/ci.yml"}, {repository: {full_name: "other/repo"}},
    {head_repository: {full_name: "fork/showdown"}}, {head_branch: "topic"}, {event: "pull_request"},
    {status: "in_progress"}, {conclusion: "failure"},
  ]) assert.throws(() => check({...trusted, ...override}));
});

test("artifact origin requires one live named artifact and a matching service SHA-256", () => {
  const bytes = Buffer.from("retained tar"), name = "showdown-pages.tar";
  const artifact = {id: 73, name, expired: false, digest: "sha256:" + hash(bytes)};
  const list = a => ({total_count: 1, artifacts: [a]});
  assert.deepEqual(checkedArtifact(list(artifact), name), {id: 73, digest: hash(bytes)});
  checkDownload(bytes, hash(bytes), name);
  assert.throws(() => checkDownload(Buffer.from("tampered tar"), hash(bytes), name), /GitHub artifact digest/);
  for (const override of [{expired: true}, {name: "github-pages"}, {digest: null}, {digest: "md5:111"}, {id: -1}]) {
    assert.throws(() => checkedArtifact(list({...artifact, ...override}), name));
  }
  assert.throws(() => checkedArtifact({total_count: 0, artifacts: []}, name));
  assert.throws(() => checkedArtifact({total_count: 2, artifacts: [artifact, artifact]}, name));
});

test("readback retries an artifact that has not propagated and fails promptly on forbidden access", async () => {
  const statuses = [404, 404, 200];
  let waits = 0;
  const wait = async () => { waits++; };
  const response = await waitForPagesArtifact(async () => new Response(null, {status: statuses.shift()}), wait);
  assert.equal(response.status, 200);
  assert.equal(waits, 2);
  await assert.rejects(waitForPagesArtifact(async () => new Response(null, {status: 403}), wait), /HTTP 403 after 1 attempt/);
  assert.equal(waits, 2);
  await assert.rejects(waitForPagesArtifact(async () => new Response(null, {status: 404}), wait), /HTTP 404 after 6 attempt/);
  assert.equal(waits, 7);
});
