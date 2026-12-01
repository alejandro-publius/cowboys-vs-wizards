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
// The CLI writes a JSONL stream before dispatching the shell command. Use its native
// subtask identity so a first-turn measurement can be verified by SubagentStop.
function toolEvents(order, folder = dir) {
  const bytes = readFileSync(join(folder,order.id+".jsonl"),"utf8");
  // A live CLI may still be writing the last record.
  return bytes.slice(0,bytes.lastIndexOf("\n")+1).trimEnd().split("\n").filter(Boolean)
    .map(line=>JSON.parse(line)).filter(e=>e.type==="sessionUpdate" && e.data.update?.toolCallId)
    .map(e=>({session:e.data.sessionId, update:e.data.update}));
}
function assigned(orderId) {
  const order=read(orderPath);
  if (order.id!==orderId) throw Error("This assignment has been replaced");
  const events=toolEvents(order);
  const command="node scripts/native-review-handoff.mjs assigned "+orderId;
  const requests=new Map();
  for (const {session,update} of events) {
    const child=update._meta?.kiro?.agentSubtaskId;
    if (!child || !update.toolCallId.startsWith("run_command_") || update.rawInput?.command!==command) continue;
    if (!events.some(e=>e.session===session && e.update._meta?.kiro?.agentSubtaskId===child &&
        e.update._meta?.kiro?.kind==="agent-subtask" && e.update.rawInput?.name===reviewer)) continue;
    const request={orderId,session,child,agent:reviewer};
    requests.set(sha(JSON.stringify(request)),request);
  }
  if (requests.size!==1) throw Error("Expected one native reviewer invoking the assignment command");
  const [[ticket,request]]=requests;
  save(join(dir,ticket+".request.json"),request);
  measure(ticket);
}
function verifyReturn(folder = dir) {
  const order=read(join(folder,"order.json"));
  const events=toolEvents(order, folder);
  const results=events.filter(({update})=>update.status==="completed" && update._meta?.kiro?.kind==="agent-subtask" && update.rawInput?.name===reviewer);
  if(results.length!==1) throw Error("Expected exactly one completed reviewer for this order");
  const {session,update}=results[0];
  const child=update._meta.kiro.agentSubtaskId;
  const ticket=sha(JSON.stringify({orderId:order.id,session,child,agent:reviewer}));
  const receipt=join(folder,ticket+".receipt.json");
  const measured=read(receipt);
  const line=claim(receipt);
  const commands=["measure "+ticket,"assigned "+order.id].map(args=>"node scripts/native-review-handoff.mjs "+args);
  const call=events.find(e=>e.session===session && e.update._meta?.kiro?.agentSubtaskId===child &&
    e.update.toolCallId.startsWith("run_command_") && commands.includes(e.update.rawInput?.command) &&
    e.update.status==="completed" && e.update.rawOutput?.exitCode===0 && e.update.rawOutput.output?.trim()===line);
  if (!call || measured.commit!==order.commit || measured.arm!==order.arm ||
      measured.child!==child || measured.session!==session || measured.orderId!==order.id ||
      update.rawOutput?.trim()!==line) throw Error("Returned review differs from the child's measurement or the assignment");
  console.log(JSON.stringify({order:order.id,session,child,reviewer,dispatch:update.toolCallId,measurement:call.update.toolCallId,claim:line}));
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
  const measured=hasReceipt ? read(receipt) : null;
  const matches=measured && Object.entries(request).every(([key,value])=>measured[key]===value)
    && measured.commit===order.commit && measured.arm===order.arm && message===claim(receipt);
  const reason=matches?"matched":hasReceipt?"claim mismatch":"missing child receipt";
  appendFileSync(join(dir,"events.jsonl"),JSON.stringify({...request,event:event.hook_event_name,build:order.commit,arm:order.arm,decision:matches?"accept":"block",reason,ticket,receipt:hasReceipt?sha(readFileSync(receipt)):null,at:new Date().toISOString()})+"\n");
  if (matches) return;
  save(join(dir,ticket+".request.json"),request);
  console.log(JSON.stringify({decision:"block",reason:"Your review lacks matching evidence for this assignment. Run the command below using the default workspace. Omit cwd and use no extra arguments.\nnode scripts/native-review-handoff.mjs measure "+ticket+"\nReturn only the resulting REVIEW line."}));
}
try {
  const [mode,first,second]=process.argv.slice(2);
  if (mode==="prepare") prepare(first,second);
  else if (mode==="assigned") assigned(first);
  else if (mode==="verify-return") verifyReturn(first);
  else if (mode==="measure") measure(first);
  else if (mode==="hook") hook(JSON.parse(readFileSync(0,"utf8")));
  else throw Error("Expected prepare, measure, or hook");
} catch(error) { console.error(error.message); process.exitCode=1; }
