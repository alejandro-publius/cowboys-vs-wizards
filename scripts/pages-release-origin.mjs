// The rollback job runs this from its main checkout, before processing any downloaded files.
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {createHash} from "node:crypto";
import {mkdir, open, readFile, rm} from "node:fs/promises";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {COMMIT_PATTERN, DIGEST_PATTERN} from "./write-build-identity.mjs";

export function checkReleaseRun(run, workflow, repository, runId, commit) {
  assert.match(commit, COMMIT_PATTERN, "expected prior commit");
  assert.match(runId, /^[1-9][0-9]*$/, "source run ID");
  assert.equal(String(run.id), runId, "source run ID");
  assert.equal(workflow.path, ".github/workflows/pages.yml", "release workflow path");
  assert.ok(Number.isSafeInteger(workflow.id) && workflow.id > 0, "release workflow ID");
  assert.equal(run.workflow_id, workflow.id, "source workflow ID");
  assert.equal(run.path, workflow.path, "source workflow path");
  assert.equal(run.repository?.full_name, repository, "source repository");
  assert.equal(run.head_repository?.full_name, repository, "head repository");
  assert.equal(run.head_branch, "main", "source branch");
  assert.ok(["push", "workflow_dispatch"].includes(run.event), "source release event");
  assert.equal(run.status, "completed", "source run status");
  assert.equal(run.conclusion, "success", "source run conclusion");
  assert.equal(run.head_sha, commit, "source run commit");
  assert.ok(Number.isSafeInteger(run.run_attempt) && run.run_attempt > 0, "source run attempt");
}

export function checkedArtifact(list, name, run) {
  assert.equal(list.total_count, 1, `expected one retained ${name}`);
  assert.equal(list.artifacts.length, 1, `expected one returned ${name}`);
  const [artifact] = list.artifacts;
  assert.equal(artifact.name, name, "recovery artifact name");
  assert.equal(artifact.expired, false, `expired: ${name}`);
  assert.ok(Number.isSafeInteger(artifact.id) && artifact.id > 0, "artifact ID");
  // The endpoint itself is run-scoped. Cross-check the embedded association when GitHub includes it.
  if (artifact.workflow_run) {
    const source = artifact.workflow_run;
    assert.equal(source.id, run.id, "artifact workflow run");
    assert.equal(source.repository_id, run.repository.id, "artifact repository");
    assert.equal(source.head_repository_id, run.head_repository.id, "artifact head repository");
    assert.equal(source.head_branch, run.head_branch, "artifact branch");
    assert.equal(source.head_sha, run.head_sha, "artifact commit");
  }
  const digest = artifact.digest?.match(/^sha256:(.*)$/)?.[1];
  assert.ok(typeof digest === "string" && DIGEST_PATTERN.test(digest), `missing SHA-256: ${name}`);
  return {id: artifact.id, digest};
}

export function checkDownload(bytes, expected, label) {
  assert.equal(createHash("sha256").update(bytes).digest("hex"), expected, `GitHub artifact digest: ${label}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [runId, commit, directory] = process.argv.slice(2);
  assert.equal(process.argv.length, 5, "Usage: pages-release-origin.mjs RUN_ID PRIOR_COMMIT NEW_DIRECTORY");
  assert.match(runId, /^[1-9][0-9]*$/, "source run ID");
  assert.match(commit, COMMIT_PATTERN, "expected prior commit");
  const repository = process.env.GITHUB_REPOSITORY;
  const api = resource => ["api", `repos/${repository}/actions/${resource}`];
  const get = resource => JSON.parse(execFileSync("gh", api(resource), {encoding: "utf8"}));
  const run = get(`runs/${runId}`);
  checkReleaseRun(run, get("workflows/pages.yml"), repository, runId, commit);
  execFileSync("git", ["merge-base", "--is-ancestor", commit, process.env.GITHUB_SHA]);

  await mkdir(directory);
  try {
    for (const [ext, local] of [["tar", "artifact.tar"], ["json", "manifest.json"]]) {
      const name = `showdown-pages.${ext}`;
      // This endpoint is scoped to the authenticated workflow run, including when it has many artifacts.
      const {id, digest} = checkedArtifact(get(`runs/${runId}/artifacts?name=${name}`), name, run);
      const file = path.join(directory, local);
      const handle = await open(file, "wx");
      try {
        // GitHub's download endpoint is named /zip even for a single raw upload (archive: false).
        execFileSync("gh", api(`artifacts/${id}/zip`), {stdio: ["ignore", handle.fd, "inherit"]});
      } finally { await handle.close(); }
      checkDownload(await readFile(file), digest, name);
      console.log(`Verified ${name}, run ${runId}, artifact ${id}, sha256 ${digest}`);
    }
  } catch (error) {
    await rm(directory, {recursive: true, force: true});
    throw error;
  }
}
