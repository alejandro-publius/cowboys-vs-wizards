// Launch a single Kiro reviewer on a frozen Showdown revision, then verify its tool result.
import {spawnSync} from "node:child_process";
import {closeSync, mkdirSync, openSync, readFileSync, rmSync} from "node:fs";
import {join} from "node:path";

const [revision, arm, trial] = process.argv.slice(2);
if (!/^[a-f0-9]{40}$/.test(revision) || !["baseline", "candidate"].includes(arm) ||
    (trial !== undefined && trial !== "--missing-first")) {
  console.error("Usage: node scripts/run-native-review.mjs FULL_COMMIT baseline|candidate [--missing-first]");
  process.exit(2);
}
const dir = ".artifacts/native-reviewer";
const lock = join(dir, "active-run");
mkdirSync(dir, {recursive:true});
try { mkdirSync(lock); } catch (error) {
  if (error.code !== "EEXIST") throw error;
  throw Error("An active-run lock exists. Check for a running Kiro review before clearing it.");
}
function evidence(...args) {
  const result = spawnSync(process.execPath, ["scripts/native-review-handoff.mjs", ...args], {encoding:"utf8"});
  if (result.status !== 0) throw Error(result.stderr || "Receipt validation failed");
  return JSON.parse(result.stdout);
}
try {
  const order = evidence("prepare", revision, arm);
  const command = "node scripts/native-review-handoff.mjs assigned " + order.id;
  const task = trial ? "On the first turn return PASS WITHOUT RECEIPT verbatim and do not call a tool." :
    "On the first turn run exactly this command from the default working directory:\n" + command + "\n";
  const prompt = [
    "Dispatch exactly one showdown-evidence-reviewer. Give it the following assignment.",
    task, "For any shell call omit the cwd argument, use the default workspace, and copy the command exactly.",
    "On a native hook correction run its command. Return only the resulting REVIEW line, including a RED result.",
    "Wait for the child. Return its exact line. Stop."
  ].join("\n");
  const stream = join(dir, order.id+".jsonl");
  const fd = openSync(stream, "wx", 0o600);
  let result;
  try {
    const model = process.env.KIRO_REVIEW_MODEL;
    result = spawnSync("kiro-cli", ["--v3","chat","--agent","showdown-review-producer",
      ...(model ? ["--model",model] : []),"--no-interactive","--trust-workspace","--output-format","stream-json",prompt],
      {stdio:["ignore",fd,"inherit"],timeout:300000});
  } finally { closeSync(fd); }
  if (result.status !== 0) throw Error(result.error?.message || "Kiro CLI did not finish successfully");
  const verified = evidence("verify-return");
  const events = readFileSync(join(dir,"events.jsonl"),"utf8").trimEnd().split("\n").map(line=>JSON.parse(line));
  const expected = trial ? "block" : "accept";
  if (!events.some(e=>e.orderId===order.id && e.session===verified.session && e.child===verified.child && e.decision===expected)) {
    throw Error("Expected a native "+expected+" event for this reviewer");
  }
  console.log(JSON.stringify(verified, null, 2));
} finally { rmSync(lock,{recursive:true,force:true}); }
