import test, {after} from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import {
  HANDOFF,
  buildRegister,
  renderText,
  CURRENT_STATUS_OVERRIDES,
} from "../../scripts/kiro-capability-register.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const SCRIPT = join(ROOT, "scripts/kiro-capability-register.mjs");
const scratch = mkdtempSync(join(tmpdir(), "kiro-register-"));
after(() => rmSync(scratch, {recursive: true, force: true}));

function fixture({ appendix, closures = "", overrides = [], files = [] }) {
  const root = mkdtempSync(join(scratch, "case-"));
  mkdirSync(join(root, "docs/design"), { recursive: true });
  for (const f of files) {
    mkdirSync(dirname(join(root, f)), { recursive: true });
    writeFileSync(join(root, f), "x");
  }
  const rows = appendix.map(([id, st]) => `| ${id} | cap ${id} | Group A | ${st} |`).join("\n");
  writeFileSync(
    join(root, HANDOFF),
    `# T\n\n${closures}\n\n## Appendix. Index\n\n| ID | Tracked capability | Group | Status |\n| --- | --- | --- | --- |\n${rows}\n`,
  );
  return { root, overrides };
}

function full130(statusFor = () => "Verified") {
  return Array.from({ length: 130 }, (_, i) => {
    const id = `K-${String(i + 1).padStart(3, "0")}`;
    return [id, statusFor(id)];
  });
}

test("real register: 130 unique IDs, consistent, closures counted", () => {
  const reg = buildRegister({ root: ROOT });
  assert.deepEqual(reg.errors, []);
  assert.equal(reg.totals.ids, 130);
  assert.equal(new Set(reg.rows.map((r) => r.id)).size, 130);
  for (const id of ["K-008", "K-025"]) {
    assert.equal(reg.rows.find((r) => r.id === id).state, "closed-since-baseline");
  }
  assert.equal(reg.totals.verified, reg.totals.baselineVerified + CURRENT_STATUS_OVERRIDES.length);
  assert.equal(reg.rows.find((r) => r.id === "K-007").state, "deferred");
  // every remaining ID has a next proof and a gate
  for (const r of reg.rows.filter((x) => !["verified", "closed-since-baseline"].includes(x.state))) {
    assert.ok(r.nextProof, `${r.id} next proof`);
    assert.notEqual(r.gate, "none");
  }
  const catSum = reg.categories.reduce((n, g) => n + g.total, 0);
  assert.equal(catSum, 130);
});

test("text output names remaining groups and exit code is 0", () => {
  const text = renderText(buildRegister({ root: ROOT }));
  assert.match(text, /verified/);
  assert.match(text, /Remaining by gate/);
  const p = spawnSync(process.execPath, [SCRIPT], { encoding: "utf8" });
  assert.equal(p.status, 0, p.stdout + p.stderr);
});

test("--json parses and matches library output", () => {
  const p = spawnSync(process.execPath, [SCRIPT, "--json"], { encoding: "utf8" });
  assert.equal(p.status, 0);
  const j = JSON.parse(p.stdout);
  assert.equal(j.rows.length, 130);
  assert.deepEqual(j.errors, []);
});

test("unknown flag is a usage error", () => {
  assert.equal(spawnSync(process.execPath, [SCRIPT, "--bogus"], { encoding: "utf8" }).status, 2);
});

test("missing ID fails visibly", () => {
  const f = fixture({ appendix: full130().filter(([id]) => id !== "K-042") });
  const reg = buildRegister(f);
  assert.ok(reg.errors.includes("missing ID in appendix: K-042"));
});

test("duplicate ID fails visibly", () => {
  const rows = full130();
  rows.push(["K-010", "Verified"]);
  const reg = buildRegister(fixture({ appendix: rows }));
  assert.ok(reg.errors.includes("duplicate ID in appendix: K-010"));
});

test("remaining ID without a closure row fails", () => {
  const reg = buildRegister(fixture({ appendix: full130((id) => (id === "K-030" ? "Open" : "Verified")) }));
  assert.ok(reg.errors.some((e) => e.startsWith("K-030: remaining")));
});

