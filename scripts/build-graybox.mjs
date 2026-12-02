import {build} from "esbuild";
import {pagePreview} from "./showdown-page-preview.mjs";
import {mkdir, readdir, readFile, rm, writeFile} from "node:fs/promises";
import {fileURLToPath} from "node:url";
import {grayboxBuildLabel} from "./graybox-build-label.mjs";
import {verifiedForBuild} from "./outrider-gate.mjs";
import {buildSaloonTable} from "./build-saloon-table.mjs";
import {buildPocketPoker} from "./build-pocket-poker.mjs";
import {BOUNTY_PAINTINGS} from "../src/ui/showdown-3d/bounty-art.js";
import {loadRecruitPortraits} from "./arc-recruit-portraits.mjs";

const root = new URL("../", import.meta.url);
const file = (name) => new URL(name, root);
const read = (name) => readFile(file(name), "utf8");
// --hosted stages the graybox fallback. --diorama --contest builds the illustrated contest entry.
// Both are single-file builds of the same Showdown rules and Camp.
const hosted = process.argv.includes("--hosted");
const diorama = process.argv.includes("--diorama") && !hosted;
const contest = diorama && process.argv.includes("--contest");
const saloonBook = contest && process.argv.includes("--saloon-book");
const output = saloonBook ? "dist/Showdown_Field_Guide.html" : diorama ? "dist/cowboys-vs-wizards-showdown-3d.html" : process.argv.includes("--outrider-fixture") ? ".artifacts/outrider-fixture/graybox.html"
  : hosted || process.argv.includes("--web") ? "dist/web/index.html" : "dist/cowboys-vs-wizards-board-duel.html";
// K-087: the page's public build label (commit, "+local" if uncommitted), so the Camp's playtest report can say
// which build each duel was finished under. Null without git: the report then says the build is not identified.
const label = grayboxBuildLabel(fileURLToPath(root), diorama ? "illustrated" : "graybox");
// K-011: the Outrider turns the gate verifies now, from this tree (scripts/outrider-gate.mjs). Stale or missing = none,
// and the page builds without any Outrider control. --outrider-fixture <dir> builds a test page from a fixture
// directory, written only under .artifacts/ so it is never staged or shipped.
const fixtureAt = process.argv.indexOf("--outrider-fixture");
const fixture = fixtureAt >= 0 ? process.argv[fixtureAt + 1] : null;
const outrider = await verifiedForBuild(fixture ? {dir: `${fixture}/decision`, receiptPath: `${fixture}/receipt.json`,
  curated: JSON.parse(await read(`${fixture}/curated.json`))} : {});
const atlas = diorama ? await readFile(file("assets/cards/showdown-portraits.webp"), "base64").catch((error) => {
  if (error.code === "ENOENT") return "";
  throw error;
}) : "";
const embeddedArtwork = diorama ? await Promise.all(Object.entries({
  "frontier-atlas": "assets/scenes/frontier-atlas.webp",
  "frontier-atlas-symbols": "assets/scenes/frontier-atlas-symbols.webp",
  "frontier-title": "assets/menu/showdown-standoff.webp",
  "frontier-boot-hill": "assets/scenes/trail-boot-hill.webp",
  "frontier-raven-roost": "assets/scenes/trail-raven-roost.webp",
  "frontier-bone-fence": "assets/scenes/trail-bone-fence.webp",
  "frontier-imp-hollow": "assets/scenes/trail-imp-hollow.webp",
  "frontier-hexed-mile": "assets/scenes/trail-hexed-mile.webp",
  "frontier-dragons-roost": "assets/scenes/trail-dragons-roost.webp",
  "frontier-saloon": "assets/scenes/night-shift-room.webp",
  "ag-atlas": "assets/menu/attack-gallery/atlas.webp",
  "ag-brand": "assets/menu/attack-gallery/brand.webp",
  "ag-mesa": "assets/menu/attack-gallery/mesa.webp",
  "ag-lantern": "assets/menu/attack-gallery/lantern.webp",
  "ag-rune-feature": "assets/menu/attack-gallery/rune-feature.webp",
  "ag-arc-art": "assets/menu/attack-gallery/update-arcs.webp",
  "ag-sundown-loop": "assets/menu/attack-gallery/sundown-mesa-loop.webp",
  "book-troop-sheet": "assets/cards/book-sprites.webp",
  ...Object.fromEntries([...BOUNTY_PAINTINGS].map(id => [`showdown-bounty-${id}`, `assets/cards/painted-${id}.webp`])),
}).map(async ([view, path]) => {
  const image = await readFile(file(path), "base64");
  return `--${view}:url("data:image/webp;base64,${image}");`;
})) : [];
const pixelFont = diorama ? await readFile(file("assets/fonts/mek-sans/MEKSans-Regular.woff2"), "base64") : "";
// The downloadable game keeps its soundtrack offline. Pages streams only the
// selected field after the player enables music, including on the /3d/ alias.
const musicDir = "assets/audio/battlefields/";
const inlineMusic = diorama && !process.argv.includes("--external-music");
const fieldRecordings = inlineMusic ? Object.fromEntries(await Promise.all(
  (await readdir(file(musicDir))).filter(name => name.endsWith(".mp3")).map(async name => [
    name.slice(0, -4), "data:audio/mpeg;base64," + await readFile(file(musicDir + name), "base64"),
  ])
)) : null;
const options = {absWorkingDir: fileURLToPath(root), bundle: true, write: false, platform: "browser", target: "es2022", minify: true,
  loader: diorama ? {".mp3": "binary"} : {},
  // Escape the child document's markup inside Showdown's own inline script.
  banner: diorama ? {js: `globalThis.__CVW_POCKET_POKER__=${JSON.stringify(await buildPocketPoker()).replace(/</g, "\\u003c")};`} : {},
  define: {__CVW_GRAYBOX_BUILD__: JSON.stringify(label), __CVW_OUTRIDER__: JSON.stringify({cases: outrider.cases, camp: outrider.camp}),
    __CVW_OUTRIDER_LEDGER__: JSON.stringify(outrider.ledger), __CVW_DIORAMA__: JSON.stringify(diorama), __CVW_CONTEST__: JSON.stringify(contest),
    __CVW_FIELD_RECORDINGS__: JSON.stringify(fieldRecordings), __CVW_DIORAMA_ATLAS__: JSON.stringify(atlas),
    __CVW_ARC_PORTRAITS__: JSON.stringify(diorama ? await loadRecruitPortraits() : {})}};
