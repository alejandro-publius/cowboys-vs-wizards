// Exercise only the public downloads, from a staged kit directory or from the project's Pages URL.
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {createHash} from "node:crypto";
import {createServer} from "node:http";
import {existsSync} from "node:fs";
import {mkdir, mkdtemp, readFile, rm, writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join, resolve} from "node:path";

const names = ["frontier-kit.tgz", "switchyard-draft.tgz"];
const basePath = "/cowboys-vs-wizards/kit/";
const target = process.argv[2] ?? "dist/web/kit";
const scratch = await mkdtemp(join(tmpdir(), "frontier-download-"));
const hash = bytes => createHash("sha256").update(bytes).digest("hex");
const manifest = async file => JSON.parse(await readFile(file, "utf8"));

function run(cwd, command, args) {
  return execFileSync(command, args, {
    cwd, encoding: "utf8", env: {...process.env, npm_config_cache: `${cwd}-npm-cache`,
      npm_config_userconfig: join(scratch, "empty-npmrc"), npm_config_offline: "true", npm_config_update_notifier: "false"},
  });
}

let server;
try {
  let base = new URL(basePath, "https://alejandro-publius.github.io");
  if (target !== "--live") {
    const files = new Map([...names, "SHA256SUMS"].map(name => [basePath + name, resolve(target, name)]));
    server = createServer(async (req, res) => {
      const file = files.get(req.url);
      if (!file) return res.writeHead(404).end();
      try { res.end(await readFile(file)); } catch { res.writeHead(404).end(); }
    });
    await new Promise((resolve, reject) => {
      server.once("error", reject);
      server.listen(0, "127.0.0.1", resolve);
    });
    base = new URL(basePath, `http://127.0.0.1:${server.address().port}`);
  }
  async function download(name) {
    const response = await fetch(new URL(name, base), {signal: AbortSignal.timeout(30_000)});
    assert.equal(response.status, 200, response.url);
    return Buffer.from(await response.arrayBuffer());
  }
  const sums = await download("SHA256SUMS");
  const expected = [];
  for (const name of names) {
    const bytes = await download(name);
    expected.push(`${hash(bytes)}  ${name}`);
    await writeFile(join(scratch, name), bytes);
  }
  assert.equal(sums.toString("utf8"), expected.join("\n") + "\n");
  console.log(expected.join("\n"));

  const alone = join(scratch, "standalone");
  await mkdir(alone);
  await writeFile(join(alone, "package.json"), '{"name":"kit-probe","private":true,"type":"module"}');
  const install = ["install", "--offline", "--ignore-scripts", "--no-audit", "--no-fund", "--no-package-lock"];
  const archive = join(scratch, names[0]);
  run(alone, "npm", [...install, archive]);
  run(alone, process.execPath, ["--input-type=module", "-e", `
    import assert from "node:assert/strict";
    import {measurePairedCohort} from "frontier-kit";
    import {mulberry32} from "frontier-kit/seeded-rng";
    assert.equal(typeof measurePairedCohort, "function");
    assert.equal(mulberry32(7)(), mulberry32(7)());`]);
  const kit = await manifest(join(alone, "node_modules/frontier-kit/package.json"));

  run(scratch, "tar", ["-xzf", names[1]]);
  const starter = join(scratch, "switchyard-draft");
  const game = await manifest(join(starter, "package.json"));
  assert.equal(game.name, "switchyard-draft");
  assert.equal(existsSync(join(starter, "node_modules")), false);
  const vendor = `vendor/frontier-kit-${kit.version}.tgz`;
  assert.equal(game.dependencies["frontier-kit"], `file:${vendor}`);
  assert.deepEqual(await readFile(join(starter, vendor)), await readFile(archive));
  run(starter, "npm", install);
  const results = run(starter, "npm", ["test", "--silent"]);
  for (const outcome of ["PASS (exit 0)", "REJECT (exit 2)", "INVALID (exit 1)"]) {
    assert.ok(results.includes(outcome), outcome);
  }
  process.stdout.write(results);
} finally {
  server?.close();
  server?.closeAllConnections();
  await rm(scratch, {recursive: true, force: true});
}
