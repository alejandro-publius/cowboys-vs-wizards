// Rebuild the Update Arcs poster from its approved painting using libwebp's command-line tools.
// For the full original layout: node scripts/render-sundown-loop.mjs --full <output.webp>
import {execFileSync} from "node:child_process";
import {mkdtempSync, readFileSync, rmSync, writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import path from "node:path";
import {fileURLToPath} from "node:url";

const artDir = fileURLToPath(new URL("../assets/menu/attack-gallery/", import.meta.url));
const poster = {x: 1292, y: 130, width: 342, height: 290};
const frameCount = 120;
const frameMs = 40;
const tau = 2 * Math.PI;

// The two tails are a single piece of fabric. The notch opening onto the canyon
// is part of the outline. Coordinates start at (1294, 279) on the painting.
const cloth = {x: 1294, y: 279, width: 103, height: 82};
const outline = [
  [0,14], [4,12], [10,10], [20,10], [25,12], [31,14], [37,17], [44,20],
  [51,20], [57,19], [65,16], [71,13], [76,11], [86,11], [94,13], [102,18],
  [101,21], [94,23], [87,26], [80,30], [73,35], [67,40], [60,44], [55,48],
  [50,51], [46,55], [43,57], [38,60], [34,63], [30,66], [28,71], [26,74],
  [21,74], [18,73], [16,70], [16,64], [19,61], [21,58], [20,55], [17,52],
  [14,50], [8,50], [5,51], [2,53], [0,56], [0,41], [4,39], [10,37],
  [15,36], [19,34], [20,31], [19,25], [16,22], [12,20], [7,20], [3,21], [0,23],
];

function insideCloth(x, y) {
  let inside = false;
  for (let i = 0, previous = outline.length - 1; i < outline.length; previous = i++) {
    const [ax, ay] = outline[previous], [bx, by] = outline[i];
    if ((ay > y) !== (by > y) && x < ax + (y - ay) * (bx - ax) / (by - ay)) inside = !inside;
  }
  return inside;
}

function prepareCloth(width, left, top) {
  return Array.from({length: cloth.width}, (_, x) => {
    // Take the antialiased ink at the silhouette along with the red paint.
    const mask = Array.from({length: cloth.height}, (_, y) =>
      [[0,0], [0,-2], [0,2], [-2,0], [2,0], [-1,-1], [1,-1], [-1,1], [1,1]]
        .some(([dx, dy]) => insideCloth(x + dx + .5, y + dy + .5)));
    const index = y => 3 * ((top + y) * width + left + x);
    // Only an originally hidden strip can be uncovered. Give it a fixed backing
    // sampled from the canyon immediately above or below that edge.
    const backing = mask.map((covered, y) => {
      if (!covered) return index(y);
      let above = y - 1, below = y + 1;
      while (mask[above]) above--;
      while (mask[below]) below++;
      const gapAbove = y - above, gapBelow = below - y;
      return index(gapAbove < gapBelow
        ? above - Math.min(3, gapAbove - 1) : below + Math.min(3, gapBelow - 1));
    });
    const distance = Math.max(0, (90 - x) / 90);
    const amplitude = 7.4 * distance ** 1.22;
    return {mask, index, backing, distance, amplitude};
  });
}

function ripple(pixels, still, columns, phase) {
  for (const {mask, index, backing, distance, amplitude} of columns) {
    if (!amplitude) continue; // Collar, shoulder and coat stay pinned.
    const crest = 2 * phase - 6.5 * distance;
    const gust = phase - 4.2 * distance + .7;
    const offset = y => {
      const hem = (y - 33) / 46;
      return amplitude * (.77 * Math.sin(crest - .7 * hem) + .23 * Math.sin(gust - .35 * hem));
    };
    for (let y = 0; y < cloth.height; y++) {
      // Quarter-pixel steps preserve the pixel-art folds as they lift.
      const from = y - Math.round(4 * offset(y - offset(y))) / 4;
      const a = Math.floor(from), fraction = from - a;
      if (!mask[y] && !mask[a] && !mask[a + 1]) continue;
      const first = mask[a] ? index(a) : backing[y];
      const second = mask[a + 1] ? index(a + 1) : backing[y];
      const target = index(y);
      for (let c = 0; c < 3; c++) {
        pixels[target + c] = Math.round(still[first + c] * (1 - fraction) + still[second + c] * fraction);
      }
    }
  }
}

function glintRay(along, across, length) {
  const taper = Math.max(0, 1 - Math.abs(along) / length);
  return Math.sqrt(taper) * Math.max(0, 1 - Math.abs(across) / (.55 + 1.8 * taper));
}

function lightOrb(pixels, still, width, cx, cy, phase) {
  const light = (1 - Math.cos(phase)) / 2;
  // The glass catches light on its upper rim. The small reflection sweeps back
  // into the shadow after its four tapered points reach their full length.
  const sweep = (1 + Math.sin(phase + .4)) / 2;
  const angle = Math.PI * (1.03 + .88 * sweep);
  const glintX = 6.5 * Math.cos(angle), glintY = 7 * Math.sin(angle);
  const alignment = (1 + Math.cos(phase - .35)) / 2;
  const flare = alignment ** 8;
  for (let dy = -21; dy <= 21; dy++) {
    for (let dx = -21; dx <= 21; dx++) {
      const radius = Math.hypot(dx, dy);
      if (radius >= 21) continue;
      const edge = Math.max(0, 1 - (radius / 21) ** 2) ** 2;
      const at = 3 * ((cy + dy) * width + cx + dx);
      // Preserve the ink of the orb's dark rim while lifting the painted violet and white.
      const rim = radius < 8 && still[at + 1] < 55 ? .35 : 1;
      const bloom = light * edge * rim;
      const x = dx - glintX, y = dy - glintY;
      const distance2 = x * x + y * y;
      const u = .94 * x - .34 * y, v = .34 * x + .94 * y;
      const rays = Math.max(glintRay(u, v, 3 + 13 * flare), glintRay(v, u, 3 + 8 * flare));
      const rimBand = Math.max(0, 1 - 5 * Math.abs(Math.hypot(dx / 6.5, dy / 7) - 1));
      const gleam = Math.min(1, (21 - radius) / 2) * Math.min(1,
        (.25 + .55 * alignment) * Math.exp(-distance2 / 3)
        + .32 * alignment * rimBand * Math.exp(-distance2 / 36) + 1.2 * flare * rays);
      // Screen the violet bloom first, then catch the edge in pearl-white.
      const channel = (value, halo, highlight) =>
        Math.round(255 - (255 - value) * (1 - halo * bloom) * (1 - highlight * gleam));
      pixels[at] = channel(still[at], .57, 1);
      pixels[at + 1] = channel(still[at + 1], .31, .85 + .15 * flare);
      pixels[at + 2] = channel(still[at + 2], .83, 1);
    }
  }
}

function render(full, output) {
  const region = full ? {x: 0, y: 0, width: 1672, height: 941} : poster;
  const {x, y, width, height} = region;
  const temp = mkdtempSync(path.join(tmpdir(), "sundown-loop-"));
  try {
    const source = path.join(temp, "source.ppm");
    // Decode the whole sheet before cropping. Chroma upsampling at the edges of
    // a decoder-level crop would change the outermost pixels of the still.
    execFileSync("dwebp", [path.join(artDir, "update-arcs.webp"), "-quiet", "-ppm", "-o", source]);
    const ppm = readFileSync(source);
    const sheetHeader = Buffer.from("P6\n1672 941\n255\n");
    if (!ppm.subarray(0, sheetHeader.length).equals(sheetHeader) || ppm.length !== sheetHeader.length + 1672 * 941 * 3) {
      throw new Error("Unexpected dimensions or pixel format for the Update Arcs painting");
    }
    const header = Buffer.from(`P6\n${width} ${height}\n255\n`);
    const still = Buffer.alloc(width * height * 3);
    for (let row = 0; row < height; row++) {
      const start = sheetHeader.length + 3 * ((row + y) * 1672 + x);
      ppm.copy(still, row * width * 3, start, start + width * 3);
    }
    const columns = prepareCloth(width, cloth.x - x, cloth.y - y);
    const frames = [];
    for (let frame = 0; frame < frameCount; frame++) {
      const phase = tau * frame / frameCount;
      const pixels = Buffer.from(still);
      ripple(pixels, still, columns, phase);
      lightOrb(pixels, still, width, 1524 - x, 293 - y, phase);
      const filename = path.join(temp, `frame-${frame}.ppm`);
      writeFileSync(filename, Buffer.concat([header, pixels]));
      frames.push(filename);
    }
    // Omit the duplicate endpoint so the last frame advances one normal step into the first.
    execFileSync("img2webp", ["-loop", "0", "-min_size", "-lossless", "-d", frameMs, ...frames, "-o", output]);
  } finally {
    rmSync(temp, {recursive: true, force: true});
  }
}

const full = process.argv[2] === "--full";
if (full && !process.argv[3]) throw new Error("--full requires an output WebP path");
render(full, full ? process.argv[3] : path.join(artDir, "sundown-mesa-loop.webp"));
