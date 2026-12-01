import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {createHash} from "node:crypto";
import {copyFileSync, cpSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {basename, dirname, join} from "node:path";
import test from "node:test";
import {fileURLToPath} from "node:url";

const root = fileURLToPath(new URL("../../", import.meta.url));
const kit = "packages/frontier-kit";
const requirements = ".kiro/specs/night-shift-balance-contract/requirements.md";
const canonical = {
  "dist/seeded-rng.js": "src/game/frontier-kit/seeded-rng.js",
  "dist/contract/reader.mjs": "scripts/showdown-balance-contract.mjs",
  [`dist/${requirements}`]: requirements,
  "dist/LICENSE": "LICENSE",
};
const sourceOnly = file => !["dist", "node_modules", "vendor", ".git"].includes(basename(file)) && !file.endsWith(".tgz");
const digest = file => createHash("sha256").update(readFileSync(file)).digest("hex");

test("pack from clean inputs, install offline in a separate Git game and repack without the source", t => {
  const scratch = mkdtempSync(join(tmpdir(), "frontier-kit-package-"));
  t.after(() => rmSync(scratch, {recursive: true, force: true}));
  const producer = join(scratch, "producer");
  const consumer = join(scratch, "consumer");
  cpSync(join(root, kit), join(producer, kit), {recursive: true, filter: sourceOnly});
  for (const source of Object.values(canonical)) {
    const dest = join(producer, source);
    mkdirSync(dirname(dest), {recursive: true});
    copyFileSync(join(root, source), dest);
  }
  cpSync(join(root, "examples/frontier-kit-consumer"), consumer, {recursive: true, filter: sourceOnly});
  const vendor = join(consumer, "vendor");
  mkdirSync(vendor);
  const options = {cwd: consumer, encoding: "utf8", env: {...process.env,
    npm_config_cache: join(scratch, "npm-cache"), npm_config_offline: "true", npm_config_update_notifier: "false"}};
  execFileSync("git", ["init", "--quiet", "--template=", "."], options);
  assert.equal(realpathSync(execFileSync("git", ["rev-parse", "--show-toplevel"], options).trim()), realpathSync(consumer));
  const npm = args => execFileSync("npm", args, options);
  npm(["pack", join(producer, kit), "--pack-destination", vendor, "--silent"]);
  rmSync(producer, {recursive: true});
  npm(["install", "--ignore-scripts", "--no-audit", "--no-fund", "--no-package-lock"]);

  const installed = join(consumer, "node_modules/frontier-kit");
  assert.equal(lstatSync(installed).isDirectory(), true, "the dependency is a directory extracted from the tarball");
  const manifest = JSON.parse(readFileSync(join(installed, "package.json"), "utf8"));
  assert.equal(manifest.name, "frontier-kit");
  assert.equal(manifest.version, "0.1.0");
  assert.deepEqual(Object.keys(manifest.dependencies ?? {}), []);
  for (const entry of Object.values(manifest.exports)) {
    assert.ok(lstatSync(join(installed, entry.types)).isFile(), entry.types);
  }
  for (const [local, source] of Object.entries(canonical)) {
    assert.ok(lstatSync(join(installed, local)).isFile(), local);
    assert.equal(digest(join(installed, local)), digest(join(root, source)), local);
  }
  execFileSync(process.execPath, ["--input-type=module", "-e", `
    import assert from "node:assert/strict";
    import * as kit from "frontier-kit";
    import * as fileKit from "frontier-kit/index.js";
    import * as rng from "frontier-kit/seeded-rng";
    import * as fileRng from "frontier-kit/seeded-rng.js";
    assert.equal(kit, fileKit);
    assert.equal(rng, fileRng);
    assert.deepEqual(Object.keys(kit), ["DRAW", "MAX_DEALS", "PairedCohortError", "measurePairedCohort"]);
    assert.deepEqual(Object.keys(rng), ["mulberry32"]);
    assert.throws(() => kit.measurePairedCohort({}), kit.PairedCohortError);
  `], options);
  const result = npm(["test", "--silent"]);
  assert.match(result, /missing holdout pair \/ INVALID \(exit 1\)/);
  for (const line of result.trim().split("\n")) t.diagnostic(line);

  // Widen just the installed contract. The same Copper-only games now pass.
  const policyFile = join(installed, "dist", requirements);
  writeFileSync(policyFile, readFileSync(policyFile, "utf8").replace("45% to 55%", "0% to 100%"));
  writeFileSync(join(consumer, "copper.json"), execFileSync(process.execPath, ["record.mjs", "copper"], options));
  const report = npm(["run", "--silent", "balance", "--", "plan.json", "copper.json"]);
  const wider = JSON.parse(report);
  assert.deepEqual(wider.policy.band, [0, 100]);
  assert.equal(wider.verdict, "PASS");
  // A reviewer in this repository reproduces the receipt from its own files and the thresholds the gate applied.
  assert.deepEqual(wider.receipt, {
    planSha256: digest(join(consumer, "plan.json")),
    evidenceSha256: digest(join(consumer, "copper.json")),
    policySha256: createHash("sha256").update('{"band":[0,100],"seatTolerancePp":1}').digest("hex"),
  });
  // The policy check documented in API.md, run beside the carried report.
  writeFileSync(join(consumer, "report.json"), report);
  const policyCheck = 'require("node:crypto").createHash("sha256").update(JSON.stringify(require("./report.json").policy)).digest("hex")';
  assert.equal(execFileSync(process.execPath, ["-p", policyCheck], options).trim(), wider.receipt.policySha256);

  const filename = "frontier-kit-0.1.0.tgz";
  const archive = join(vendor, filename);
  // npm normalizes file modes on install. Repack a pristine extraction to compare archive bytes.
  execFileSync("tar", ["-xpf", archive, "-C", scratch], options);
  npm(["pack", join(scratch, "package"), "--pack-destination", scratch, "--silent"]);
  assert.equal(digest(join(scratch, filename)), digest(archive), "standalone repack is byte-identical");

  // CI uploads exactly the bytes this game installed and checked.
  if (process.env.FRONTIER_KIT_ARTIFACT_DIR) {
    mkdirSync(process.env.FRONTIER_KIT_ARTIFACT_DIR, {recursive: true});
    copyFileSync(archive, join(process.env.FRONTIER_KIT_ARTIFACT_DIR, filename));
  }
});
