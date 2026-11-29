import {relative, resolve} from "node:path";
import {fileURLToPath} from "node:url";
import {run} from "node:test";
import {collect, trace} from "./trace.mjs";

const checkout = fileURLToPath(new URL("../", import.meta.url));

export async function review(spec, root = checkout) {
  const index = trace(collect(root));
  const specs = index.specs.filter((entry) => entry.spec === spec);
  if (!specs.length) throw new Error(`Unknown spec: ${spec}`);
  const sources = specs.map((entry) => entry.file + ":");
  const issues = index.problems.filter((issue) => sources.some((p) => issue.at.startsWith(p)));
  const clauses = index.clauses.filter((clause) => clause.spec === spec);
  const ids = new Set(clauses.map((clause) => clause.key));
  for (const duplicate of index.duplicates.filter((d) => ids.has(d.key))) {
    issues.push({kind: "duplicate", ...duplicate});
  }
  for (const reference of index.unresolved.filter((r) => ids.has(r.token))) {
    issues.push({kind: "rejected-reference", ...reference});
  }
  const files = new Set(clauses.flatMap((clause) => clause.refs.map((ref) => ref.at.slice(0, ref.at.lastIndexOf(":")))));
  const observations = new Map();
  if (files.size) {
    let completed = false;
    for await (const {type, data} of run({files: [...files].map((f) => resolve(root, f)), cwd: root})) {
      if (type === "test:summary" && !data.file) completed = data.success;
      if (type !== "test:pass" && type !== "test:fail") continue;
      const at = `${relative(root, data.file)}:${data.line}`;
      const key = JSON.stringify([at, data.name]);
      const outcome = data.skip ? "skipped" : data.todo ? "todo" : type === "test:pass" ? "passed" : "failed";
      // Loops can register one declaration more than once. Keep every observed result.
      if (!observations.has(key)) observations.set(key, []);
      observations.get(key).push(outcome);
      if (outcome === "failed") issues.push({kind: "failed-test", at, title: data.name, reason: data.details?.error?.message});
    }
    if (!completed) issues.push({kind: "runner-did-not-pass"});
  }
  const results = clauses.map(({key, at, refs}) => {
    const checks = refs.map(({at, title}) => ({at, title, outcomes: observations.get(JSON.stringify([at, title])) ?? ["unobserved"]}));
    const passed = checks.length > 0 && checks.every((check) => check.outcomes.every((o) => o === "passed"));
    return {id: key, at, passed, checks};
  });
  return {spec, passed: !issues.length && results.length > 0 && results.every((r) => r.passed), clauses: results, issues};
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    if (process.argv.length !== 3) throw new Error("Usage: node scripts/spec-acceptance.mjs SPEC-DIRECTORY-NAME");
    const report = await review(process.argv[2]);
    console.log(JSON.stringify(report, null, 2));
    process.exitCode = report.passed ? 0 : 1;
  } catch (error) {
    console.error(error.message);
    process.exitCode = 2;
  }
}
