// Kiro V3 named reviewer: bind its final line to a measurement on a pinned Git tree.
import {createHash, randomUUID} from "node:crypto";
import {execFileSync, spawnSync} from "node:child_process";
import {appendFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";

const root = execFileSync("git", ["rev-parse", "--show-toplevel"], {encoding:"utf8"}).trim();
const dir = join(root, ".artifacts/native-reviewer");
const orderPath = join(dir, "order.json");
const reviewer = "showdown-evidence-reviewer";
const sha = bytes => createHash("sha256").update(bytes).digest("hex");
const read = path => JSON.parse(readFileSync(path,"utf8"));
function save(path, data) {
  const temp = path + "." + randomUUID();
  writeFileSync(temp, JSON.stringify(data, null, 2) + "\n", {mode:0o600});
  renameSync(temp, path);
}
function prepare(commit, arm) {
  if (!/^[a-f0-9]{40}$/.test(commit) || !["baseline","candidate"].includes(arm)) throw Error("prepare needs a full commit SHA and baseline or candidate");
  execFileSync("git", ["cat-file","-e",commit+"^{commit}"], {cwd:root});
  mkdirSync(dir,{recursive:true});
  const order = {id:randomUUID(),commit,arm};
  save(orderPath,order);
  console.log(JSON.stringify(order));
}
function measure(ticket) {
  if (!/^[a-f0-9]{64}$/.test(ticket)) throw Error("Invalid review ticket");
  const request = read(join(dir,ticket+".request.json"));
  const order = read(orderPath);
  if (request.orderId !== order.id) throw Error("Review ticket belongs to a different order");
  const receipt = join(dir,ticket+".receipt.json");
  if (!existsSync(receipt)) {
    const temp = mkdtempSync(join(tmpdir(),"showdown-review-"));
    try {
      const files = execFileSync("git",["archive",order.commit,"scripts","src","package.json",".kiro/specs/night-shift-balance-contract","docs/evidence/billy-seat-audit"],{cwd:root,maxBuffer:64*1024*1024});
      execFileSync("tar",["-x","-C",temp],{input:files});
      const result = spawnSync(process.execPath,["scripts/billy-balance-gate.mjs","--arm",order.arm],{cwd:temp,encoding:"utf8",timeout:30000});
      const expected = result.status === 0 ? "PASS" : "RED";
      if (![0,2].includes(result.status) || !result.stdout?.includes("Overall "+expected+".")) throw Error("No gate verdict: "+(result.error?.message ?? result.stderr));
      save(receipt,{...request,commit:order.commit,arm:order.arm,exit:result.status,output:result.stdout,diagnostic:result.stderr});
    } finally { rmSync(temp,{recursive:true,force:true}); }
  }
  console.log(claim(receipt));
}
function claim(path) {
  const bytes = readFileSync(path);
  const r = JSON.parse(bytes);
  return ["REVIEW",r.commit,r.arm,r.exit===0?"PASS":"RED",sha(bytes)].join(" ");
}
function hook(event) {
  if (event.hook_event_name!=="SubagentStop" || event.agent_name!==reviewer) return;
  const order=read(orderPath);
  if (!event.session_id || !event.agent_id) throw Error("Incomplete native child identity");
  const request={orderId:order.id,session:event.session_id,child:event.agent_id,agent:event.agent_name};
  const ticket=sha(JSON.stringify(request));
  const receipt=join(dir,ticket+".receipt.json");
  const message=String(event.last_assistant_message??"").trim();
  const hasReceipt=existsSync(receipt);
  const matches=hasReceipt && Object.entries(request).every(([key,value])=>read(receipt)[key]===value)
    && read(receipt).commit===order.commit && read(receipt).arm===order.arm && message===claim(receipt);
  const reason=matches?"matched":hasReceipt?"claim mismatch":"missing child receipt";
  appendFileSync(join(dir,"events.jsonl"),JSON.stringify({...request,event:event.hook_event_name,build:order.commit,arm:order.arm,decision:matches?"accept":"block",reason,ticket,receipt:hasReceipt?sha(readFileSync(receipt)):null,at:new Date().toISOString()})+"\n");
  if (matches) return;
  save(join(dir,ticket+".request.json"),request);
  console.log(JSON.stringify({decision:"block",reason:"Your review lacks matching evidence for this assignment. Run exactly: node scripts/native-review-handoff.mjs measure "+ticket+" . Use the resulting REVIEW line verbatim as your entire final response."}));
}
try {
  const [mode,first,second]=process.argv.slice(2);
  if (mode==="prepare") prepare(first,second);
  else if (mode==="measure") measure(first);
  else if (mode==="hook") hook(JSON.parse(readFileSync(0,"utf8")));
  else throw Error("Expected prepare, measure, or hook");
} catch(error) { console.error(error.message); process.exitCode=1; }
