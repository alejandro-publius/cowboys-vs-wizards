import * as T from "three";
import { makeBoardCardModel } from "./card-models.js";
import { CANTEEN_SHOOTOUT_TIMING as timing } from "./event-positions.js";

const { smoothstep: ease, lerp } = T.MathUtils;
const plank = new T.BoxGeometry(1, 1, 1);
const boards = [0x8d533d, 0xa36a49, 0x955b45, 0xae7450].map(color =>
  new T.MeshStandardMaterial({ color, roughness: 0.9 }));
const posts = new T.MeshStandardMaterial({ color: 0x65403a, roughness: 0.9 });
const trim = new T.MeshStandardMaterial({ color: 0xc29562, roughness: 0.84 });
const roof = new T.MeshStandardMaterial({ color: 0x674149, roughness: 0.92 });
const glass = new T.MeshBasicMaterial({ color: 0xd5a068 });
const dark = new T.MeshStandardMaterial({ color: 0x3c2a33, roughness: 0.92 });

function timber(root, material, x, y, z, w, h, d) {
  const mesh = new T.Mesh(plank, material);
  mesh.position.set(x, y, z);
  mesh.scale.set(w, h, d);
  mesh.castShadow = mesh.receiveShadow = !material.isMeshBasicMaterial;
  root.add(mesh);
  return mesh;
}

function sign() {
  const glyphs = {
    S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
    A: ["01110", "11011", "10001", "11111", "10001", "10001", "10001"],
    L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
    O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
    N: ["10001", "11001", "11001", "10101", "10011", "10011", "10001"],
  };
  const width = 43, height = 13;
  const pixels = new Uint8Array(width * height * 4);
  const ink = (x, y, color) => pixels.set([...color, 255], (y * width + x) * 4);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    ink(x, y, x === 1 || x === width - 2 || y === 1 || y === height - 2 ? [175, 113, 67] : [77, 43, 40]);
  }
  [..."SALOON"].forEach((letter, i) => {
    glyphs[letter].forEach((row, y) => [...row].forEach((pixel, x) => {
      if (pixel === "1") ink(4 + i * 6 + x, height - 4 - y, [252, 205, 128]);
    }));
  });
  const texture = new T.DataTexture(pixels, width, height);
  texture.colorSpace = T.SRGBColorSpace;
  texture.needsUpdate = true;
  const panel = new T.Mesh(new T.PlaneGeometry(2.57, 0.66), new T.MeshBasicMaterial({ map: texture }));
  panel.name = "canteen-saloon-sign";
  panel.position.set(0, 3.28, 0.192);
  return panel;
}

function building(room) {
  for (let i = 0; i < 10; i++) {
    const y = 0.18 + i * 0.281;
    timber(room, boards[(i + 1) % 4], 0, y, -2.86, 5.18, 0.267, 0.14);
    for (const side of [-1, 1]) {
      timber(room, boards[i % 4], side * 1.84, y, -0.08, 1.51, 0.269, 0.19);
      timber(room, boards[(i + 2) % 4], side * 2.57, y, -1.44, 0.19, 0.269, 2.77);
    }
  }
  for (const side of [-1, 1]) {
    timber(room, posts, side * 2.59, 1.48, 0.005, 0.20, 2.98, 0.26);
    timber(room, posts, side * 2.59, 1.48, -2.85, 0.20, 2.98, 0.26);
    timber(room, posts, side * 1.86, 1.54, 0.075, 0.96, 1.09, 0.136);
    timber(room, glass, side * 1.86, 1.54, 0.158, 0.73, 0.83, 0.034);
    timber(room, posts, side * 1.86, 1.54, 0.185, 0.060, 0.87, 0.047);
    timber(room, posts, side * 1.86, 1.55, 0.189, 0.76, 0.063, 0.047);
    timber(room, trim, side * 1.86, 0.987, 0.154, 1.04, 0.084, 0.19);
    timber(room, boards[3], side * 2.34, 0.61, 0.43, 0.37, 0.58, 0.40);
    timber(room, posts, side * 2.34, 0.89, 0.43, 0.40, 0.07, 0.43);
  }
  timber(room, dark, 0, 1.34, -2.48, 2.15, 2.58, 0.12);
  timber(room, posts, 0, 0.085, -0.08, 5.57, 0.165, 1.24);
  timber(room, trim, 0, 0.033, 0.626, 3.05, 0.065, 0.26);
  for (let row = 0; row < 11; row++) {
    timber(room, boards[row % 4], (row - 5) * 0.489, 0.17, -0.07, 0.476, 0.053, 1.21);
  }
  timber(room, roof, 0, 2.92, -1.52, 5.52, 0.154, 3.41).rotation.x = -0.083;
  timber(room, posts, 0, 2.84, -0.075, 5.41, 0.124, 0.33);
  timber(room, roof, 0, 3.27, -0.004, 4.36, 0.831, 0.25);
  timber(room, trim, 0, 3.71, 0.004, 4.57, 0.11, 0.32);
  timber(room, posts, 0, 3.25, 0.145, 2.89, 0.777, 0.084);
  for (const side of [-1, 1]) {
    const finial = timber(room, trim, side * 1.84, 3.27, 0.154, 0.16, 0.16, 0.058);
    finial.rotation.z = Math.PI / 4;
  }
  room.add(sign());
}

