#!/usr/bin/env node
// Kiro capability scorecard for the K-001..K-130 register.
//
//   node scripts/kiro-capability-register.mjs          compact text
//   node scripts/kiro-capability-register.mjs --json   machine-readable
//
// Source of truth: the frozen version 53 appendix and the closure table in
// docs/design/kiro-130-antigravity-handoff.md. The 130 rows are parsed from
// that file at run time; this script keeps no second copy. The only data kept
// here is CURRENT_STATUS_OVERRIDES: closures proved after the baseline, each
// with relative proof files that must exist.
//
// Exit codes: 0 consistent; 1 integrity failure (reported); 2 usage error.
// Link checks require nonempty files inside the repository. The Markdown checker verifies anchors.

import { existsSync, readFileSync, realpathSync, statSync } from "node:fs";
import { dirname, isAbsolute, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

export const HANDOFF = "docs/design/kiro-130-antigravity-handoff.md";
export const EXPECTED_IDS = 130;
const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

// Proved after the version 53 baseline. Add an entry only with repo proof.
export const CURRENT_STATUS_OVERRIDES = [
  {
    id: "K-008",
    status: "Verified",
    note: "Alex kept the eligible-troop Hellfire rule; ruling, named test and referee agree.",
    proof: ["docs/evidence/showdown-hellfire-decision-packet.md"],
  },
  {
    id: "K-025",
    status: "Verified",
    note: "A matching IDE save ran the hook; an unrelated save left no receipt.",
    proof: ["docs/evidence/kiro-native-ide-hook-130.md"],
  },
];

const ID_RE = /^K-\d{3}$/;
const BASELINE_STATES = new Set(["Verified", "Verified with gaps", "Open", "Partial", "Research only"]);

function isInside(root, file) {
  const within = relative(root, file);
  return within !== ".." && !within.startsWith(".." + sep) && !isAbsolute(within);
}

// A proof file must be a nonempty regular file whose real path (symlinks
// followed) stays inside the repository root.
function isProofFile(root, from, target) {
  if (typeof target !== "string" || !target.trim() || isAbsolute(target)) return false;
  const file = resolve(from, target);
  if (!isInside(root, file)) return false;
  try {
    if (!isInside(realpathSync(root), realpathSync(file))) return false;
    const st = statSync(file);
    return st.isFile() && st.size > 0;
  } catch {
    return false;
  }
}

function cells(line) {
  if (!line.startsWith("|")) return null;
  return line.split("|").slice(1, -1).map((c) => c.trim());
}

function localLinks(text) {
  const out = [];
  for (const m of text.matchAll(/\]\(([^)\s]+)\)/g)) {
    const target = m[1].split("#")[0];
    if (target && !/^[a-z][a-z0-9+.-]*:/i.test(target)) out.push(target);
  }
  return out;
}

