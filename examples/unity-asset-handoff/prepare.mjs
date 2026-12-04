import {createHash} from "node:crypto";
import {mkdir, readFile, writeFile} from "node:fs/promises";
import {resolve} from "node:path";

const defaults = [new URL("./sample/Skeleton.glb", import.meta.url), new URL("./sample/BrassCampBell.glb", import.meta.url)];
const args = process.argv.slice(2);
if (args.length !== 0 && args.length !== 2) throw new Error("Run node prepare.mjs or node prepare.mjs <first.glb> <second.glb>.");
const sources = args.length ? args.map(each => resolve(each)) : defaults;
const load = source => readFile(source).catch(error => {
  if (source !== defaults[0] || error.code !== "ENOENT") throw error;
  return readFile(new URL("../../assets/models/skeleton.glb", import.meta.url));
});
const models = await Promise.all(sources.map(load));
const ids = models.map(model => {
  if (model.length < 20 || model.toString("ascii", 0, 4) !== "glTF" || model.readUInt32LE(4) !== 2 || model.readUInt32LE(8) !== model.length) {
    throw new Error("Both inputs must be self-contained GLB 2 files.");
  }
  return createHash("sha256").update(model).digest("hex");
});
if (ids[0] === ids[1]) throw new Error("Pick two distinct models so the replay actually tests a swap.");
const modelsFolder = new URL("./Assets/Models/", import.meta.url);
await mkdir(modelsFolder, {recursive: true});
await Promise.all(models.map((model, i) => writeFile(new URL(`Variant${i === 0 ? "A" : "B"}.glb`, modelsFolder), model)));
console.log(`Prepared Variant A (${ids[0].slice(0, 12)}) and Variant B (${ids[1].slice(0, 12)}).`);
