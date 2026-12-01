#!/usr/bin/env node
// K-110: project-only Kiro adoption dashboard built from native Kiro CLI V3
// stream-json receipts (JSONL) whose paths are given on the command line.
//
//   node scripts/kiro-session-metrics.mjs <stream.jsonl> [more.jsonl ...]
//
// Prints concise Markdown for a Night Shift maintainer.
//
// Scope and safety:
// - Reads only the files named on the command line. Paths that resolve inside
//   the user's home directory but outside this project are refused unread, so
//   ~/.kiro session stores, settings and credentials are never opened.
// - Prints only session IDs, statuses, stop reasons, model IDs and numbers.
//   No message text, tool input/output, error message or prompt is echoed.
// - Credits use the top-level metadata event’s per-turn meteringUsage. The
//   nested ACP credits field can be cumulative after a session is resumed.
//
// Exit codes: 0 report printed; 1 report printed but a file was refused or
// unreadable; 2 usage error.

import { createHash } from "node:crypto";
import { readFileSync, realpathSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { basename, dirname, relative, resolve, isAbsolute } from "node:path";
import { fileURLToPath } from "node:url";

const PROJECT_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const TERMINAL = new Set(["runFinished", "runError"]);
const SAFE_TOKEN = /^[A-Za-z0-9_.:@/+-]{1,96}$/;

const sha256 = (text) => createHash("sha256").update(text).digest("hex");
const safe = (value) => (typeof value === "string" && SAFE_TOKEN.test(value) ? value : null);
const inside = (child, parent) => {
  const rel = relative(parent, child);
  return rel === "" || (!rel.startsWith("..") && !isAbsolute(rel));
};

// Refuse home-directory paths that are not inside this project.
function admit(path) {
  const home = homedir();
  let projectReal = PROJECT_ROOT;
  try { projectReal = realpathSync(PROJECT_ROOT); } catch { /* keep resolved root */ }
  const refused = (p) => home && inside(p, home) && !inside(p, PROJECT_ROOT) && !inside(p, projectReal);
  const refusal = { ok: false, reason: "refused: home directory outside the project" };
  if (refused(resolve(path))) return refusal;
  let real;
  try {
    real = realpathSync(resolve(path));
  } catch {
    return { ok: false, reason: "not found" };
  }
  if (refused(real)) return refusal;
  try {
    if (!statSync(real).isFile()) return { ok: false, reason: "not a regular file" };
  } catch {
    return { ok: false, reason: "unreadable" };
  }
  return { ok: true, real };
}

// Native V3 lines are {type, data}. Sanitized public marker files use a flat
// {event, sessionId, status} shape; accept both.
function normalize(record) {
  if (!record || typeof record !== "object" || Array.isArray(record)) return null;
  if (typeof record.type === "string" && record.data && typeof record.data === "object") {
    return { type: record.type, data: record.data };
  }
  if (typeof record.event === "string") return { type: record.event, data: record };
  return null;
}

function creditsOf(type, data) {
  return type === "metadata" && Array.isArray(data.meteringUsage) ? data.meteringUsage : null;
}

function hasTurnSummaries(data) {
  return Boolean(data.update?._meta?.kiro?.promptTurnSummaries ?? data._meta?.kiro?.promptTurnSummaries ?? data.promptTurnSummaries);
}

function modelOf(data) {
  const update = data.update ?? {};
  const kiro = update._meta?.kiro ?? data._meta?.kiro ?? {};
  const pick = (value) => safe(typeof value === "object" && value ? value.currentValue ?? value.current_value ?? value.value : value);
  for (const value of [kiro.selectedModel, kiro.modelId, kiro.model, update.currentModelId, update.modelId, data.modelId, data.model]) {
    const model = pick(value);
    if (model) return model;
  }
  const options = update.configOptions ?? update.config_options;
  if (Array.isArray(options)) {
    for (const option of options) {
      if (option && (option.id === "model" || option.category === "model")) {
        const model = pick(option);
        if (model) return model;
      }
    }
  }
  return null;
}

// Split one stream into turns, each ending at a terminal event.
function parseStream(text) {
  const lines = text.split(/\r?\n/);
  const turns = [];
  const malformed = [];
  let untyped = 0;
  let current = { lines: [], events: [] };
  lines.forEach((raw, index) => {
    const line = raw.trim();
    if (!line) return;
    current.lines.push(line);
    let parsed;
    try {
      parsed = JSON.parse(line);
    } catch {
      malformed.push(index + 1);
      return;
    }
    const event = normalize(parsed);
    if (!event) { untyped += 1; return; }
    current.events.push({ ...event, line: index + 1 });
    if (TERMINAL.has(event.type)) {
      turns.push({ ...current, complete: true });
      current = { lines: [], events: [] };
    }
  });
  if (current.lines.length) turns.push({ ...current, complete: false });
  return { turns, malformed, untyped };
}

function summarizeTurn(turn, models) {
  const issues = [];
  const creditsBySession = new Map();
  let summaries = 0;
  const terminal = turn.complete ? turn.events.at(-1) : null;
  for (const { type, data, line } of turn.events) {
    const session = safe(data.sessionId);
    if (hasTurnSummaries(data)) summaries += 1;
    const credits = creditsOf(type, data);
    if (credits && (!terminal || session === safe(terminal.data.sessionId))) {
      const key = session ?? "(no sessionId)";
      if (!session) issues.push(`line ${line}: credits record without sessionId`);
      const list = creditsBySession.get(key) ?? [];
      list.push({ line, credits });
      creditsBySession.set(key, list);
    }
  }
  let run = null;
  if (terminal) {
    const session = safe(terminal.data.sessionId);
    if (!session) issues.push(`line ${terminal.line}: ${terminal.type} without a usable sessionId`);
    const status = terminal.type === "runError" ? "error" : safe(terminal.data.status);
    if (terminal.type === "runFinished" && !status) issues.push(`line ${terminal.line}: runFinished without status`);
    run = {
      type: terminal.type,
      session,
      status: status ?? "unavailable",
      stopReason: safe(terminal.data.stopReason) ?? (terminal.type === "runError" ? null : "unavailable"),
      stage: terminal.type === "runError" ? safe(terminal.data.stage) ?? "unavailable" : null,
      model: session ? models.get(session) ?? "unavailable" : "unavailable",
    };
  }
  // One credits value per session per turn. Identical repeats collapse; if
  // distinct records remain, the latest is used and the turn is flagged.
  const credits = [];
  for (const [session, records] of creditsBySession) {
    const distinct = [...new Map(records.map((r) => [JSON.stringify(r.credits), r])).values()];
    const chosen = distinct.at(-1);
    for (const r of distinct.slice(0, -1)) {
      if (r.credits.some((e) => typeof (e?.usage ?? e?.value) !== "number")) issues.push(`line ${r.line}: credits entry with missing or invalid usage`);
    }
    if (distinct.length > 1) issues.push(`session ${session}: ${distinct.length} distinct credits records in one turn; latest (line ${chosen.line}) used`);
    let units = 0;
    let observed = false;
    const other = [];
    for (const entry of chosen.credits) {
      const usage = entry?.usage ?? entry?.value;
      if (typeof usage !== "number" || !Number.isFinite(usage) || usage < 0) {
        issues.push(`line ${chosen.line}: credits entry with missing or invalid usage`);
      } else if (entry.unit === "credit") {
        units += usage;
        observed = true;
      } else {
        other.push(`${usage} ${safe(entry.unit) ?? "unknown unit"}`);
      }
    }
    if (other.length) issues.push(`line ${chosen.line}: non-credit units not summed (${other.join(", ")})`);
    credits.push({ session, units: observed ? units : null });
  }
  if (credits.length > 1) issues.push(`turn has credits for ${credits.length} sessions; parent/child accounting is not established`);
  return { run, credits, summaries, issues };
}

function main(argv) {
  if (!argv.length || argv.includes("-h") || argv.includes("--help")) {
    process.stderr.write("usage: node scripts/kiro-session-metrics.mjs <stream.jsonl> [more.jsonl ...]\n");
    return 2;
  }
  const files = [];
  const seenFiles = new Map();
  const seenTurns = new Set();
  const runs = [];
  const sessionsSeen = new Set();
  const creditTurns = [];
  let duplicateTurns = 0;
  let incompleteTurns = 0;
  let summaryEvents = 0;
  let failedFiles = 0;

  for (const path of argv) {
    const label = basename(path);
    const admitted = admit(path);
    if (!admitted.ok) {
      files.push({ label, note: admitted.reason });
      failedFiles += 1;
      continue;
    }
    let text;
    try {
      text = readFileSync(admitted.real, "utf8");
    } catch {
      files.push({ label, note: "unreadable" });
      failedFiles += 1;
      continue;
    }
    const digest = sha256(text);
    if (seenFiles.has(digest)) {
      files.push({ label, digest, note: `identical to ${seenFiles.get(digest)}; skipped` });
      continue;
    }
    seenFiles.set(digest, label);
    const { turns, malformed, untyped } = parseStream(text);
    const models = new Map();
    const issues = [];
    let fileRuns = 0;
    for (const turn of turns) {
      // Session and model tracking also covers duplicate turns, so a later
      // turn in the same stream still inherits the model selected earlier.
      for (const e of turn.events) {
        const s = safe(e.data.sessionId);
        if (!s) continue;
        sessionsSeen.add(s);
        const model = modelOf(e.data);
        if (model) models.set(s, model);
      }
      const key = sha256(turn.lines.join("\n"));
      if (seenTurns.has(key)) { duplicateTurns += 1; continue; }
      seenTurns.add(key);
      const summary = summarizeTurn(turn, models);
      summaryEvents += summary.summaries;
      issues.push(...summary.issues);
      if (summary.run) { runs.push({ ...summary.run, file: label }); fileRuns += 1; }
      else incompleteTurns += 1;
      for (const c of summary.credits) creditTurns.push({ ...c, file: label });
    }
    if (malformed.length) issues.push(`${malformed.length} malformed JSON line(s): ${malformed.slice(0, 10).join(", ")}${malformed.length > 10 ? ", ..." : ""}`);
    if (untyped) issues.push(`${untyped} JSON line(s) without a type/event field`);
    if (!turns.some((t) => t.complete)) issues.push("no runFinished or runError: no terminal run");
    else if (!turns.at(-1).complete) issues.push("events after the last terminal event (incomplete turn)");
    files.push({ label, digest, runs: fileRuns, issues });
  }

  const count = (items, key) => {
    const map = new Map();
    for (const item of items) map.set(item[key], (map.get(item[key]) ?? 0) + 1);
    return [...map].sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0])));
  };
  const terminalSessions = new Set(runs.map((r) => r.session).filter(Boolean));
  const successes = runs.filter((r) => r.type === "runFinished" && r.status === "success").length;
  const observedCredits = creditTurns.filter((c) => c.units !== null);
  const totalCredits = observedCredits.reduce((sum, c) => sum + c.units, 0);
  const resumed = [...count(runs.filter((r) => r.session), "session")].filter(([, n]) => n > 1);
  const fmt = (n) => (Math.round(n * 1e6) / 1e6).toString();

  const out = [];
  out.push("# Kiro adoption dashboard (supplied V3 receipts only)", "");
  out.push(`Receipts: ${argv.length} path(s), ${seenFiles.size} distinct stream(s) read.`);
  out.push("Scope: native stream metadata in the named files. Not account billing, balance or telemetry.", "");
  out.push("| Measure | Value |", "| --- | --- |");
  out.push(`| Distinct session IDs (any event) | ${sessionsSeen.size} |`);
  out.push(`| Sessions with a terminal run | ${terminalSessions.size} |`);
  out.push(`| Terminal runs (runFinished + runError) | ${runs.length} |`);
  out.push(`| Successful runs (runFinished status success) | ${successes} |`);
  out.push(`| runError runs | ${runs.filter((r) => r.type === "runError").length} |`);
  out.push(`| Sessions with more than one terminal run (resume turns) | ${resumed.length} |`);
  out.push(`| Duplicate turns skipped (identical content) | ${duplicateTurns} |`);
  out.push(`| Turns without a terminal event | ${incompleteTurns} |`);
  out.push(`| Turns with observed credits | ${observedCredits.length} of ${runs.length + incompleteTurns} |`);
  out.push(`| Observed per-turn credits, summed | ${observedCredits.length ? fmt(totalCredits) : "unavailable"} |`);
  out.push(`| promptTurnSummaries events (not added) | ${summaryEvents} |`, "");

  out.push("## Outcomes", "");
  if (!runs.length) out.push("No terminal runs found.");
  else {
    out.push("| Status | Stop reason | Runs |", "| --- | --- | --- |");
    for (const [key, n] of count(runs.map((r) => ({ k: `${r.status} | ${r.type === "runError" ? `runError stage ${r.stage}` : r.stopReason}` })), "k")) out.push(`| ${key} | ${n} |`);
  }
  out.push("", "## Models (per terminal run)", "");
  if (!runs.length) out.push("No terminal runs found.");
  else {
    out.push("| Model | Runs |", "| --- | --- |");
    for (const [model, n] of count(runs, "model")) out.push(`| ${model} | ${n} |`);
  }
  out.push("", "## Sessions", "");
  if (!runs.length) out.push("No terminal runs found.");
  else {
    out.push("| Session | Runs | Successes | Credits observed |", "| --- | --- | --- | --- |");
    for (const [session, n] of count(runs, "session")) {
      const ok = runs.filter((r) => r.session === session && r.type === "runFinished" && r.status === "success").length;
      const mine = observedCredits.filter((c) => c.session === session);
      const credit = mine.length ? `${fmt(mine.reduce((s, c) => s + c.units, 0))} (${mine.length} turn${mine.length > 1 ? "s" : ""})` : "unavailable";
      out.push(`| ${session ?? "unavailable"} | ${n} | ${ok} | ${credit} |`);
    }
    const creditOnly = [...new Set(observedCredits.map((c) => c.session))].filter((s) => !terminalSessions.has(s));
    if (creditOnly.length) out.push("", `Credits also observed for ${creditOnly.length} session(s) without their own terminal run (for example workflow children): ${creditOnly.join(", ")}.`);
  }
  out.push("", "## Receipts and data quality", "");
  out.push("| File | SHA-256 (12) | Terminal runs | Notes |", "| --- | --- | --- | --- |");
  for (const f of files) {
    const notes = f.note ?? (f.issues.length ? f.issues.slice(0, 6).join("; ") + (f.issues.length > 6 ? `; +${f.issues.length - 6} more` : "") : "ok");
    out.push(`| ${f.label.replace(/\|/g, "\\|")} | ${f.digest ? f.digest.slice(0, 12) : "-"} | ${f.runs ?? "-"} | ${notes.replace(/\|/g, "\\|")} |`);
  }
  out.push("", "Rules: identical files and identical turns count once; a resumed session's later turns count as extra terminal runs. Credits are summed per turn only where a `credit`-unit record was observed; other fields show `unavailable`.");
  process.stdout.write(out.join("\n") + "\n");
  return failedFiles ? 1 : 0;
}

process.exitCode = main(process.argv.slice(2));
