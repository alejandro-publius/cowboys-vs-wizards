import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {mkdtemp, rm, writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import test from "node:test";
import {fileURLToPath} from "node:url";
import {repeatedAssets} from "../../scripts/check-embedded-assets.mjs";

const first = Buffer.alloc(20 * 1024, 42);
const second = Buffer.from(first);
second[second.length - 1] = 43;
const js = bytes => `const art = "${bytes.toString("base64")}";`;
const css = bytes => `url('data:image/webp;base64,${bytes.toString("base64")}')`;

test("an embedded image repeated across CSS and JavaScript is counted in full", () => {
  const result = repeatedAssets(css(first) + js(first));
  assert.equal(result.length, 1);
  assert.equal(result[0].bytes, first.length);
  assert.equal(result[0].copies, 2);
});

test("matching prefixes and tiny literals pass", () => {
  const page = js(first) + css(second) + js(Buffer.alloc(48)) + js(Buffer.alloc(48));
  assert.deepEqual(repeatedAssets(page), []);
});

test("the command checks identical pages independently", async t => {
  const dir = await mkdtemp(join(tmpdir(), "showdown-embedded-assets-"));
  t.after(() => rm(dir, {recursive: true, force: true}));
  const root = join(dir, "root.html"), alias = join(dir, "alias.html");
  const command = fileURLToPath(new URL("../../scripts/check-embedded-assets.mjs", import.meta.url));
  await Promise.all([writeFile(root, js(first)), writeFile(alias, js(first))]);
  const check = () => spawnSync(process.execPath, [command, root, alias], {encoding: "utf8"});
  const passed = check();
  assert.equal(passed.status, 0, passed.stderr);
  await writeFile(alias, js(first) + css(first));
  const failed = check();
  assert.equal(failed.status, 1);
  assert.ok(failed.stderr.includes(alias));
  assert.ok(!failed.stderr.includes(root));
});
