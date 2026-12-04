// Reproduce the eight recorded responses against the original installable kit.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const branch = "7d3df2bab010b19debe3f9fa1952de5ba5b3ed8b";
const project = execFileSync("git", ["rev-parse", "--show-toplevel"], { cwd: here, encoding: "utf8" }).trim();
const work = mkdtempSync(join(tmpdir(), "frontier-cold-adoption-"));
const src = join(work, "checkout"),
  consumer = join(work, "consumer"),
  toolchain = join(work, "toolchain");
const quiet = (command, args, cwd) =>
  execFileSync(command, args, {
    cwd,
    stdio: "inherit",
    env: { ...process.env, npm_config_update_notifier: "false" },
  });
const install = ["install", "--ignore-scripts", "--no-fund", "--no-audit"];
try {
  quiet("git", ["clone", "--quiet", "--shared", "--no-checkout", project, src], work);
  // Poker has moved since the pinned revision, so check out its directory as that revision names it.
  const tree = execFileSync("git", ["ls-tree", "-r", "--name-only", branch], { cwd: src, encoding: "utf8" });
  const pokerEngines = tree.split("\n").filter((p) => p.endsWith("/boot-hill-poker/engine.js"));
  assert.equal(pokerEngines.length, 1, "expected one Poker engine at the pinned revision");
  quiet("git", ["sparse-checkout", "init", "--cone"], src);
  quiet(
    "git",
    [
      "sparse-checkout",
      "set",
      "packages/frontier-kit",
      "examples/frontier-kit-consumer",
      dirname(pokerEngines[0]),
      "src/game/frontier-kit",
      "scripts",
      ".kiro/specs/night-shift-balance-contract",
    ],
    src,
  );
  quiet("git", ["checkout", "--quiet", "--detach", branch], src);
  for (const dir of [consumer, toolchain]) {
    mkdirSync(dir, { recursive: true });
    writeFileSync(
      join(dir, "package.json"),
      JSON.stringify({ name: "frontier-cold-adoption", private: true, type: "module" }),
    );
  }
  quiet(
    "npm",
    ["pack", "./packages/frontier-kit", "--offline", "--pack-destination", consumer, "--silent"],
    src,
  );
  quiet("npm", [...install, "--offline", "./frontier-kit-0.1.0.tgz"], consumer);
  // Only the scoring tools may need downloads. Frontier Kit's independent install is offline.
  quiet("npm", [...install, "--save-exact", "quickjs-emscripten@0.31.0", "esbuild@0.28.2"], toolchain);
  quiet(process.execPath, [join(here, "prepare.mjs"), src, work, here], work);
  const actual = JSON.parse(readFileSync(join(work, "frozen", "manifest.json"), "utf8"));
  const frozen = JSON.parse(readFileSync(join(here, "freeze.json"), "utf8"));
  for (const k of [
    "sourceCommit",
    "packageVersion",
    "packageSha256",
    "docsSha256",
    "requestsSha256",
    "oraclesSha256",
  ]) {
    assert.equal(actual[k], frozen[k], k + " changed");
  }
  const expected = JSON.parse(readFileSync(join(here, "score.json"), "utf8"));
  const flags = expected.unscored.length ? ["--partial"] : [];
  quiet(process.execPath, [join(here, "grade.mjs"), work, join(here, "responses.json"), ...flags], work);
  const actualScore = JSON.parse(readFileSync(join(work, "score.json"), "utf8"));
  assert.deepEqual(actualScore, expected);
  console.log("All recorded outcomes reproduced.");
} finally {
  rmSync(work, { recursive: true, force: true });
}
