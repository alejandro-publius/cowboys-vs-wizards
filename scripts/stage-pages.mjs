// Stages the whole GitHub Pages tree in dist/web/, the same way locally and in .github/workflows/pages.yml.
// Usage: node scripts/stage-pages.mjs [--commit <40 hex>]
//   /            retro illustrated Showdown title with Campaign, Even Fight, Attacks, and Camp
//   /graybox/    the same game with the lightweight board and direct Camp entry
//   /showdown/   the full Showdown reference page, from prototypes/showdown/build.mjs
//   /replay/     the standalone Replay Inspector with the two pinned Billy engines
//   /3d/         the same illustrated build as /, including direct query links
//   /poker/      Boot Hill Poker, the second game: the five browser files of
//                apps/boot-hill-poker/ copied as is (index.html with inline CSS, app.js and its
//                imports controls.js, render.js, engine.js); cli.mjs, tests and README stay source-only.
//                The import map loads the shared RNG staged beside them. The Camp saloon links here from / and /3d/.
//   /kit/        Frontier Kit, the offline Switchyard starter and their SHA-256 checksums
//   /unity-handoff/   recorded Rune Cannon comparison and downloadable Unity replay sample
//   /playtests/arcs/  standalone regional deck playtest, also playable offline
//   /demo-atlas/  numbered screenshots and controls from the illustrated release
//   /trailer/ and /docs/submission/one-point/  redirects to the Billy replay
//   /build.json  with --commit: the release identity of /index.html (scripts/write-build-identity.mjs)
// dist/web/ is deleted first, so nothing from an earlier layout survives.
import {spawnSync} from "node:child_process";
import {createHash} from "node:crypto";
import {cp, mkdir, readFile, rm, writeFile} from "node:fs/promises";
import {fileURLToPath} from "node:url";
import {stageFrontierKit} from "./stage-frontier-kit.mjs";
import {stageUnityHandoff} from "./stage-unity-handoff.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const web = new URL("../dist/web/", import.meta.url);
const POKER_SOURCE = new URL("../apps/boot-hill-poker/", import.meta.url);
const POKER_FILES = ["index.html", "app.js", "controls.js", "render.js", "engine.js"];
const args = process.argv.slice(2);
const commit = args[0] === "--commit" ? args[1] : undefined;
if (args.length && (args.length !== 2 || commit === undefined)) {
  console.error("usage: node scripts/stage-pages.mjs [--commit <40 hex>]");
  process.exit(2);
}
const run = (...cmd) => {
  console.log(`$ node ${cmd.join(" ")}`);
  const result = spawnSync(process.execPath, cmd, {cwd: root, stdio: "inherit"});
  if (result.status !== 0) process.exit(result.status ?? 1);
};
await rm(web, {recursive: true, force: true});
run("scripts/build-graybox.mjs", "--hosted");
await mkdir(new URL("graybox/", web), {recursive: true});
await cp(new URL("index.html", web), new URL("graybox/index.html", web));
run("scripts/build-graybox.mjs", "--diorama", "--contest", "--external-music");
await cp(new URL("../dist/cowboys-vs-wizards-showdown-3d.html", import.meta.url), new URL("index.html", web));
await mkdir(new URL("3d/", web), {recursive: true});
await cp(new URL("index.html", web), new URL("3d/index.html", web));
await cp(new URL("../assets/audio/battlefields/", import.meta.url), new URL("music/", web), {recursive: true});
run("prototypes/showdown/build.mjs");
await mkdir(new URL("showdown/", web), {recursive: true});
await cp(new URL("../dist/showdown.html", import.meta.url), new URL("showdown/index.html", web));
run("apps/replay-inspector/build.mjs");
await mkdir(new URL("replay/", web), {recursive: true});
await cp(new URL("../dist/replay/index.html", import.meta.url), new URL("replay/index.html", web));
await mkdir(new URL("poker/", web), {recursive: true});
for (const name of POKER_FILES) await cp(new URL(name, POKER_SOURCE), new URL(`poker/${name}`, web));
await mkdir(new URL("poker/frontier-kit/", web), {recursive: true});
await cp(new URL("../src/game/frontier-kit/seeded-rng.js", import.meta.url), new URL("poker/frontier-kit/seeded-rng.js", web));
await cp(new URL("../docs/media/showdown-readme-title.webp", import.meta.url), new URL("showdown-preview.webp", web));
await stageUnityHandoff(web);
for (const [source, route] of [["trailer/", "trailer/"], ["one-point/", "docs/submission/one-point/"]]) {
  await mkdir(new URL(route, web), {recursive: true});
  await cp(new URL(`../docs/submission/${source}index.html`, import.meta.url), new URL(`${route}index.html`, web));
}
await cp(new URL("../experiments/arc-playtest/Showdown_Arc_Playtest.html", import.meta.url), new URL("playtests/arcs/index.html", web));
const atlas = new URL("../docs/demo-atlas/", import.meta.url);
for (const entry of ["index.html", "coverage.json", "screens/"]) {
  await cp(new URL(entry, atlas), new URL(`demo-atlas/${entry}`, web), {recursive: true});
}
await stageFrontierKit({repo: root, output: fileURLToPath(new URL("kit/", web))});
if (commit !== undefined) run("scripts/write-build-identity.mjs", "--commit", commit, "--dir", "dist/web");
const digest = createHash("sha256").update(await readFile(new URL("index.html", web))).digest("hex");
console.log(`Staged illustrated Showdown at / and /3d/, with /graybox/, /showdown/, /poker/ and /replay/. Root HTML SHA-256 ${digest}`);
