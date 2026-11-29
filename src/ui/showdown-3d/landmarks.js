const clay = [0xa27559, 0x8f614c, 0xb18464];
const crag = [0x4f4c70, 0x5c577e, 0x777294];

export function formations(b, strata, columns) {
  for (const [x, z, width, height, depth, spin] of columns) {
    for (let layer = 0; layer < 3; layer++) {
      const scale = 1 - layer * 0.13;
      b.piece(
        "rock",
        strata[layer],
        x + layer * 0.1,
        height * (0.23 + 0.235 * layer),
        z,
        width * scale,
        height * 0.54,
        depth * scale,
        0,
        spin + layer * 0.24,
      );
    }
  }
}

function cacti(b, x, z, h) {
  b.piece("round", 0x537e56, x, h * 0.48, z, 0.23 * h, h, 0.23 * h);
  for (const arm of [-1, 1]) {
    const y = h * (0.55 + arm * 0.09);
    b.box(0x639369, x + 0.16 * h * arm, y, z, 0.29 * h, 0.13 * h, 0.12 * h, 0, 0, 0.23 * arm);
    b.piece("round", 0x639369, x + 0.3 * h * arm, y + 0.18 * h, z, 0.14 * h, 0.44 * h, 0.14 * h);
  }
}

function crystal(b, x, z, size) {
  b.piece("rock", 0x474462, x, 0.13 * size, z, 0.8 * size, 0.38 * size, 0.67 * size, 0, 0.8);
  b.piece("crystal", 0x65b5b9, x, 0.52 * size, z, 0.45 * size, 1.01 * size, 0.41 * size, -0.24, 0.42, 0.17);
  b.piece(
    "crystal",
    0x9072b9,
    x + 0.23 * size,
    0.32 * size,
    z + 0.12 * size,
    0.28 * size,
    0.67 * size,
    0.27 * size,
    0.18,
    0.36,
    -0.37,
  );
}

export function bluePine(b, x, z, h) {
  b.piece("round", 0x51435e, x, 0.34 * h, z, 0.14 * h, 0.68 * h, 0.16 * h);
  for (let layer = 0; layer < 3; layer++) {
    const color = [0x3d5a6a, 0x516f83, 0x527b86][layer];
    const spread = h * (0.75 - 0.15 * layer);
    b.piece("cone", color, x, 0.5 * h + layer * 0.24 * h, z, spread, 0.63 * h, spread, 0, layer * 0.64);
  }
}

function ridgeLandmarks(b) {
  const x = -5.8,
    z = -6.25;
  b.box(0x8e674f, x, 0.075, z + 0.1, 3.48, 0.15, 1.56);
  b.box(0x6c4a39, x, 0.46, z - 0.45, 2.91, 0.77, 0.12);
  b.box(0xa47154, x, 1.1, z - 0.17, 3.13, 0.125, 1.41, 0.12);
  for (const dx of [-1.35, 0, 1.35]) {
    b.box(0x8a6348, x + dx, 0.58, z + 0.56, 0.09, 1.03, 0.09);
    b.box(0x584037, x + dx, 1.04, z + 0.62, 0.14, 0.094, 0.14);
  }
  b.sign("DEPOT", x, 1.02, z + 0.66, 1.59, 0.235, "#c49d72", "#513326");
  const archZ = -6.26;
  for (const dx of [-0.69, 0.69]) {
    b.box(0x706680, 6.42 + dx, 0.68, archZ, 0.36, 1.3, 0.49);
    b.box(0x9589a8, 6.42 + dx, 1.3, archZ, 0.48, 0.17, 0.53);
    b.box(0x81acb3, 6.42 + dx, 0.91, archZ + 0.26, 0.13, 0.36, 0.053);
  }
  b.box(0x827091, 6.42, 1.49, archZ, 1.86, 0.24, 0.49);
  b.piece("ring", 0xc0a5d0, 6.42, 1.92, archZ, 0.63, 0.62, 0.63, Math.PI / 2);
  b.piece("crystal", 0x8ce1d0, 6.42, 1.93, archZ, 0.3, 0.52, 0.31, 0, 0.43);
  bluePine(b, 4.48, -7.11, 1.7);
  bluePine(b, 7.56, -7.28, 1.21);
}

