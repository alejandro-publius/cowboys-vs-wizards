// Build the standalone inspector from the same two Git snapshots as the Billy verifier.
import {build} from "esbuild";
import {mkdir, mkdtemp, readFile, rm, writeFile} from "node:fs/promises";
import {fileURLToPath} from "node:url";
import {prepareEngines, record} from "../../scripts/billy-replay-engine.mjs";

const here = new URL("./", import.meta.url);
const dist = new URL("../../dist/", here);
const out = new URL("replay/index.html", dist);
await mkdir(dist, {recursive: true});
const scratch = await mkdtemp(fileURLToPath(new URL(".replay-engines-", dist)));
try {
  const urls = prepareEngines(scratch);
  const alias = {};
  for (const [index, side] of ["baseline", "candidate"].entries()) {
    alias[`billy-${side}-rules`] = fileURLToPath(urls[index]);
    // The historical prototype entry re-exports rules. Its viewFor lives in contract.js.
    alias[`billy-${side}-public`] = fileURLToPath(new URL("../../src/game/showdown/", urls[index]));
  }
  const [html, style, bundle] = await Promise.all([
    readFile(new URL("index.html", here), "utf8"),
    build({entryPoints: [fileURLToPath(new URL("style.css", here))], bundle: true, write: false,
      minify: true, loader: {".woff2": "dataurl", ".webp": "dataurl"}}),
    build({entryPoints: [fileURLToPath(new URL("main.js", here))], alias, bundle: true, write: false,
      define: {__BILLY_SOURCE__: JSON.stringify({commit: record.source.commit, cardHashes: record.source.cardHashes})},
      platform: "browser", format: "iife", target: "es2022", minify: true, legalComments: "none"}),
  ]);
  const script = bundle.outputFiles[0].text.replace(/<\/script/gi, "<\\/script");
  await mkdir(new URL("./", out), {recursive: true});
  await writeFile(out, html.replace("@@STYLE@@", () => style.outputFiles[0].text).replace("@@SCRIPT@@", () => script));
  console.log("Built dist/replay/index.html");
} finally {
  await rm(scratch, {recursive: true, force: true});
}
