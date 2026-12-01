import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {mkdir, open, rm, writeFile} from "node:fs/promises";
import path from "node:path";
import {setTimeout as delay} from "node:timers/promises";
import {fileURLToPath} from "node:url";
import {checkDownload} from "./pages-release-origin.mjs";
import {DIGEST_PATTERN} from "./write-build-identity.mjs";

// Artifact metadata and downloads can return 404 immediately after the upload finalizes.
export async function waitForPagesArtifact(request, wait = () => delay(2000)) {
  const attempts = 6;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    const response = await request();
    if (response.ok) return response;
    await response.body?.cancel();
    if (response.status !== 404 || attempt === attempts) {
      throw new Error(`Pages artifact request returned HTTP ${response.status} after ${attempt} attempt(s)`);
    }
    await wait();
  }
}

async function readDelivery(artifactId, destination) {
  const {GITHUB_API_URL, GITHUB_REPOSITORY, GITHUB_RUN_ID, GH_TOKEN} = process.env;
  assert.match(artifactId, /^[1-9][0-9]*$/, "uploaded Pages artifact ID");
  assert.ok(GH_TOKEN, "GitHub Actions read token");
  const url = `${GITHUB_API_URL}/repos/${GITHUB_REPOSITORY}/actions/artifacts/${artifactId}`;
  const get = suffix => waitForPagesArtifact(() => fetch(url + suffix, {
    headers: {Accept: "application/vnd.github+json", Authorization: `Bearer ${GH_TOKEN}`},
    signal: AbortSignal.timeout(15000),
  }));

  const artifact = await (await get("")).json();
  assert.equal(String(artifact.id), artifactId, "artifact ID");
  assert.equal(artifact.name, "github-pages", "Pages artifact name");
  assert.equal(artifact.expired, false, "Pages artifact is available");
  if (artifact.workflow_run) assert.equal(String(artifact.workflow_run.id), GITHUB_RUN_ID, "current workflow run");
  const digest = artifact.digest?.match(/^sha256:(.*)$/)?.[1];
  assert.ok(digest && DIGEST_PATTERN.test(digest), "GitHub Pages ZIP digest");
  const bytes = Buffer.from(await (await get("/zip")).arrayBuffer());
  checkDownload(bytes, digest, "github-pages");

  await mkdir(destination);
  const zip = path.join(destination, "delivery.zip");
  try {
    await writeFile(zip, bytes, {flag: "wx"});
    const tar = await open(path.join(destination, "artifact.tar"), "wx");
    try {
      execFileSync("unzip", ["-p", zip, "artifact.tar"], {stdio: ["ignore", tar.fd, "inherit"], timeout: 30000});
    } finally {
      await tar.close();
    }
    await rm(zip);
  } catch (error) {
    await rm(destination, {recursive: true, force: true});
    throw error;
  }
  console.log(`Read back Pages artifact ${artifactId}, sha256 ${digest}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [artifactId, destination] = process.argv.slice(2);
  assert.ok(artifactId && destination && process.argv.length === 4, "Usage: read-pages-artifact.mjs ARTIFACT_ID NEW_DIRECTORY");
  await readDelivery(artifactId, destination);
}
