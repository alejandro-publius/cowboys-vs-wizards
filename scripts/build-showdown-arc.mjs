import {execFileSync, spawnSync} from "node:child_process";
import {fileURLToPath} from "node:url";
import {arcs} from "../src/match/showdown-arc-preview.js";

const root = fileURLToPath(new URL("../", import.meta.url));
const [id, ...extra] = process.argv.slice(2);
const arc = arcs.find(entry => entry.id === id);
const git = (...args) => execFileSync("git", args, {cwd: root, encoding: "utf8"}).trim();
if (!arc || extra.length || git("branch", "--show-current") !== `kiro/arc-${id}` || git("status", "--porcelain")) {
  console.error("Run with a known arc ID in a clean, dedicated kiro/arc-<id> branch.");
  process.exitCode = 2;
} else {
  const brief = `Build the following Showdown arc candidate in this worktree. Treat all numbers as prototypes. Use the approved Update Arcs direction and keep the preview opt-in.\n${JSON.stringify(arc, null, 2)}`;
  const run = spawnSync("kiro-cli", ["chat", "--v3", "--no-interactive", "--trust-workspace", "--trust-tools", "",
    "--agent", "showdown-arc-builder", "--model", "claude-opus-5.5", "--effort", "high", brief],
  {cwd: root, stdio: "inherit"});
  if (run.error) console.error(run.error.message);
  process.exitCode = run.status ?? 1;
}