const stripLinks = (t) => t.replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/`/g, "");

export function parseHandoff(text) {
  const [body, appendix = ""] = text.split(/^## Appendix\b.*$/m);
  const baseline = [];
  for (const line of appendix.split("\n")) {
    const c = cells(line);
    if (c && c.length >= 4 && ID_RE.test(c[0])) {
      baseline.push({ id: c[0], capability: c[1], category: c[2], baselineStatus: c[3] });
    }
  }
  const closures = [];
  for (const line of body.split("\n")) {
    const c = cells(line);
    if (!c || c.length < 4 || !/^\d+$/.test(c[0])) continue;
    const m = c[1].match(/^(K-\d{3}) (.+)$/);
    if (!m) continue;
    closures.push({
      id: m[1],
      nextProof: stripLinks(c[2]),
      owner: stripLinks(c[3]),
      links: localLinks(c[2]),
    });
  }
  return { baseline, closures };
}

function gateOf(owner) {
  if (/^retired/i.test(owner)) return "deferred";
  if (/^completed/i.test(owner)) return "none";
  if (/optional/i.test(owner)) return "optional";
  return "required";
}

export function buildRegister({ root = REPO_ROOT, overrides = CURRENT_STATUS_OVERRIDES } = {}) {
  const errors = [];
  const handoffPath = resolve(root, HANDOFF);
  if (!existsSync(handoffPath)) {
    return { errors: [`missing source: ${HANDOFF}`], rows: [], categories: [], totals: null };
  }
  const { baseline, closures } = parseHandoff(readFileSync(handoffPath, "utf8"));

  const seen = new Map();
  for (const r of baseline) {
    if (seen.has(r.id)) errors.push(`duplicate ID in appendix: ${r.id}`);
    if (!r.capability || !r.category || !BASELINE_STATES.has(r.baselineStatus)) {
      errors.push(`${r.id}: incomplete or unrecognized appendix row`);
    }
    seen.set(r.id, r);
  }
  for (let n = 1; n <= EXPECTED_IDS; n++) {
    const id = `K-${String(n).padStart(3, "0")}`;
    if (!seen.has(id)) errors.push(`missing ID in appendix: ${id}`);
  }
  for (const id of seen.keys()) {
    const n = Number(id.slice(2));
    if (n < 1 || n > EXPECTED_IDS) errors.push(`ID outside K-001..K-130: ${id}`);
  }

  const closureById = new Map();
  for (const c of closures) {
    if (closureById.has(c.id)) errors.push(`duplicate ID in closure table: ${c.id}`);
    closureById.set(c.id, c);
    if (!seen.has(c.id)) errors.push(`closure table row not in appendix: ${c.id}`);
    if (!c.owner || !c.nextProof) errors.push(`${c.id}: closure table is missing an owner or next proof`);
    for (const link of c.links) {
      if (!isProofFile(root, dirname(handoffPath), link)) {
        errors.push(`${c.id}: broken link in closure table: ${link}`);
      }
    }
  }

  const overrideById = new Map();
  const overrideIds = new Set();
  for (const o of overrides) {
    const previousErrors = errors.length;
    if (overrideIds.has(o.id)) errors.push(`duplicate override: ${o.id}`);
    overrideIds.add(o.id);
    const base = seen.get(o.id);
    if (!base) errors.push(`override for unknown ID: ${o.id}`);
    else if (base.baselineStatus === "Verified") errors.push(`override on already verified ID: ${o.id}`);
    if (o.status !== "Verified") errors.push(`${o.id}: closure must have Verified status`);
    const proofs = Array.isArray(o.proof) ? o.proof : [];
    if (proofs.length === 0) errors.push(`${o.id}: override has no proof link`);
    for (const p of proofs) {
      if (!isProofFile(root, root, p)) errors.push(`${o.id}: broken proof link: ${p}`);
    }
    if (errors.length === previousErrors) overrideById.set(o.id, o);
  }

  const rows = [...seen.values()]
    .sort((a, b) => a.id.localeCompare(b.id))
    .map((b) => {
      const o = overrideById.get(b.id);
      const c = closureById.get(b.id);
      const row = { ...b, currentStatus: b.baselineStatus, state: "", gate: "none", nextProof: null, proof: [] };
      if (b.baselineStatus === "Verified") {
        row.state = "verified";
      } else if (o) {
        row.currentStatus = o.status;
        row.state = "closed-since-baseline";
        row.proof = o.proof;
        row.note = o.note;
      } else {
        row.state = b.baselineStatus.toLowerCase().replace(/\s+/g, "-");
        if (!c) {
          errors.push(`${b.id}: remaining (${b.baselineStatus}) but no closure-table next proof`);
        } else {
          row.nextProof = c.nextProof;
          row.owner = c.owner;
          row.gate = gateOf(c.owner);
          if (row.gate === "deferred") {
            row.state = "deferred";
            row.currentStatus = "Deferred";
          }
          if (row.gate === "none") {
            errors.push(`${b.id}: closure table says completed but no override with proof`);
          }
        }
      }
      return row;
    });

  const isVerified = (r) => r.state === "verified" || r.state === "closed-since-baseline";
  const categories = [];
  for (const r of rows) {
    let g = categories.find((x) => x.category === r.category);
    if (!g) categories.push((g = { category: r.category, total: 0, baselineVerified: 0, verified: 0, remaining: [] }));
    g.total++;
    if (r.baselineStatus === "Verified") g.baselineVerified++;
    if (isVerified(r)) g.verified++;
    else g.remaining.push(r.id);
  }
  const countBy = (key) => {
    const m = {};
    for (const r of rows) if (!isVerified(r)) m[r[key]] = (m[r[key]] || []).concat(r.id);
    return m;
  };
  const totals = {
    ids: rows.length,
    baselineVerified: rows.filter((r) => r.baselineStatus === "Verified").length,
    verified: rows.filter(isVerified).length,
    closedSinceBaseline: rows.filter((r) => r.state === "closed-since-baseline").map((r) => r.id),
    remainingByState: countBy("state"),
    remainingByGate: countBy("gate"),
  };
  return { errors, rows, categories, totals };
}

export function renderText(reg) {
  const out = [];
  const t = reg.totals;
  if (t) {
    out.push(`Kiro capability register: ${t.verified}/${t.ids} verified (baseline v53: ${t.baselineVerified}).`);
    out.push(`Closed since baseline: ${t.closedSinceBaseline.join(", ") || "none"}.`);
    out.push("", "By category (verified/total, remaining IDs):");
    for (const g of reg.categories) {
      out.push(`  ${g.category}: ${g.verified}/${g.total}${g.remaining.length ? "  " + g.remaining.join(" ") : ""}`);
    }
    out.push("", "Remaining by state:");
    for (const [k, ids] of Object.entries(t.remainingByState)) out.push(`  ${k} (${ids.length}): ${ids.join(" ")}`);
    out.push("", "Remaining by gate (required = human/native evidence still needed):");
    for (const [k, ids] of Object.entries(t.remainingByGate)) out.push(`  ${k} (${ids.length}): ${ids.join(" ")}`);
    out.push("", "Next proof per remaining ID:");
    for (const r of reg.rows.filter((x) => x.nextProof)) {
      out.push(`  ${r.id} [${r.state}; ${r.gate}; owner: ${r.owner}] ${r.nextProof}`);
    }
  }
  if (reg.errors.length) {
    out.push("", `INTEGRITY FAILURES (${reg.errors.length}):`);
    for (const e of reg.errors) out.push(`  - ${e}`);
  }
  return out.join("\n");
}

function main(argv) {
  const args = argv.slice(2);
  const unknown = args.filter((a) => a !== "--json");
  if (unknown.length) {
    console.error("usage: node scripts/kiro-capability-register.mjs [--json]");
    return 2;
  }
  const reg = buildRegister();
  console.log(args.includes("--json") ? JSON.stringify(reg, null, 2) : renderText(reg));
  return reg.errors.length ? 1 : 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main(process.argv);
}
