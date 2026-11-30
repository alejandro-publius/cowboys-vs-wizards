// Boot Hill's second row of scenery shares the board's flat-shaded, instanced parts.
import * as T from "three";
import { bluePine } from "./landmarks.js";

function storefront(b, x, z, name, paint, trim, height) {
  const timber = 0x584037,
    boards = 0xa78060;
  b.box(paint, x, height / 2 - 0.15, z, 3.35, height, 1.85);
  for (let i = 0; i < 12; i++)
    b.box(i % 3 ? paint : trim, x - 1.51 + i * 0.275, height * 0.52, z + 0.94, 0.245, height, 0.08);
  b.box(trim, x, height + 0.1, z + 0.91, 3.46, 0.54, 0.22);
  b.box(timber, x, height + 0.4, z + 0.91, 3.63, 0.13, 0.3);
  b.sign(name, x, height + 0.13, z + 1.04, 2.74, 0.47, "#513a35", "#f4d399");
  b.box(boards, x, 0.02, z + 1.45, 3.72, 0.25, 1.28);
  b.box(timber, x - 0.38, 0.8, z + 1.01, 0.57, 1.38, 0.12);
  for (const dx of [-1.05, 0.77]) {
    b.box(timber, x + dx, 1.02, z + 1.02, 0.68, 0.72, 0.13);
    b.glow("box", 0xe9b96c, x + dx, 1.04, z + 1.1, 0.49, 0.5, 0.03);
    b.box(timber, x + dx, 1.04, z + 1.13, 0.055, 0.52, 0.04);
  }
  b.box(trim, x, 1.86, z + 1.53, 3.78, 0.17, 1.3, 0.12);
  for (const dx of [-1.59, 1.59]) b.box(timber, x + dx, 0.96, z + 1.98, 0.12, 1.79, 0.12);
  for (const [dx, dz] of [
    [1.22, 1.5],
    [0.66, 1.77],
  ]) {
    b.box(boards, x + dx, 0.41, z + dz, 0.48, 0.5, 0.48);
    b.box(timber, x + dx, 0.42, z + dz + 0.25, 0.52, 0.055, 0.04, 0, 0, 0.64);
  }
  b.box(timber, x + 0.18, 1.49, z + 1.17, 0.16, 0.28, 0.19);
  b.glow("box", 0xffcb73, x + 0.18, 1.47, z + 1.28, 0.11, 0.17, 0.035);
}