const [template, style, showdownStyle, replayStyle, boardStyle, boardLicense, bundle] = await Promise.all([
  read("src/ui/graybox.html"),
  read("src/ui/graybox.css"),
  read("src/ui/showdown.css"),
  read("apps/replay-room/src/room.css"),
  diorama ? Promise.all([
    read("src/ui/showdown-3d/showdown-theme.css"),
    read("src/ui/showdown-3d/frontier.css"),
    read("src/ui/showdown-3d/title-opening.css"),
    read("src/ui/showdown-3d/board.css"),
    read("src/ui/showdown-3d/table.css"),
    read("src/ui/showdown-3d/attack-gallery.css"),
    read("src/ui/showdown-3d/character-book.css"),
    read("src/ui/showdown-3d/update-arcs.css"),
    read("src/ui/showdown-3d/arc-cardplay.css"),
    read("src/ui/showdown-3d/battle-style.css"),
    read("src/ui/showdown-3d/play-flow.css"),
    read("src/ui/showdown-3d/outpost.css"),
    read("src/ui/showdown-3d/wanted-style.css"),
    read("src/ui/showdown-3d/frontier-atlas.css"),
    read("src/ui/showdown-3d/saloon-tables.css"),
    read("src/ui/showdown-3d/saloon-play-tables.css"),
    read("src/ui/showdown-3d/saloon-room.css"),
  ]).then(parts => [
    `:root{${embeddedArtwork.join("")}}`,
    `@font-face{font-family:"MEK Sans";src:url("data:font/woff2;base64,${pixelFont}") format("woff2");font-display:swap}`,
    ...parts,
  ].join("\n")) : "",
  diorama ? Promise.all([read("src/ui/showdown-3d/graphics/THREE-LICENSE"), read("assets/fonts/mek-sans/LICENSE")]).then(parts => parts.join("\n")) : "",
  (diorama ? buildSaloonTable : build)({...options, entryPoints: ["src/app.js"]}),
]);
const script = bundle.outputFiles[0].text.replace(/<\/script/gi, "<\\/script");
// A Pages tree built before slice 3 may still hold the old lane chunk; drop it so it is never staged.
if (hosted) await rm(file("dist/web/chunks/"), {recursive: true, force: true});
await mkdir(new URL("./", file(output)), {recursive: true});
// The build receipt for the Ledger's Outrider section: exactly what this page was given. Kept under .artifacts/
// (ignored) so it is never staged to the site.
await mkdir(file(".artifacts/outrider-ledger/"), {recursive: true});
await writeFile(file(`.artifacts/outrider-ledger/${output.replace(/[/.]/g, "_")}.json`), `${JSON.stringify({build: label, gate: outrider.note, camp: outrider.camp,
  output, linked: outrider.cases.map((c) => c.id), ledger: outrider.ledger}, null, 2)}\n`);
const preview = diorama
  ? pagePreview("", "Cowboys vs. Wizards: Showdown", "Ride the six-stop Trail in a haunted Western card game. Scout the Graveyard Dragon, hunt it and bring its card back to your deck.")
  : pagePreview("graybox/", "Showdown | Lightweight board", "Play the lightweight Cowboys vs. Wizards board. Take on the Trail, build your deck, and hunt the Lantern Wraith and the Graveyard Dragon.");
const titleStage = `<div class="opening-stage" aria-hidden="true">
  <div class="opening-atmosphere">
    <i class="opening-window"></i><i class="opening-window"></i><i class="opening-window"></i>
    <i class="opening-dust"></i><i class="opening-dust"></i>
    <i class="opening-star"></i><i class="opening-star"></i>
    <span class="opening-bullet"><i></i><i></i><i></i><i></i></span>
    <span class="opening-crystal"></span>
  </div>
</div><details class="opening-more"><summary data-title-more aria-label="More" title="More">•••</summary></details>`;
const body = contest ? `<body data-showdown-retro${saloonBook ? ' data-entry-room="saloon"' : ""}>` : "<body>";
const pageTemplate = template.replace("<body>", body);
await writeFile(file(output), pageTemplate.replace("@@PAGE_PREVIEW@@", () => preview).replace("@@STYLE@@", () => `${style}\n${showdownStyle}\n${replayStyle}\n${boardStyle}`)
  .replace("Cowboys vs. Wizards | Graybox", diorama ? "Cowboys vs. Wizards" : "Cowboys vs. Wizards | Graybox")
  .replace("@@TITLE_NAME@@", diorama ? ' <span class="title-showdown">Showdown</span>' : "")
  .replace("@@TITLE_STAGE@@", diorama ? titleStage : "")
  .replace("@@SCRIPT@@", () => script + (boardLicense ? `\n/*\n${boardLicense}\n*/` : "")));
console.log(`Built ${output} (${diorama ? "3D diorama" : "graybox"}, build ${label ?? "not identified"}); Outrider gate: ${outrider.note}`);
