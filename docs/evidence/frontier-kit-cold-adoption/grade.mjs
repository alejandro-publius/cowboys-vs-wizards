import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";

const [labArg, submissionsArg] = process.argv.slice(2);
if (!labArg || !submissionsArg) throw Error("Usage: node grade.mjs LAB RESPONSES_JSON");
const lab = resolve(labArg);
const read = (path) => readFileSync(path, "utf8");
const hash = (text) => createHash("sha256").update(text).digest("hex");
const pathInLab = (name) => join(lab, name);
const manifest = JSON.parse(read(pathInLab("frozen/manifest.json")));
const requests = read(pathInLab("requests.json")),
  oracleText = read(pathInLab("frozen/oracles.json"));
assert.equal(hash(requests), manifest.requestsSha256);
assert.equal(hash(oracleText), manifest.oraclesSha256);
const oracles = JSON.parse(oracleText),
  responses = JSON.parse(read(resolve(submissionsArg)));
const require = createRequire(pathInLab("toolchain/package.json"));
const { getQuickJS } = require("quickjs-emscripten");
const Q = await getQuickJS();
const bundle = read(pathInLab("frozen/kit.js"));

function extract(text) {
  if (typeof text !== "string") throw Error("response is not text");
  const fence = String.fromCharCode(96).repeat(3);
  const re = new RegExp(fence + "(?:javascript|js|ecmascript)?[ \\t]*\\r?\\n([\\s\\S]*?)" + fence, "gi");
  const blocks = [...text.matchAll(re)];
  if (blocks.length === 1) return blocks[0][1].trim();
  if (blocks.length === 0 && /^\s*(?:async\s+)?function\s+solve\b/.test(text)) return text.trim();
  throw Error("expected one JavaScript solution");
}
function evalText(ctx, script) {
  const result = ctx.evalCode(script, "isolated-evaluation.js");
  if (result.error) {
    const error = ctx.dump(result.error);
    result.error.dispose();
    throw Error(String(error?.name ?? "VM error") + ": " + String(error?.message ?? error).slice(0, 180));
  }
  const val = result.value;
  try {
    return ctx.dump(val);
  } finally {
    val.dispose();
  }
}
function fixture(code, sample) {
  const runtime = Q.newRuntime();
  runtime.setMemoryLimit(32 * 1024 * 1024);
  runtime.setMaxStackSize(1024 * 1024);
  let deadline = Date.now() + 2000;
  runtime.setInterruptHandler(() => Date.now() > deadline);
  const ctx = runtime.newContext();
  try {
    evalText(
      ctx,
      'if ([typeof process,typeof require,typeof fetch,typeof XMLHttpRequest,typeof WebSocket,typeof std,typeof os].some(x=>x!=="undefined")) throw Error("unexpected host bridge")',
    );
    evalText(ctx, bundle);
    // This is a new WebAssembly context for every case. We export no callbacks to Node.
    evalText(ctx, '"use strict";\n' + code + "\n;globalThis.__submission = solve; void 0;");
    const driver = [
      "(() => {",
      "const source=globalThis.__installedKit, count={pair:0,rng:0};",
      "const kit=Object.freeze({...source,measurePairedCohort:(...args)=>{count.pair++;return source.measurePairedCohort(...args);},mulberry32:(...args)=>{count.rng++;return source.mulberry32(...args);}});",
      "const lookup = " + JSON.stringify(sample.responses ?? {}) + ";",
      'const game=Object.freeze({playDraft:(...args)=>{const key=JSON.stringify(args); if(!Object.hasOwn(lookup,key))throw TypeError("unavailable consumer call");return {...lookup[key]};}});',
      "const input=" + JSON.stringify(sample.input) + "; const original=JSON.stringify(input);",
      "const value=globalThis.__submission(kit,game,input);",
      'if(value===undefined || (value && typeof value.then==="function"))throw TypeError("expected a synchronous JSON value");',
      "return JSON.stringify({value,unchanged:JSON.stringify(input)===original,independent:value===null||value.baseline!==value.candidate,count});",
      "})()",
    ].join("\n");
    deadline = Date.now() + 2000;
    const str = evalText(ctx, driver);
    const { value, unchanged, independent, count } = JSON.parse(str);
    if (!unchanged) return "input mutated";
    if (sample.independent && !independent) return "returned shared deck arrays";
    for (const [k, expected] of Object.entries(sample.requiredCalls ?? {}))
      if (count[k] !== expected) return "incorrect " + k + " call count";
    try {
      assert.deepStrictEqual(value, sample.expected);
    } catch {
      return "incorrect returned value";
    }
    return null;
  } catch (error) {
    return String(error.message);
  } finally {
    ctx.dispose();
    runtime.dispose();
  }
}
const rows = [],
  unscored = [];
const partial = process.argv.includes("--partial");
for (const [id, cases] of Object.entries(oracles)) {
  const submission = responses.find((x) => x.id === id);
  if (!submission) {
    if (!partial) throw Error("missing submission: " + id);
    unscored.push(id);
    continue;
  }
  let code, parseError;
  try {
    code = extract(submission.answer);
  } catch (e) {
    parseError = e.message;
  }
  const details = cases.map((c) => ({ fixture: c.label, failure: parseError ?? fixture(code, c) }));
  const passed = details.filter((x) => !x.failure).length;
  rows.push({ id, passed, total: details.length, taskPass: passed === details.length, details });
}
const report = {
  sourceCommit: manifest.sourceCommit,
  requestsSha256: manifest.requestsSha256,
  oraclesSha256: manifest.oraclesSha256,
  plannedTasks: Object.keys(oracles).length,
  unscored,
  taskPasses: rows.filter((x) => x.taskPass).length,
  totalTasks: rows.length,
  fixturePasses: rows.reduce((a, x) => a + x.passed, 0),
  totalFixtures: rows.reduce((a, x) => a + x.total, 0),
  rows,
};
writeFileSync(pathInLab("score.json"), JSON.stringify(report, null, 2) + "\n");
console.log(
  JSON.stringify(
    {
      taskPasses: report.taskPasses,
      totalTasks: report.totalTasks,
      fixturePasses: report.fixturePasses,
      totalFixtures: report.totalFixtures,
      byTask: rows.map((x) => [
        x.id,
        x.passed,
        x.total,
        x.details.filter((t) => t.failure).map((t) => [t.fixture, t.failure]),
      ]),
    },
    null,
    2,
  ),
);
