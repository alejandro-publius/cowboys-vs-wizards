import {mkdirSync, readFileSync, writeFileSync} from "node:fs";
import {join, resolve} from "node:path";
import {parseArgs} from "node:util";
import {fileURLToPath} from "node:url";
import {BackSide, DoubleSide, OrthographicCamera, Matrix4, Vector3} from "three";
import {TYPES} from "../src/game/showdown/cards.js";
import {makeBoardCardModel} from "../src/ui/showdown-3d/card-models.js";
import {tableCamera} from "../src/ui/showdown-3d/table-camera.js";

const troops = Object.entries(TYPES).filter(([, card]) => card.kind === "troop");
const views = {
  desktop: {viewport: [1440, 720], crop: [80, 78]},
  phone: {viewport: [375, 188], crop: [26, 19]},
};

function triangle(mask, width, height, a, b, c, side) {
  const edge = (p, q, x, y) => (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0]);
  const area = edge(a, b, c[0], c[1]);
  if (area === 0 || (side !== DoubleSide && (area > 0) === (side === BackSide))) return;
  const sign = Math.sign(area);
  const left = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0])));
  const right = Math.min(width - 1, Math.ceil(Math.max(a[0], b[0], c[0])));
  const top = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1])));
  const bottom = Math.min(height - 1, Math.ceil(Math.max(a[1], b[1], c[1])));
  for (let y = top; y <= bottom; y++) for (let x = left; x <= right; x++) {
    const px = x + 0.5, py = y + 0.5;
    if (sign * edge(a, b, px, py) >= 0 && sign * edge(b, c, px, py) >= 0 && sign * edge(c, a, px, py) >= 0) mask[y * width + x] = 1;
  }
}

function silhouette(model, {viewport, crop: [width, height]}) {
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 120);
  tableCamera({addEventListener() {}}, camera, () => {}, 1, [0, 0.62, 1.3], true).resize(...viewport);
  const view = new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  const center = new Vector3(0, 1.21, 0).applyMatrix4(view);
  const project = new Vector3(), matrix = new Matrix4();
  const mask = new Uint8Array(width * height);
  model.traverseVisible(mesh => {
    if (!mesh.isMesh) return;
    const geometry = mesh.geometry, position = geometry.attributes.position;
    matrix.multiplyMatrices(view, mesh.matrixWorld);
    const points = Array.from({length: position.count}, (_, i) => {
      project.fromBufferAttribute(position, i).applyMatrix4(matrix);
      // The illustrated board uses two CSS pixels per render pixel.
      return [width / 2 + (project.x - center.x) * viewport[0] / 4,
        height / 2 - (project.y - center.y) * viewport[1] / 4];
    });
    const index = geometry.index;
    const length = index?.count ?? position.count;
    for (let i = 0; i < length; i += 3) {
      const a = index ? index.getX(i) : i;
      const b = index ? index.getX(i + 1) : i + 1;
      const c = index ? index.getX(i + 2) : i + 2;
      // y runs down, so reverse the buffer's normal counterclockwise winding.
      triangle(mask, width, height, points[a], points[c], points[b], mesh.material.side);
    }
  });
  if (!mask.some(Boolean)) throw new Error("Empty silhouette");
  const rows = Array.from({length: height}, (_, i) => mask.subarray(i * width, (i + 1) * width).join(""));
  if (rows[0].includes("1") || rows.at(-1).includes("1") || rows.some(row => row[0] === "1" || row.at(-1) === "1")) {
    throw new Error("Silhouette reaches the comparison crop edge");
  }
  return rows;
}

export function overlap(a, b) {
  let shared = 0, marked = 0;
  for (let y = 0; y < a.length; y++) for (let x = 0; x < a[y].length; x++) {
    if (a[y][x] === "1" || b[y][x] === "1") marked++;
    if (a[y][x] === "1" && b[y][x] === "1") shared++;
  }
  return Math.round(100 * shared / marked);
}

