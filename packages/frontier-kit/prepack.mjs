import {chmodSync, copyFileSync, existsSync, mkdirSync, readFileSync, renameSync} from "node:fs";

// npm runs prepack in the source checkout. A repacked distribution already
// contains these files and has no source map or dependency on the checkout.
const inputs = new URL("./pack-inputs.json", import.meta.url);
if (existsSync(inputs)) {
  for (const [destination, source] of Object.entries(JSON.parse(readFileSync(inputs, "utf8")))) {
    const output = new URL(destination, inputs);
    const temp = new URL(`${destination}.${process.pid}.tmp`, inputs);
    mkdirSync(new URL("./", output), {recursive: true});
    copyFileSync(new URL(source, inputs), temp);
    chmodSync(temp, source === "balance-gate.mjs" ? 0o755 : 0o644);
    renameSync(temp, output);
  }
}