export function addLandmarks(b) {
  ridgeLandmarks(b);
  formations(b, clay, [
    [-15.72, -4, 2.34, 2.84, 2.1, 0.41],
    [-16.37, -1.77, 1.62, 1.45, 1.76, 0.97],
    [-14.27, -3.45, 1.42, 1.23, 1.55, 0.2],
    [-16.18, 3.42, 1.24, 0.73, 1.2, 0.78],
    [-13.88, 6.42, 1.17, 0.53, 0.92, 0.28],
  ]);
  formations(b, crag, [
    [15.16, -4.69, 2.08, 1.87, 2.42, 0.62],
    [16.26, -2.4, 1.8, 2.8, 2.01, 0.82],
    [16.3, 1.8, 1.69, 1.28, 2.04, 0.1],
    [13.64, 6.72, 1.29, 0.54, 0.94, 0.78],
  ]);
  for (const [x, z, h] of [
    [-16.95, 0.21, 1.38],
    [-16.22, 0.44, 0.7],
    [-14.61, 1.64, 0.94],
    [-15.01, 4.89, 1.09],
    [-12.18, 5.9, 0.59],
    [-7.01, 6.09, 0.77],
    [-2.71, 6.5, 0.67],
  ])
    cacti(b, x, z, h);
  for (const [x, z, h] of [
    [15.25, -3.37, 1.4],
    [16.88, -1.28, 1.32],
    [16.06, 1.16, 1.17],
    [14.84, 2.55, 0.88],
    [13.99, 6.67, 0.72],
  ])
    bluePine(b, x, z, h);
  for (const [x, z, h] of [
    [7.03, 6.4, 1.03],
    [10.8, 6.48, 0.78],
    [14.35, 6.06, 0.92],
    [15.49, 2.55, 1.01],
    [15.33, -0.46, 1.21],
    [2.55, -6.3, 0.81],
  ])
    crystal(b, x, z, h);
  for (const [x, z] of [
    [14.78, 3.18],
    [15.46, 3.39],
    [14.96, 4.1],
    [15.23, 4.84],
    [16.05, 4.22],
  ]) {
    b.box(0x4c495e, x, 0.065, z, 0.53, 0.13, 0.37);
    b.box(0x8a879b, x, 0.4, z, 0.38, 0.68, 0.141, 0, 0.16, 0.12);
    b.piece("rock", 0x9d96ad, x - 0.048, 0.72, z, 0.38, 0.21, 0.17, 0, 0.26);
  }
  // The canyon passes the saloon through a gate without crossing the playable field.
  for (const x of [-15.35, -14.06]) {
    b.box(0x6b4837, x, 0.58, 6.9, 0.118, 1.16, 0.122);
    b.box(0xba8a61, x, 1.17, 6.9, 0.16, 0.06, 0.153);
  }
  b.box(0x885e46, -14.7, 0.99, 6.9, 1.39, 0.082, 0.112);
}

