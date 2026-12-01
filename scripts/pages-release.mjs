// Record the staged tree, or verify the Pages action's artifact.tar against that record.
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {createHash} from "node:crypto";
import {appendFile, lstat, mkdir, readFile, readdir, realpath, rm, writeFile} from "node:fs/promises";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {COMMIT_PATTERN, validateManifest} from "./write-build-identity.mjs";

const sha256 = bytes => createHash("sha256").update(bytes).digest("hex");
const tarEnv = {...process.env, LC_ALL: "C", COPYFILE_DISABLE: "1"};
const comparePath = (a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0;

function checkPath(name) {
  for (const part of name.split("/")) {
    // The tar member must be a literal on both GNU and BSD tar. Avoid glob and escape syntax.
    if (!part || /[\x00-\x1f\x7f\\*?\[\]]/.test(part) || [".", "..", ".git", ".github"].includes(part)) {
      throw new Error(`Unsafe or unsupported Pages path: ${JSON.stringify(name)}`);
    }
  }
}

async function regular(file) {
  const stat = await lstat(file);
  assert.ok(stat.isFile() && stat.nlink === 1, `Expected one regular file without links: ${file}`);
  return stat;
}

export async function treeManifest(tree, commit) {
  assert.match(commit, COMMIT_PATTERN, "expected full release commit");
  const directories = [], files = [];
  async function visit(dir) {
    assert.ok((await lstat(path.join(tree, dir))).isDirectory(), `Expected a real directory: ${dir || tree}`);
    for (const entry of await readdir(path.join(tree, dir), {withFileTypes: true})) {
      const name = path.posix.join(dir, entry.name);
      checkPath(name);
      if (entry.isDirectory()) {
        directories.push(name);
        await visit(name);
      } else {
        const file = path.join(tree, name);
        await regular(file);
        const bytes = await readFile(file);
        files.push({path: name, bytes: bytes.length, sha256: sha256(bytes)});
      }
    }
  }
  await visit("");
  const identity = validateManifest(JSON.parse(await readFile(path.join(tree, "build.json"), "utf8")));
  assert.equal(identity.commit, commit, "build.json commit");
  for (const name of ["index.html", "3d/index.html"]) {
    assert.equal(files.find(file => file.path === name)?.sha256, identity.indexHtmlSha256, `${name} build identity`);
  }
  return {version: 1, commit, directories: directories.sort(), files: files.sort(comparePath)};
}

// Use the system tar as a reader. Only stdout reaches an explicitly validated regular file.
// tar never creates paths, applies archive modes or follows links during a restore.
function tarList(archive, flags) {
  const output = execFileSync("tar", [flags, archive], {env: tarEnv, encoding: "utf8"});
  return output.replace(/\n$/, "").split("\n");
}

function members(archive) {
  const names = tarList(archive, "-tf");
  const details = tarList(archive, "-tvf");
  assert.equal(names.length, details.length, "ambiguous tar member listing");
  const seen = new Set(), files = [], directories = [];
  for (const [i, member] of names.entries()) {
    const type = details[i][0];
    assert.ok(type === "-" || type === "d", `Unsupported tar member type ${type}: ${member}`);
    if (type === "d" && (member === "./" || member === ".")) {
      assert.ok(!seen.has("."), "Duplicate tar root");
      seen.add(".");
      continue;
    }
    const relative = member.replace(/^\.\//, "");
    const name = type === "d" ? relative.replace(/\/$/, "") : relative;
    checkPath(name);
    assert.ok(!seen.has(name), `Duplicate tar member: ${name}`);
    seen.add(name);
    if (type === "d") directories.push(name);
    else files.push({path: name, member});
  }
  return {directories: directories.sort(), files: files.sort(comparePath)};
}

export async function restoreRelease(archive, manifestFile, commit, destination) {
  assert.match(commit, COMMIT_PATTERN, "expected full release commit");
  await regular(archive);
  await regular(manifestFile);
  const manifest = JSON.parse(await readFile(manifestFile, "utf8"));
  assert.equal(manifest.version, 1, "release manifest version");
  assert.equal(manifest.commit, commit, "release manifest commit");
  const listed = members(archive);
  assert.deepEqual(listed.directories, manifest.directories, "archived directory list");
  assert.deepEqual(listed.files.map(f => f.path), manifest.files.map(f => f.path), "archived file list");

  await mkdir(destination); // Exclusive, including against a pre-existing link or a partial restore.
  try {
    for (const dir of listed.directories) await mkdir(path.join(destination, dir));
    for (const [i, file] of listed.files.entries()) {
      const expected = manifest.files[i];
      assert.ok(Number.isSafeInteger(expected.bytes) && expected.bytes >= 0, `Invalid size: ${file.path}`);
      const bytes = execFileSync("tar", ["-xOf", archive, "--", file.member], {
        env: tarEnv, maxBuffer: Math.max(1, expected.bytes),
      });
      assert.equal(bytes.length, expected.bytes, `size: ${file.path}`);
      assert.equal(sha256(bytes), expected.sha256, `sha256: ${file.path}`);
      await writeFile(path.join(destination, file.path), bytes, {flag: "wx"});
    }
    const actual = await treeManifest(destination, commit);
    assert.deepEqual(actual, manifest, "restored Pages tree and build identity");
    return actual;
  } catch (error) {
    await rm(destination, {recursive: true, force: true});
    throw error;
  }
}

export async function recordRelease(tree, commit, output) {
  const physicalOutput = path.join(await realpath(path.dirname(output)), path.basename(output));
  const relative = path.relative(await realpath(tree), physicalOutput);
  assert.ok(relative === ".." || relative.startsWith(".." + path.sep), "write the manifest outside the Pages tree");
  const manifest = await treeManifest(tree, commit);
  await writeFile(output, JSON.stringify(manifest, null, 2) + "\n", {flag: "wx"});
  return manifest;
}

// Local equivalent of the two release downloads. CI retains the Pages action's actual tar.
export async function packRehearsal(tree, commit, directory) {
  await mkdir(directory);
  try {
    const manifest = await recordRelease(tree, commit, path.join(directory, "manifest.json"));
    execFileSync("tar", ["-cf", path.resolve(directory, "artifact.tar"), "-C", tree, "."], {env: tarEnv});
    return manifest;
  } catch (error) {
    await rm(directory, {recursive: true, force: true});
    throw error;
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [command, ...args] = process.argv.slice(2);
  let manifest;
  if (command === "record" && args.length === 3) manifest = await recordRelease(...args);
  else if (command === "pack" && args.length === 3) manifest = await packRehearsal(...args);
  else if (command === "restore" && args.length === 4) manifest = await restoreRelease(...args);
  else throw new Error("Usage: pages-release.mjs record TREE COMMIT MANIFEST | pack TREE COMMIT NEW_DIRECTORY | restore TAR MANIFEST COMMIT NEW_DIRECTORY");
  const digest = manifest.files.find(file => file.path === "index.html").sha256;
  console.log(`${command}: ${manifest.commit}, ${manifest.files.length} files, index.html sha256 ${digest}`);
  if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, `html_sha256=${digest}\n`);
}