export function measureRoster() {
  const roster = troops.map(([id, {name, side}]) => {
    const {model, rig} = makeBoardCardModel(id);
    rig?.pose({});
    model.position.set(0, 0.146, -0.07);
    model.updateMatrixWorld(true);
    const masks = Object.fromEntries(Object.entries(views).map(([name, view]) => {
      try {
        return [name, silhouette(model, view)];
      } catch (error) {
        throw new Error(`${id} at ${name} board scale: ${error.message}`, {cause: error});
      }
    }));
    return {id, name, side, masks};
  });
  return roster.map(troop => {
    const neighbors = Object.keys(views).map(view => [view, roster.filter(other => other !== troop).map(other =>
      ({id: other.id, overlap: overlap(troop.masks[view], other.masks[view])}))
      .sort((a, b) => b.overlap - a.overlap || a.id.localeCompare(b.id)).slice(0, 2)]);
    return {...troop, nearest: Object.fromEntries(neighbors)};
  });
}

export const escape = value => String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
export function graphic(rows, label) {
  const parts = [];
  rows.forEach((row, y) => {
    for (const run of row.matchAll(/1+/g)) parts.push(`M${run.index} ${y}h${run[0].length}v1h-${run[0].length}z`);
  });
  return `<svg role="img" aria-label="${escape(label)}" viewBox="0 0 ${rows[0].length} ${rows.length}" width="${rows[0].length * 2}" height="${rows.length * 2}"><path d="${parts.join("")}"/></svg>`;
}

function report(current, baseline, notes) {
  const rosterRows = current.map((troop, i) => {
    const before = baseline?.find(row => row.id === troop.id);
    const note = notes?.[troop.id];
    const cells = ["desktop", "phone"].map(view => `<td><div class="pair">${before ? graphic(before.masks[view], `${troop.name} before, ${view}`) : ""}${graphic(troop.masks[view], `${troop.name} current, ${view}`)}</div></td>`);
    return `<tr><th scope="row">${i + 1}. ${escape(troop.name)}</th>${cells.join("")}<td>${note ? `<strong>Before</strong> ${escape(note.before)}<br><strong>After</strong> ${escape(note.after)}` : escape(troop.nearest.phone.map(row => `${TYPES[row.id].name} ${row.overlap}%`).join(", "))}</td></tr>`;
  });
  const label = baseline ? "Before / after" : "Current";
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Showdown character silhouettes</title>
<style>
:root{font:16px system-ui;color:#eee6d7;background:#141a23}body{margin:0;padding:24px}main{max-width:1100px;margin:auto}h1{font:700 34px Georgia;margin:0 0 8px}p{color:#c7c0b4;margin:0 0 20px}table{width:100%;border-collapse:collapse}th,td{padding:8px 10px;text-align:left;border-bottom:1px solid #30394a}thead{background:#222c3a}tbody th{min-width:140px}.pair{display:flex;align-items:center;justify-content:center;gap:4px}.pair svg{background:#e3e0d6;flex:none;shape-rendering:crispEdges}td:last-child{min-width:265px;font-size:14px}strong{color:#ffe1aa}main{overflow-x:auto}
</style><main><h1>Showdown character silhouettes</h1><p>${current.length} playable troops · Default battle camera · Upright stance · Color, effects, and labels removed from the models</p>
<table><thead><tr><th>Character</th><th>Desktop · ${label}</th><th>Phone · ${label}</th><th>${notes ? "Design review" : "Nearest phone silhouettes"}</th></tr></thead><tbody>${rosterRows.join("")}</tbody></table></main></html>`;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const {values} = parseArgs({options: {out: {type:"string"}, before: {type:"string"}, notes: {type:"string"}}});
  if (!values.out) throw new Error("Usage: node scripts/showdown-silhouettes.mjs --out <directory> [--before <roster.json>] [--notes <notes.json>]");
  const read = path => path ? JSON.parse(readFileSync(path, "utf8")) : null;
  const roster = measureRoster();
  mkdirSync(values.out, {recursive:true});
  writeFileSync(join(values.out, "roster.json"), JSON.stringify(roster, null, 2) + "\n");
  writeFileSync(join(values.out, "Showdown_Roster_Silhouettes.html"), report(roster, read(values.before), read(values.notes)));
  console.log(`Rendered ${roster.length} desktop and phone silhouettes to ${values.out}.`);
}
