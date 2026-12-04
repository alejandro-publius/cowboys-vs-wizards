// The downloadable playtest opens at the same guide and duel used in the illustrated Update Arcs gallery.
import {build} from "esbuild";
import {mkdir, readFile, writeFile} from "node:fs/promises";
import {fileURLToPath} from "node:url";
import {loadRecruitPortraits} from "./arc-recruit-portraits.mjs";
const root = new URL("../", import.meta.url);
const portraits = await loadRecruitPortraits();
const [bundle, css, atlas, font] = await Promise.all([
  build({absWorkingDir: fileURLToPath(root), stdin: {
    contents: 'import {arcCardplay} from "./src/ui/showdown-3d/arc-cardplay.js"; arcCardplay({standalone:true})();',
    resolveDir: fileURLToPath(root)}, bundle: true, minify:true, write:false, target:"es2022",
    define: {__CVW_ARC_PORTRAITS__: JSON.stringify(portraits)}}),
  readFile(new URL("src/ui/showdown-3d/arc-cardplay.css", root), "utf8"),
  readFile(new URL("assets/menu/attack-gallery/update-arcs.webp", root), "base64"),
  readFile(new URL("assets/fonts/mek-sans/MEKSans-Regular.woff2", root), "base64"),
]);
await mkdir(new URL("dist/",root), {recursive:true});
await writeFile(new URL("dist/Showdown_Arc_Playtest.html",root),
  `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Showdown · Arc Playtest</title><meta name="description" content="Play the proposed decks of Sundown Mesa, the Veiled Coast and Frostcrown Divide."><meta property="og:image" content="https://alejandro-publius.github.io/cowboys-vs-wizards/showdown-preview.webp"><link rel="icon" href="data:,"><style>@font-face{font-family:"MEK Sans";src:url(data:font/woff2;base64,${font})}body{margin:0;background:#21161e;--ag-arc-art:url(data:image/webp;base64,${atlas})}${css}</style><body><script>${bundle.outputFiles[0].text.replace(/<\/script/gi,"<\\/script")}</script></body></html>`);