function smokeTexture() {
  const size = 48;
  const bytes = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = (x + 0.5) / size * 2 - 1, v = (y + 0.5) / size * 2 - 1;
    const body = 1 - Math.min(
      Math.hypot(u * 1.23, v * 1.09),
      Math.hypot((u - 0.36) * 1.58, (v + 0.15) * 1.58),
      Math.hypot((u + 0.37) * 1.62, (v - 0.19) * 1.67),
    );
    const grain = Math.sin(u * 21 + Math.sin(v * 37)) * Math.cos(v * 19 - u * 12);
    const alpha = ease(body + grain * 0.09, 0.12, 0.72) * (1 - ease(Math.hypot(u, v), 0.61, 0.98));
    bytes.set([255, 255, 255, Math.round(241 * alpha)], (y * size + x) * 4);
  }
  const texture = new T.DataTexture(bytes, size, size);
  texture.magFilter = T.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

function puffs(set) {
  const map = smokeTexture();
  return Array.from({ length: 32 }, (_, i) => {
    const entrance = i < 22;
    const n = entrance ? i : i - 22;
    const material = new T.SpriteMaterial({
      map,
      color: entrance ? (i % 3 ? 0xc9a486 : 0xa28681) : 0xb89173,
      opacity: 0,
      depthWrite: false,
    });
    const sprite = new T.Sprite(material);
    sprite.visible = false;
    set.add(sprite);
    return { sprite, n, entrance };
  });
}

function updatePuff({ sprite, n, entrance }, time) {
  const start = entrance ? timing.smoke + (n % 6) * 52 : timing.kick + (n % 5) * 39;
  const age = (time - start) / (entrance ? 1370 + n % 5 * 135 : 720 + n % 4 * 67);
  sprite.visible = age > 0 && age < 1;
  if (!sprite.visible) return;
  const side = n % 2 ? 1 : -1;
  const spread = entrance ? (0.27 + n % 9 * 0.254) : (0.17 + n % 4 * 0.24);
  const curl = Math.sin(age * 5.3 + n * 1.3);
  const lift = entrance ? 0.29 + n % 5 * 0.124 + age * (2.1 + n % 4 * 0.58)
    : 0.20 + age * (0.55 + n % 4 * 0.25);
  sprite.position.set(side * (spread + age * (entrance ? 0.83 : 1.77)) + curl * age * 0.23, lift,
    0.47 + n % 3 * 0.41 + age * (entrance ? 0.77 : 1.62));
  const width = (entrance ? 1.39 + n % 4 * 0.39 : 0.66 + n % 4 * 0.16) * (0.7 + age * 1.22);
  sprite.scale.set(width, width * (entrance ? 0.86 : 0.68), 1);
  const clearDoorway = entrance ? 1 - ease(time, timing.reveal + 90, timing.kick - 95) : 1;
  sprite.material.opacity = (entrance ? 0.59 : 0.56) * ease(age, 0, 0.15) * (1 - ease(age, 0.47, 1)) * clearDoorway;
  sprite.material.rotation = n * 0.49 + curl * 0.25 + age * side * 0.38;
}

function cast(set) {
  return ["cowboy-sheriff", "cowboy-ranger"].map((id, i) => {
    const { model, rig } = makeBoardCardModel(id);
    model.name = id;
    model.scale.multiplyScalar(i ? 0.89 : 0.92);
    model.visible = false;
    set.add(model);
    return {
      model, rig, side: i ? -1 : 1, delay: i * 132,
      legs: ["ranger-far-leg", "ranger-near-leg"].map(name => model.getObjectByName(name)),
      weapon: model.getObjectByName("draw-arm"),
    };
  });
}

function flank({ model, rig, side, delay, legs, weapon }, time, retire) {
  const start = timing.kick + 190 + delay;
  const move = ease(time, start, start + 650);
  const spread = ease(move, 0.31, 0.94);
  const pace = ease(time, start, start + 155) * (1 - ease(time, start + 408, start + 650));
  const ready = ease(move, 0.58, 1);
  const beat = (time - start) * 0.017;
  model.visible = time > timing.reveal + delay * 0.27 && retire < 0.95;
  if (!model.visible) return;
  model.position.set(
    side * lerp(0.37, 1.77 - 0.1 * side, spread),
    0.075 + Math.abs(Math.sin(beat)) * 0.082 * pace - 0.93 * retire,
    lerp(-1.41 - delay / 640, 1.39 + 0.16 * side, move) - 0.20 * retire,
  );
  model.rotation.y = (rig ? 0.44 - Math.PI / 2 : 0) + side * (0.26 - 0.35 * ready);
  if (rig) {
    rig.pose({ time: (time - start) * 0.00155, stride: pace, aim: 0.74 * ready, brace: 0.58 * ready });
  } else {
    legs[0].rotation.x = Math.sin(beat) * 0.68 * pace;
    legs[1].rotation.x = -Math.sin(beat) * 0.68 * pace;
    weapon.rotation.x = 0.18 + 0.78 * ready;
    weapon.rotation.z = Math.sin(beat) * 0.09 * pace - 0.16 * ready;
  }
}

export function createCanteenSaloon(set, room) {
  room.name = "canteen-saloon";
  building(room);
  const smoke = puffs(set);
  const posse = cast(set);
  return function draw(time, retire) {
    const rise = ease(time, timing.doors, timing.reveal);
    room.visible = rise > 0 && retire < 0.998;
    room.position.y = -3.49 * (1 - rise) - 3.20 * retire;
    for (const tuft of smoke) updatePuff(tuft, time);
    for (const member of posse) flank(member, time, retire);
  };
}
