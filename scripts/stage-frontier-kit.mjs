import {execFileSync} from "node:child_process";
import {createHash} from "node:crypto";
import {chmod, copyFile, cp, lstat, mkdir, mkdtemp, readFile, readdir, rm, utimes, writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import {basename, dirname, join, relative, resolve, sep} from "node:path";
import {gzipSync} from "node:zlib";

const kitPath = "packages/frontier-kit";
const consumerPath = "examples/frontier-kit-consumer";

async function stageKitArchive(repo, scratch, output) {
  const kit = join(repo, kitPath);
  const stagedRepo = join(scratch, "producer");
  const stagedKit = join(stagedRepo, kitPath);
  const sourceOnly = file => !["dist", "node_modules", "vendor", ".git"].includes(basename(file)) && !file.endsWith(".tgz");
  await cp(kit, stagedKit, {recursive: true, filter: sourceOnly});

  // The package's own prepack writes dist/ beside its sources. Supply external inputs
  // at their original relative paths and run that step only in the disposable copy.
  const inputs = JSON.parse(await readFile(join(kit, "pack-inputs.json"), "utf8"));
  for (const source of Object.values(inputs)) {
    const file = resolve(kit, source);
    const repoPath = relative(repo, file);
    if (repoPath.split(sep)[0] === "..") throw new Error(`Pack input outside the checkout: ${source}`);
    if (relative(kit, file).split(sep)[0] !== "..") continue;
    if (!(await lstat(file)).isFile()) throw new Error(`Expected a regular pack input: ${source}`);
    const target = join(stagedRepo, repoPath);
    await mkdir(dirname(target), {recursive: true});
    await copyFile(file, target);
  }

  const packed = join(scratch, "packed");
  await mkdir(packed);
  execFileSync("npm", ["pack", "--offline", "--ignore-scripts=false", "--pack-destination", packed],
    {cwd: stagedKit, stdio: ["ignore", "pipe", "pipe"]});
  const files = await readdir(packed);
  if (files.length !== 1 || !files[0].endsWith(".tgz")) throw new Error("Expected one npm package");
  await copyFile(join(packed, files[0]), join(output, "frontier-kit.tgz"));
  return files[0];
}

async function stageSwitchyardStarter(repo, scratch, output, kitFilename) {
  const consumer = join(repo, consumerPath);
  const game = "switchyard-draft";
  const pkg = JSON.parse(await readFile(join(consumer, "package.json"), "utf8"));
  if (pkg.name !== game || pkg.dependencies["frontier-kit"] !== `file:vendor/${kitFilename}`) {
    throw new Error(`Switchyard must depend on vendor/${kitFilename}`);
  }
  // Ship the tracked game sources, including new modules it may import, without CI or installed files.
  const tracked = execFileSync("git", ["ls-files", "-z", "--", "."], {cwd: consumer, encoding: "utf8"});
  const source = tracked.split("\0").filter(file => file && !file.endsWith(".tgz") && !["README.md", "LICENSE"].includes(file) &&
    !file.split("/").some(part => part.startsWith(".") || part === "node_modules" || part === "vendor"));
  const paths = source.map(file => [file, join(consumer, file)]);
  paths.push(["LICENSE", join(repo, "LICENSE")], [`vendor/${kitFilename}`, join(output, "frontier-kit.tgz")]);
  const members = [];
  for (const [file, from] of paths) {
    const member = `${game}/${file}`;
    const dest = join(scratch, member);
    if (!(await lstat(from)).isFile()) throw new Error(`Expected a regular starter file: ${file}`);
    await mkdir(dirname(dest), {recursive: true});
    await copyFile(from, dest);
    members.push(member);
  }
  const readme = `${game}/README.md`;
  await writeFile(join(scratch, readme), [
    "# Switchyard Draft", "", "The Frontier Kit package is included in vendor/. With Node 22.18+ and npm, run these commands.", "",
    "```sh", "npm install --offline --ignore-scripts --no-audit --no-fund --no-package-lock", "npm test", "```", "",
    "[Game rules and source](https://github.com/alejandro-publius/cowboys-vs-wizards/tree/main/examples/frontier-kit-consumer)", "",
  ].join("\n"));
  members.push(readme);
  for (const member of members) {
    const file = join(scratch, member);
    await chmod(file, 0o644);
    await utimes(file, 0, 0);
  }
  // ustar omits extended attributes. Normalize headers and list files in the same order on each run.
  const bsd = execFileSync("tar", ["--version"], {encoding: "utf8"}).includes("bsdtar");
  const owner = bsd ? ["--uid", "0", "--gid", "0", "--uname", "root", "--gname", "root"] : ["--owner=root:0", "--group=root:0"];
  const tar = join(scratch, "starter.tar");
  execFileSync("tar", ["-cf", tar, "-b", "1", "--format", "ustar", ...owner, "-C", scratch, "--", ...members.sort()],
    {env: {...process.env, COPYFILE_DISABLE: "1"}});
  await writeFile(join(output, "switchyard-draft.tgz"), gzipSync(await readFile(tar), {level: 9}));
}

export async function stageFrontierKit({repo, output}) {
  const scratch = await mkdtemp(join(tmpdir(), "frontier-kit-stage-"));
  try {
    const delivery = join(scratch, "delivery");
    await mkdir(delivery);
    const kitFilename = await stageKitArchive(repo, scratch, delivery);
    await stageSwitchyardStarter(repo, scratch, delivery, kitFilename);
    const files = ["frontier-kit.tgz", "switchyard-draft.tgz"];
    const sums = [];
    for (const file of files) {
      const bytes = await readFile(join(delivery, file));
      sums.push(`${createHash("sha256").update(bytes).digest("hex")}  ${file}`);
    }
    await mkdir(output, {recursive: true});
    for (const file of files) await copyFile(join(delivery, file), join(output, file));
    await writeFile(join(output, "SHA256SUMS"), sums.join("\n") + "\n");
  } finally {
    await rm(scratch, {recursive: true, force: true});
  }
}
