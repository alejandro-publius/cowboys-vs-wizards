#!/usr/bin/env node
// Check native Agent Skills against the Kiro skills docs (https://kiro.dev/docs/skills/) and the Agent
// Skills specification: front matter, name and folder, length limits, string metadata, YAML plain-scalar
// pitfalls, duplicate names and relative links. Reads files only; writes nothing.
//
//   node .kiro/skills/workflow-kiro-skill-authoring/scripts/check-skills.mjs [path/to/SKILL.md ...]
//
// Without arguments, every .kiro/skills/*/SKILL.md and .agents/skills/*/SKILL.md under the current
// directory is checked. Front matter must stay in the plain subset this repository uses: one-line
// `key: value` fields and a `metadata:` block of indented one-line pairs. Anything else is reported
// instead of guessed. Exit 0 clean, 1 problems found, 2 usage error.
import {existsSync, readdirSync, readFileSync, statSync} from "node:fs";
import {basename, dirname, join, relative, resolve} from "node:path";
import {fileURLToPath} from "node:url";

const FIELDS = new Set(["name", "description", "license", "compatibility", "metadata", "allowed-tools"]);
const NAME = /^[a-z0-9]+(-[a-z0-9]+)*$/;
// Values a YAML 1.1 or 1.2 loader may read as a boolean, null or number instead of a string.
const NOT_STRING = /^(true|false|yes|no|on|off|y|n|null|~|[-+]?(\d[\d_]*)?\.?\d[\d_]*([eE][-+]?\d+)?|0x[0-9a-fA-F]+|0o[0-7]+|[-+]?\.(inf|nan))$/i;

