// Stages the whole GitHub Pages tree in dist/web/, the same way locally and in .github/workflows/pages.yml.
// Usage: node scripts/stage-pages.mjs [--commit <40 hex>]
//   /            retro illustrated Showdown title with Campaign, Even Fight, Attacks, and Camp
//   /graybox/    the same game with the lightweight board and direct Camp entry
//   /showdown/   the full Showdown reference page, from prototypes/showdown/build.mjs
//   /replay/     the standalone Replay Inspector with the two pinned Billy engines
//   /3d/         the same illustrated build as /, including direct query links
//   /poker/      Boot Hill Poker, the experimental second game: the five browser files of
//                experiments/boot-hill-poker/ copied as is (index.html with inline CSS, app.js and its
//                imports controls.js, render.js, engine.js); cli.mjs, tests and README stay source-only.
//                The import map loads the shared RNG staged beside them. The Camp saloon links here from / and /3d/.
//   /kit/        Frontier Kit, the offline Switchyard starter and their SHA-256 checksums
//   /playtests/arcs/  standalone regional deck playtest, also playable offline
//   /trailer/    judge film with selectable English captions and a link to the original MP4
//   /docs/submission/one-point/  the landscape and portrait player with captions and the production prompt
//   /build.json  with --commit: the release identity of /index.html (scripts/write-build-identity.mjs)
// dist/web/ is deleted first, so nothing from an earlier layout survives.
import {spawnSync} from "node:child_process";
import {createHash} from "node:crypto";
import {cp, mkdir, readFile, rm, writeFile} from "node:fs/promises";
import {fileURLToPath} from "node:url";
import {stageFrontierKit} from "./stage-frontier-kit.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const web = new URL("../dist/web/", import.meta.url);
const POKER_SOURCE = new URL("../experiments/boot-hill-poker/", import.meta.url);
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
await cp(new URL("../docs/media/showdown-trailer.mp4", import.meta.url), new URL("showdown-trailer.mp4", web));
await mkdir(new URL("trailer/", web), {recursive: true});
await cp(new URL("../docs/submission/trailer/index.html", import.meta.url), new URL("trailer/index.html", web));
const srt = await readFile(new URL("../docs/submission/night-shift-demo.en.srt", import.meta.url), "utf8");
const webCues = srt.replace(/^(\d{2}:\d{2}:\d{2}),(\d{3}) --> (\d{2}:\d{2}:\d{2}),(\d{3})/gm, "$1.$2 --> $3.$4");
await writeFile(new URL("trailer/english.vtt", web), "WEBVTT\n\n" + webCues);
const onePointFiles = ["index.html", "One_Point_Landscape.mp4", "One_Point_Portrait.mp4",
  "One_Point_Landscape.webp", "One_Point_Portrait.webp", "One_Point.en.vtt", "One_Point_Prompt.pdf", "One_Point_Prompt.md"];
for (const file of [...onePointFiles.map(name => `docs/submission/one-point/${name}`), "assets/fonts/mek-sans/MEKSans-Regular.woff2"]) {
  await cp(new URL(`../${file}`, import.meta.url), new URL(file, web));
}
await cp(new URL("../experiments/arc-playtest/Showdown_Arc_Playtest.html", import.meta.url), new URL("playtests/arcs/index.html", web));
await stageFrontierKit({repo: root, output: fileURLToPath(new URL("kit/", web))});
if (commit !== undefined) run("scripts/write-build-identity.mjs", "--commit", commit, "--dir", "dist/web");
const digest = createHash("sha256").update(await readFile(new URL("index.html", web))).digest("hex");
console.log(`Staged illustrated Showdown at / and /3d/, with /graybox/, /showdown/, /poker/ and /replay/. Root HTML SHA-256 ${digest}`);