test("broken proof link in an override fails; existing one passes", () => {
  const app = full130((id) => (id === "K-030" ? "Open" : "Verified"));
  const bad = fixture({ appendix: app, overrides: [{ id: "K-030", status: "Verified", note: "n", proof: ["docs/nope.md"] }] });
  assert.ok(buildRegister(bad).errors.includes("K-030: broken proof link: docs/nope.md"));
  const good = fixture({
    appendix: app,
    files: ["docs/ok.md"],
    overrides: [{ id: "K-030", status: "Verified", note: "n", proof: ["docs/ok.md"] }],
  });
  const reg = buildRegister(good);
  assert.deepEqual(reg.errors, []);
  assert.equal(reg.totals.verified, 130);
  assert.equal(reg.totals.baselineVerified, 129);
});

test("broken local link in the closure table fails", () => {
  const closures = "| # | Register row | Closure evidence | Next owner |\n| ---: | --- | --- | --- |\n| 1 | K-030 Gov | See [x](../evidence/missing.md) | Org admin, optional |";
  const reg = buildRegister(fixture({ appendix: full130((id) => (id === "K-030" ? "Open" : "Verified")), closures }));
  assert.ok(reg.errors.some((e) => e.includes("broken link in closure table: ../evidence/missing.md")));
});

test("an unsupported status or a directory cannot raise the verified count", () => {
  const appendix = full130(id => id === "K-030" ? "Open" : "Verified");
  const closures = "| 1 | K-030 Governance | Observe the permitted policy. | Org admin, optional |";
  for (const [status, proof] of [["Partial", "proof.md"], ["Verified", "docs"], ["Verified", "../"]]) {
    const reg = buildRegister(fixture({appendix, closures, files: ["proof.md"],
      overrides: [{id: "K-030", status, proof: [proof]}]}));
    assert.ok(reg.errors.length > 0);
    assert.equal(reg.totals.verified, 129);
    assert.equal(reg.rows.find(row => row.id === "K-030").state, "open");
  }
});

test("empty, out-of-repo linked and dangling proof never award a capability", () => {
  const appendix = full130((id) => (id === "K-030" ? "Open" : "Verified"));
  const closures = "| 1 | K-030 Governance | Observe the permitted policy. | Org admin, optional |";
  const outside = join(scratch, "outside-proof.md");
  writeFileSync(outside, "real content");
  for (const kind of ["empty", "outside-link", "dangling-link"]) {
    const f = fixture({appendix, closures, files: ["ok.md"],
      overrides: [{id: "K-030", status: "Verified", note: "n", proof: ["p.md"]}]});
    if (kind === "empty") writeFileSync(join(f.root, "p.md"), "");
    if (kind === "outside-link") symlinkSync(outside, join(f.root, "p.md"));
    if (kind === "dangling-link") symlinkSync(join(scratch, "no-such-file"), join(f.root, "p.md"));
    const reg = buildRegister(f);
    assert.ok(reg.errors.includes("K-030: broken proof link: p.md"), kind);
    assert.equal(reg.totals.verified, 129, kind);
    assert.equal(reg.rows.find((row) => row.id === "K-030").state, "open", kind);
  }
});

test("nonempty in-repo symlinked proof still counts", () => {
  const f = fixture({appendix: full130((id) => (id === "K-030" ? "Open" : "Verified")), files: ["real.md"],
    overrides: [{id: "K-030", status: "Verified", note: "n", proof: ["link.md"]}]});
  symlinkSync(join(f.root, "real.md"), join(f.root, "link.md"));
  const reg = buildRegister(f);
  assert.deepEqual(reg.errors, []);
  assert.equal(reg.totals.verified, 130);
});

test("override on an already verified ID and unknown ID are rejected", () => {
  const f = fixture({
    appendix: full130(),
    files: ["a.md"],
    overrides: [
      { id: "K-001", status: "Verified", note: "n", proof: ["a.md"] },
      { id: "K-999", status: "Verified", note: "n", proof: ["a.md"] },
    ],
  });
  const errs = buildRegister(f).errors;
  assert.ok(errs.includes("override on already verified ID: K-001"));
  assert.ok(errs.includes("override for unknown ID: K-999"));
});

test("handoff source still has its frozen appendix", () => {
  assert.ok(readFileSync(join(ROOT, HANDOFF), "utf8").includes("## Appendix"));
});