function scalar(raw, where, problems) {
  const value = raw.trim();
  if (value.startsWith('"')) {
    if (!/^"(?:[^"\\]|\\.)*"$/.test(value)) return problems.push(`${where}: unterminated double-quoted value`), null;
    try { return JSON.parse(value); } catch { return problems.push(`${where}: unsupported escape in double-quoted value`), null; }
  }
  if (value.startsWith("'")) {
    if (!/^'(?:[^']|'')*'$/.test(value)) return problems.push(`${where}: unterminated single-quoted value`), null;
    return value.slice(1, -1).replaceAll("''", "'");
  }
  if (/^[[\]{}#&*!|>%@`,]/.test(value) || /^[-?:](\s|$)/.test(value)) problems.push(`${where}: plain value starts with a YAML indicator; quote it`);
  if (/:\s/.test(value) || value.endsWith(":")) problems.push(`${where}: plain value contains ": "; quote it or reword`);
  if (/\s#/.test(value)) problems.push(`${where}: plain value contains " #", which YAML reads as a comment`);
  return value;
}

function frontMatter(text, file, problems) {
  const lines = text.split("\n");
  if (lines[0] !== "---") return problems.push(`${file}: must start with a --- front matter line`), null;
  const end = lines.indexOf("---", 1);
  if (end < 0) return problems.push(`${file}: front matter is not closed with ---`), null;
  const fields = {}, metadata = {};
  let inMetadata = false, indent = null;
  for (let i = 1; i < end; i++) {
    const line = lines[i], where = `${file}:${i + 1}`;
    if (!line.trim() || /^\s*#/.test(line)) continue;
    const child = /^(\s+)([A-Za-z0-9_.-]+):(?:\s+(.*))?$/.exec(line);
    if (child && inMetadata && (indent === null || indent === child[1])) {
      indent = child[1];
      if (child[2] in metadata) problems.push(`${where}: duplicate metadata key ${child[2]}`);
      if (child[3] === undefined || !child[3].trim()) { problems.push(`${where}: metadata ${child[2]} needs a one-line string value`); continue; }
      const raw = child[3].trim();
      if (!/^["']/.test(raw) && NOT_STRING.test(raw)) problems.push(`${where}: metadata ${child[2]} would not load as a string; quote it`);
      metadata[child[2]] = scalar(raw, where, problems);
      continue;
    }
    const top = /^([A-Za-z0-9_-]+):(?:\s+(.*))?$/.exec(line);
    if (!top) { problems.push(`${where}: unsupported front matter line (use one-line key: value fields)`); continue; }
    const [, key, raw] = top;
    inMetadata = false;
    if (!FIELDS.has(key)) problems.push(`${where}: unknown field ${key}`);
    if (key in fields) problems.push(`${where}: duplicate field ${key}`);
    if (key === "metadata") {
      if (raw !== undefined && raw.trim()) problems.push(`${where}: metadata must be an indented block of key: value lines`);
      fields.metadata = metadata; inMetadata = true; indent = null;
      continue;
    }
    if (raw === undefined || !raw.trim()) { problems.push(`${where}: ${key} needs a one-line value`); continue; }
    if (/^[|>]/.test(raw.trim())) { problems.push(`${where}: block scalars are not supported here; use one line`); continue; }
    fields[key] = scalar(raw, where, problems);
  }
  return {fields, body: lines.slice(end + 1).join("\n")};
}

function links(body, absolute, file, problems) {
  let fenced = false;
  body.split("\n").forEach((line, index) => {
    if (/^\s*(```|~~~)/.test(line)) { fenced = !fenced; return; }
    if (fenced) return;
    const prose = line.replace(/`[^`]*`/g, "");
    for (const match of prose.matchAll(/\]\(<?([^)\s>]+)>?(?:\s+"[^"]*")?\)/g)) {
      const target = match[1];
      if (/^(https?:|mailto:|#)/i.test(target)) continue;
      const path = decodeURIComponent(target.split("#")[0].split("?")[0]);
      if (path && !existsSync(resolve(dirname(absolute), path))) problems.push(`${file}: broken relative link ${target} (body line ${index + 1})`);
    }
  });
}

export function checkSkills(files, root = process.cwd()) {
  const problems = [], names = new Map();
  for (const absolute of files) {
    const file = relative(root, absolute) || absolute;
    const text = readFileSync(absolute, "utf8").replace(/\r\n/g, "\n");
    const parsed = frontMatter(text, file, problems);
    if (!parsed) continue;
    const {name, description, compatibility, license} = parsed.fields;
    const folder = basename(dirname(absolute));
    if (typeof name !== "string" || !name) problems.push(`${file}: name is required`);
    else {
      if (!NAME.test(name) || name.length > 64) problems.push(`${file}: name "${name}" must be 1-64 lowercase letters, digits and single hyphens`);
      if (name !== folder) problems.push(`${file}: name "${name}" must match its folder "${folder}"`);
      if (names.has(name)) problems.push(`${file}: name "${name}" is also used by ${names.get(name)}`);
      names.set(name, file);
    }
    if (typeof description !== "string" || !description.trim()) problems.push(`${file}: description is required`);
    else {
      if (description.length > 1024) problems.push(`${file}: description is ${description.length} characters; the limit is 1024`);
      if (/[<>]/.test(description)) problems.push(`${file}: description contains < or >; keep it free of tag-like text`);
    }
    if (compatibility !== undefined && (typeof compatibility !== "string" || !compatibility || compatibility.length > 500)) {
      problems.push(`${file}: compatibility must be 1-500 characters`);
    }
    if (license !== undefined && (typeof license !== "string" || !license)) problems.push(`${file}: license must be a non-empty string`);
    if (!parsed.body.trim()) problems.push(`${file}: the instructions body after the front matter is empty`);
    links(parsed.body, absolute, file, problems);
  }
  return {checked: files.length, problems};
}

function discover(root) {
  const found = [];
  for (const dir of [".kiro/skills", ".agents/skills"]) {
    const base = join(root, dir);
    if (!existsSync(base)) continue;
    for (const entry of readdirSync(base, {withFileTypes: true})) {
      const skill = join(base, entry.name, "SKILL.md");
      if (entry.isDirectory() && existsSync(skill)) found.push(skill);
    }
  }
  return found.sort();
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const bad = args.find((arg) => basename(arg) !== "SKILL.md" || !existsSync(arg) || !statSync(arg).isFile());
  if (bad) {
    console.error(`check-skills: ${bad} is not an existing SKILL.md file\nUsage: node check-skills.mjs [path/to/SKILL.md ...]`);
    process.exit(2);
  }
  const files = args.length ? args.map((arg) => resolve(arg)) : discover(process.cwd());
  if (!files.length) {
    console.error("check-skills: no .kiro/skills/*/SKILL.md found; run from the repository root");
    process.exit(2);
  }
  const {checked, problems} = checkSkills(files);
  for (const problem of problems) console.log(problem);
  console.log(`check-skills: ${checked} skill(s), ${problems.length} problem(s)`);
  process.exit(problems.length ? 1 : 0);
}