// A dry wash divides Boot Hill's outskirts. The two banks share a contour
// so the western sand can bend into the ruined court on either side of town.
function bootHillBanks(b, floor) {
  const sand = 0xac896d, shale = 0x596969;
  const washX = z => 1.6 * Math.sin(z * 0.27) + 2.3 * Math.sin(z * 0.11);
  for (let row = -64; row < 64; row++) {
    const depth = 2.5, z = (row + 0.5) * depth;
    const lip = washX(z);
    const west = lip - 0.84, east = lip + 0.84;
    b.box(sand, (west - 160) / 2, floor - 0.25, z, 160 + west, 0.5, depth);
    b.box(shale, (east + 160) / 2, floor - 0.25, z, 160 - east, 0.5, depth);
    b.box(0x806b59, lip, floor - 0.37, z, 1.68, 0.50, depth);
    if (Math.abs(z) > 40 || Math.abs(z) < 8) continue;
    b.piece("rock", clay[1], west, floor, z - 0.48, 0.58, 0.27, 1.44, 0, row);
    b.piece("rock", crag[1], east, floor, z + 0.54, 0.47, 0.32, 1.08, 0, row);
  }

  // The plank crossing meets a broken flagstone road behind the depot.
  const crossingZ = -11.8, bridgeX = washX(crossingZ);
  for (const offset of [-0.7, 0.7])
    b.box(0x62473b, bridgeX, floor + 0.06, crossingZ + offset, 4.7, 0.16, 0.16);
  for (let plank = -7; plank <= 7; plank++)
    b.box(plank % 3 ? 0xa37753 : 0xb48a61, bridgeX + plank * 0.31, floor + 0.21,
      crossingZ, 0.285, 0.14, 1.76 + 0.08 * Math.cos(plank));
  for (let i = 0; i < 32; i++) {
    const x = bridgeX + 2.6 + i * 0.82;
    const z = crossingZ + 1.5 * Math.sin(i * 0.19);
    for (let row = -1; row <= 1; row++) {
      if (row !== 0 && (i + row + 2) % 6 === 0) continue;
      b.box(crag[(i + row + 4) % 3], x + row * 0.18, floor + 0.055,
        z + row * 0.64, 0.77, 0.12, 0.57, 0, Math.cos(i + row) * 0.12);
    }
  }

  formations(b, clay, [[-18,-14,7.4,3.8,4.8,.2], [-13,-16,5.3,2.7,4.1,1.1],
    [-9,-17,3.5,1.9,3.6,.6], [-23,11,5.8,2.2,4.8,.7]]);
  for (const [x,z,h] of [[8,-15,2.7],[10,-16,3.4],[11,-14,1.9],[18,-11,2.8],[19,-13,3.3]])
    bluePine(b,x,z,h);
}

// Continue the tabletop at curb height. The shallow step keeps the original
// field outline readable while the camera can orbit across continuous ground.
export function addOutskirts(b, venue) {
  const bank = venue?.creek ? 1.35 : 0;
  const floor = -0.16;
  if (!venue) bootHillBanks(b, floor);
  else for (const side of [-1, 1]) {
    const sand = side < 0;
    const base = venue.ground[venue.creek && !sand ? 1 : 0];
    b.box(base, side * (160 + bank) / 2, floor - 0.25, 0, 160 - bank, 0.5, 320);
  }
  if (bank) b.box(0x225c68, 0, -0.73, 0, bank * 2, 0.16, 320);

  // Low shelves fracture into smaller stones at their feet. Replaying a seed
  // keeps each outcrop in place beyond the edge of the playing field.
  for (let row = -15; row <= 15; row++) {
    for (let col = -15; col <= 15; col++) {
      const key = Math.imul(row + 51, 73856093) ^ Math.imul(col + 47, 19349663);
      const n = key >>> 0;
      const x = col * 3.3 + (n % 23) / 10;
      const z = row * 3.1 + ((n >>> 8) % 23) / 10;
      if ((Math.abs(x) < 15 && Math.abs(z) < 8) || Math.abs(x) < bank + 1.6) continue;
      const palette = venue?.ground ?? (x < 0 ? clay : crag);
      const span = 0.5 + (n % 13) / 13, turn = (n % 11) * 0.13;
      b.piece("rock", palette[n % 3], x, floor + 0.025, z, span, 0.13, span * 0.57, 0, turn);
      b.piece("rock", palette[(n + 1) % 3], x + span * 0.56, floor + 0.03,
        z + 0.21, span * 0.41, 0.11, span * 0.31, 0, -turn);
      b.piece("rock", palette[n % 3], x - span * 0.33, floor + 0.02,
        z + 0.45, span * 0.30, 0.07, span * 0.19, 0, turn);
      if (Math.abs(x) < 21 && Math.abs(z) < 12) continue;
      if (n % 13 === 0) {
        if (venue?.creek) bluePine(b, x, z, 1.2 + n % 3 * 0.45);
        else if (!venue && x < 0) cacti(b, x, z, 0.9 + n % 3 * 0.3);
        else crystal(b, x, z, 0.85 + n % 3 * 0.24);
      } else if (n % 19 === 0) {
        formations(b, palette, [[x, z, 2.4, 1 + (n % 4) * 0.35, 1.8, n % 7]]);
      }
    }
  }
}