export function crossingDistrict(b) {
  storefront(b, -8.1, -12.55, "FEED & GRAIN", 0x77624d, 0x516468, 2.3);
  storefront(b, -4.35, -13.16, "DRY GOODS", 0x8c5044, 0xb7865c, 2.65);
  // Wheel ruts fork off the bridge and curve toward the loading porch.
  for (let i = 0; i < 23; i++) {
    const t = i / 22,
      x = -3.65 - t * 8.3,
      z = -11.8 + 1.97 * Math.sin(t * 2.05);
    for (const offset of [-0.42, 0.42])
      b.box(0x956d51, x, -0.123, z + offset, 0.46, 0.035, 0.11, 0, 0.36 * Math.cos(t * 2.05));
  }
  for (const x of [-10.3, -8.75]) b.box(0x674638, x, 0.43, -9.7, 0.12, 1.12, 0.12);
  b.box(0x8f6a4d, -9.52, 0.76, -9.7, 1.78, 0.14, 0.13);
  b.box(0x735541, -9.5, 0.12, -9.23, 1.4, 0.47, 0.51);
  b.box(0x548086, -9.5, 0.37, -9.23, 1.19, 0.028, 0.32);

  const gx = 4.55,
    gz = -10.55;
  // The courtyard sits below its curb, with the far tower framed by the arch.
  b.box(0x384855, gx, -0.06, gz - 2.8, 4.45, 0.16, 5.35);
  for (let row = 0; row < 7; row++)
    for (let col = 0; col < 5; col++)
      b.box(
        (row + col) % 3 ? 0x526473 : 0x667787,
        gx + (col - 2) * 0.73,
        0.037,
        gz - row * 0.7,
        0.69,
        0.09,
        0.66,
      );
  for (const dx of [-1.52, 1.52]) {
    b.box(0x373b54, gx + dx, 0.32, gz, 1.12, 0.74, 1.11);
    for (let i = 0; i < 5; i++)
      b.box(i % 2 ? 0x798196 : 0x677484, gx + dx, 0.84 + i * 0.41, gz, 0.83, 0.38, 0.87);
    b.box(0xa2a9ac, gx + dx, 2.68, gz, 1.03, 0.24, 1.06);
    b.box(0x4d536a, gx + dx, 0.43, gz - 2.3, 0.61, 1.06, 4.12);
  }
  // Wedge-shaped voussoirs follow a semicircle around a genuinely open passage.
  for (let i = 0; i < 11; i++) {
    const a = ((i + 0.5) * Math.PI) / 11;
    b.box(
      i === 5 ? 0xb5abb0 : i % 2 ? 0x89909e : 0x747f93,
      gx + 1.53 * Math.cos(a),
      2.47 + 1.53 * Math.sin(a),
      gz,
      0.47,
      0.57,
      0.88,
      0,
      0,
      a - Math.PI / 2,
    );
  }
  const tx = gx - 0.87,
    tz = gz - 4.55;
  b.piece("round", 0x4f576e, tx, 1.8, tz, 2.0, 3.84, 2.0);
  b.piece("cone", 0x465969, tx, 4.26, tz, 2.65, 1.35, 2.65);
  for (const y of [1.13, 2.35, 3.16]) {
    b.box(0x303449, tx, y, tz + 1, 0.42, 0.78, 0.1);
    b.glow("box", 0xe3ba8a, tx, y, tz + 1.06, 0.2, 0.51, 0.04);
  }
  for (const [x, z, h] of [
    [1.45, -14.7, 3.1],
    [2.2, -16.3, 4.5],
    [6.7, -16, 4.2],
    [7.9, -14.6, 3.4],
  ])
    bluePine(b, x, z, h);

  // Low silhouettes frame the camera's near corners, beyond the troop rows.
  for (const x of [-15.7, -13.8, -11.9, -10]) b.box(0x513b35, x, 0.56, 13.1, 0.25, 1.43, 0.28);
  for (const y of [0.33, 0.86]) b.box(0x73523c, -12.85, y, 13.1, 6.0, 0.18, 0.14);
  for (let i = 0; i < 6; i++) {
    const x = 18.2 + i * 0.82,
      z = 12.5 + Math.sin(i * 0.7) * 0.3;
    b.box(0x49515d, x, 0.1, z, 0.8, 0.53, 0.83, 0, i * 0.04);
    if (i !== 2 && i !== 5) b.box(0x626879, x + 0.12, 0.54, z, 0.69, 0.36, 0.74, 0, i * 0.1);
  }
}

export function crossingMotion(b, island) {
  const x = -2.65,
    z = -11.1;
  for (const dx of [-0.38, 0.38])
    for (const dz of [-0.32, 0.32])
      b.box(0x675045, x + dx * 0.64, 1.15, z + dz * 0.64, 0.11, 2.78, 0.11, -dz * 0.42, 0, dx * 0.42);
  b.box(0x826f58, x, 2.47, z, 0.83, 0.21, 0.83);
  const rotor = new T.Group();
  rotor.position.set(x, 3.0, z + 0.3);
  const blade = new T.BoxGeometry(0.19, 0.66, 0.075);
  const iron = new T.MeshStandardMaterial({ color: 0x8b9592, roughness: 0.85 });
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5,
      vane = new T.Mesh(blade, iron);
    vane.position.set(-0.53 * Math.sin(a), 0.53 * Math.cos(a), 0);
    vane.rotation.set(0, 0.28, a);
    rotor.add(vane);
  }
  b.piece("round", 0x654a38, x, 2.96, z, 0.25, 0.94, 0.25);
  b.piece("round", 0x9e8064, x, 3, z + 0.36, 0.28, 0.14, 0.28, Math.PI / 2);
  island.add(rotor);

  const glint = new T.Group();
  glint.position.set(4.55, 0.1, -10.65);
  const light = new T.MeshBasicMaterial({
    color: 0xb0ddd7,
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
  });
  const strip = new T.BoxGeometry(0.12, 0.014, 0.62);
  for (const [dx, dz] of [
    [-0.28, 0],
    [0.06, -0.3],
    [0.32, 0.14],
  ]) {
    const reflection = new T.Mesh(strip, light);
    reflection.position.set(dx, 0, dz);
    reflection.rotation.y = 0.52;
    glint.add(reflection);
  }
  island.add(glint);
  return (ms) => {
    rotor.rotation.z = ms * 0.0004;
    glint.position.x = 4.55 + 0.6 * Math.sin(ms * 0.00067);
    light.opacity = 0.22 + 0.15 * Math.cos(ms * 0.00067);
  };
}
