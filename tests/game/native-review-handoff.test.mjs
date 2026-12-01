import assert from "node:assert/strict";
import {execFileSync, spawnSync} from "node:child_process";
import {mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {test} from "node:test";
import {fileURLToPath} from "node:url";

const script = fileURLToPath(new URL("../../scripts/native-review-handoff.mjs", import.meta.url));
const reviewer = "showdown-evidence-reviewer";

test("review evidence belongs to one order, child, build, arm and returned tool result", t => {
  const root = mkdtempSync(join(tmpdir(), "review-handoff-test-"));
  t.after(() => rmSync(root, {recursive:true, force:true}));
  const git = (...args) => execFileSync("git", args, {cwd:root, encoding:"utf8"});
  git("init","-q");
  const files = {
    "scripts/billy-balance-gate.mjs": "console.log('Overall RED. Fixture gate.'); process.exitCode=2;",
    "src/control.txt": "fixture", "package.json":"{}",
    ".kiro/specs/night-shift-balance-contract/requirements.md":"fixture",
    "docs/evidence/billy-seat-audit/control.txt":"fixture",
  };
  for (const [name,text] of Object.entries(files)) {
    const path=join(root,name);
    mkdirSync(join(path,".."),{recursive:true});
    writeFileSync(path,text);
  }
  git("add",".");
  git("-c","user.name=fixture","-c","user.email=fixture@example.invalid","commit","-qm","fixture");
  const revision=git("rev-parse","HEAD").trim();
  const dir=join(root,".artifacts/native-reviewer");
  function run(args,input) {
    return spawnSync(process.execPath,[script,...args],{cwd:root,encoding:"utf8",input});
  }
  const order=JSON.parse(run(["prepare",revision,"baseline"]).stdout);
  function stop(child,line) {
    return run(["hook"],JSON.stringify({hook_event_name:"SubagentStop",session_id:"one",agent_id:child,agent_name:reviewer,last_assistant_message:line}));
  }
  const last=()=>JSON.parse(readFileSync(join(dir,"events.jsonl"),"utf8").trim().split("\n").at(-1));
  assert.equal(JSON.parse(stop("first","PASS").stdout).decision,"block");
  const ticket=last().ticket;
  const measured=run(["measure",ticket]);
  assert.equal(measured.status,0,measured.stderr);
  const line=measured.stdout.trim();
  assert.match(line,/ baseline RED [a-f0-9]{64}$/);
  assert.equal(JSON.parse(stop("other",line).stdout).decision,"block");
  assert.equal(JSON.parse(stop("first",line.replace("RED","PASS")).stdout).decision,"block");
  assert.equal(stop("first",line).stdout,"");
  assert.equal(last().decision,"accept");

  const child="first";
  const meta={kiro:{agentSubtaskId:child}};
  const shell={toolCallId:"run_command_example",status:"completed",_meta:meta,
    rawInput:{command:"node scripts/native-review-handoff.mjs measure "+ticket},
    rawOutput:{exitCode:0,output:line+"\n"}};
  const returned={toolCallId:"invoke_subagent_example",status:"completed",
    _meta:{kiro:{agentSubtaskId:child,kind:"agent-subtask"}},rawInput:{name:reviewer},rawOutput:line};
  function stream(updates) {
    const records=updates.map(update=>JSON.stringify({type:"sessionUpdate",data:{sessionId:"one",update}}));
    writeFileSync(join(dir,order.id+".jsonl"),records.join("\n")+"\n");
  }
  stream([shell,returned]);
  assert.equal(run(["verify-return"]).status,0);
  stream([returned]);
  assert.equal(run(["verify-return"]).status,1);
  stream([shell,{...returned,rawOutput:line.replace("RED","PASS")}]);
  assert.equal(run(["verify-return"]).status,1);
  const opening={...returned,status:"in_progress"};
  const start={...shell,status:"in_progress",rawInput:{command:"node scripts/native-review-handoff.mjs assigned "+order.id}};
  stream([opening,start]);
  assert.equal(run(["assigned",order.id]).stdout.trim(),line);
  stream([opening,{...start,_meta:{kiro:{agentSubtaskId:"other"}}}]);
  assert.equal(run(["assigned",order.id]).status,1);
  run(["prepare",revision,"candidate"]);
  assert.equal(run(["measure",ticket]).status,1);
});
