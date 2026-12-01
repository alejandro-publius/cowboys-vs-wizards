// Check each built HTML file separately for repeated large, embedded base64 literals.
// Usage: node scripts/check-embedded-assets.mjs dist/web/index.html dist/web/3d/index.html
import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import {pathToFileURL} from "node:url";

const minBytes = 16 * 1024;
const minChars = Math.floor(minBytes * 4 / 3);
// The illustrated build emits bare JS strings and quoted CSS data URLs.
const literal = new RegExp(`(["'])(?:data:[^"'\\s,]*;base64,)?([A-Za-z0-9+/]{${minChars},}={0,2})\\1`, "g");

export function repeatedAssets(html) {
  const seen = new Map();
  for (const match of html.matchAll(literal)) {
    const bytes = Buffer.from(match[2], "base64");
    if (bytes.length < minBytes || bytes.toString("base64") !== match[2]) continue;
    const hash = createHash("sha256").update(bytes).digest("hex");
    const existing = seen.get(hash);
    if (existing) existing.copies++;
    else seen.set(hash, {hash, bytes: bytes.length, copies: 1});
  }
  return [...seen.values()].filter(asset => asset.copies > 1);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const paths = process.argv.slice(2);
  if (!paths.length) throw new Error("Pass one or more built HTML files.");
  for (const path of paths) {
    const repeats = repeatedAssets(await readFile(path, "utf8"));
    if (!repeats.length) console.log(`${path}: no repeated embedded assets of 16 KiB or larger`);
    for (const {hash, bytes, copies} of repeats) {
      console.error(`${path}: ${hash} (${bytes} decoded bytes) occurs ${copies} times`);
      process.exitCode = 1;
    }
  }
}
