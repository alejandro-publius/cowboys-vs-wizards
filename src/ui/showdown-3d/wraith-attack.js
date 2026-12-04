import * as T from "three";
import { SHADOW_SKULL_TIMING } from "./event-positions.js";
import { EFFECT_COLOR_ALPHA } from "./graphics/pixel-renderer.js";
import { createShadowSkull } from "./shadow-skull.js";
import { zone } from "./layout.js";

const {smoothstep: smooth, lerp} = T.MathUtils;
const {release, contact, duration} = SHADOW_SKULL_TIMING;
const tau = Math.PI * 2;
const ground = mark => new T.Vector3(...zone(mark.side, mark.at ?? "troop", mark.slot));
const pulse = (t, lo, peak, hi) => smooth(t, lo, peak) * (1 - smooth(t, peak, hi));
const spirit = [0x3c9475, 0x77e7ae, 0xdcffe1];
const glyphs = [
  [[-1, 0], [0, -1], [1, 0], [0, 1], [-1, 0]],
  [[0, 1], [0, -1], [1, 0], [0, 0.2]],
  [[-1, -0.6], [0, 0.2], [1, -0.6], [0, 0.2], [0, 1]],
  [[-1, 1], [0, -1], [1, 1]],
  [[-1, -1], [1, -1], [0, 0], [1, 1], [-1, 1]],
  [[0, -1], [-1, 0], [1, 0], [0, 1]],
  [[-1, -1], [0, 0], [1, -1], [0, 0], [0.7, 1]],
  [[-1, 1], [-1, -0.6], [1, 0.4], [1, -1]],
];
const radial = (angle, radius) => [radius * Math.cos(angle), radius * Math.sin(angle)];

export function shadowSkullShot(beat, time, closeup = true) {
  const from = ground(beat.from);
  const target = ground(beat.targets[0]);
  const summon = smooth(time, 280, 1110);
  const cross = smooth(time, release - 86, contact + 77);
  const wide = pulse(time, release - 138, release + 281, contact + 150);
  const impact = pulse(time, contact - 5, contact + 29, contact + 142);
  const mix = smooth(time, 0, 148) * (1 - smooth(time, contact + 365, duration - 54)) * (closeup ? 1 : .89);
  if (mix < .001) return null;
  const spread = Math.max(13.8, from.distanceTo(target) + 3.7);
  return {
    focus: from.lerp(target, .089 + .84 * cross)
      .add(new T.Vector3(.16 * impact, 1.22 + .58 * summon * (1 - .47 * cross) - .135 * impact, .21)),
    yaw: lerp(.43, -.33, cross) + .06 * impact,
    tilt: lerp(lerp(.58, .43, summon), .29, cross),
    span: lerp(8.1 + .47 * summon, spread, wide) + .42 * impact,
    mix,
  };
}

function stroke(vertices, a, b, width, parts = 1) {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const length = Math.hypot(dx, dz);
  const x = -dz * width / (2 * length), z = dx * width / (2 * length);
  for (let i = 0; i < parts; i++) {
    const ax = a[0] + dx * i / parts, az = a[1] + dz * i / parts;
    const bx = a[0] + dx * (i + 1) / parts, bz = a[1] + dz * (i + 1) / parts;
    vertices.push(ax - x, 0, az - z, ax + x, 0, az + z, bx + x, 0, bz + z,
      ax - x, 0, az - z, bx + x, 0, bz + z, bx - x, 0, bz - z);
  }
}

function etched(vertices, color, y) {
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  const material = new T.MeshBasicMaterial({color, side: T.DoubleSide});
  material.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace("#include <opaque_fragment>",
      "#include <opaque_fragment>\ngl_FragColor.a = " + EFFECT_COLOR_ALPHA + ";");
  };
  const mesh = new T.Mesh(geometry, material);
  mesh.position.y = y;
  return mesh;
}

function showLine(mesh, fraction) {
  mesh.visible = fraction > .005;
  const total = mesh.geometry.attributes.position.count;
  mesh.geometry.setDrawRange(0, Math.ceil(fraction * total / 6) * 6);
}

function makeSeal() {
  const root = new T.Group();
  root.name = "shadow-skull-seal";
  root.visible = false;
  const rims = [], spokes = [], signs = [];
  for (const radius of [1.39, 1.88, 2.31, 2.42]) {
    for (let i = 0; i < 108; i++) {
      if (radius > 2.4 && i % 18 > 14) continue;
      stroke(rims, radial(tau * i / 108, radius), radial(tau * (i + 1) / 108, radius), radius > 2 ? .038 : .051);
    }
  }
  for (let i = 0; i < 6; i++) {
    const turn = i * tau / 6 - .21;
    stroke(spokes, radial(turn, 1.77), radial(turn + tau / 3, 1.77), .048, 13);
    const [x, z] = radial(turn, 2.46);
    const [a, b] = radial(turn + Math.PI / 2, .11);
    stroke(spokes, [x - a, z - b], radial(turn, 2.61), .046);
    stroke(spokes, radial(turn, 2.61), [x + a, z + b], .046);
  }
  for (let i = 0; i < 16; i++) {
    const turn = tau * (i + .5) / 16;
    const [x, z] = radial(turn, 2.09);
    const sign = glyphs[i % glyphs.length].map(([a, b]) => [
      x + .116 * (-a * Math.sin(turn) + b * Math.cos(turn)),
      z + .116 * (a * Math.cos(turn) + b * Math.sin(turn)),
    ]);
    for (let j = 1; j < sign.length; j++) stroke(signs, sign[j - 1], sign[j], .034);
  }
  root.add(etched(rims, 0xb281f2, .012), etched(spokes, 0x92d8b5, .024), etched(signs, 0xe1bafc, .036));
  return root;
}

function smokeTexture() {
  const width = 48;
  const pixels = new Uint8Array(width * width * 4);
  for (let y = 0; y < width; y++) for (let x = 0; x < width; x++) {
    const u = (x + .5) * 2 / width - 1, v = (y + .5) * 2 / width - 1;
    const falloff = 1 - smooth(Math.hypot(u, v), .13, 1);
    const curl = .53 + .26 * Math.sin(u * 10 + 2.2 * Math.cos(v * 8)) + .19 * Math.sin(v * 19 + u * 11);
    const i = (y * width + x) * 4;
    pixels[i] = pixels[i + 1] = pixels[i + 2] = 255;
    pixels[i + 3] = Math.round(255 * falloff * curl);
  }
  const map = new T.DataTexture(pixels, width, width);
  map.magFilter = map.minFilter = T.LinearFilter;
  map.needsUpdate = true;
  return map;
}

export function createWraithAttack(parent, camera, {bar, dot, movePawn, flecks, impactSparks}) {
  const seal = makeSeal();
  const skull = createShadowSkull(parent);
  const light = new T.PointLight(0x87ffbe, 0, 5.4, 2);
  const map = smokeTexture();
  const smoke = Array.from({length: 16}, (_, i) => {
    const wisp = new T.Sprite(new T.SpriteMaterial({
      map, color: i % 3 === 0 ? 0x548f62 : i % 2 ? 0x66438b : 0x442d6b,
      transparent: true, depthWrite: false, opacity: 0,
    }));
    wisp.visible = false;
    return wisp;
  });
  parent.add(seal, light, ...smoke);
  const hit = new T.Vector3(), right = new T.Vector3(), up = new T.Vector3();
  const lamp = new T.Vector3(), size = new T.Vector3();
  let actor;

  function clear() {
    actor = null;
    seal.visible = false;
    skull.clear();
    light.intensity = 0;
    for (const wisp of smoke) wisp.visible = false;
  }

  function draw(token, origin, target, time) {
    if (!token) return;
    if (actor !== token) {
      clear();
      actor = token;
      hit.copy(target);
    }
    const t = time / 1000;
    const age = (time - contact) / 1000;
    const forward = hit.clone().sub(origin).setY(0).normalize();
    const ritual = origin.clone().addScaledVector(forward, 1.24).add(new T.Vector3(0, .181, .22));
    const forwardYaw = Math.atan2(forward.x, forward.z);
    const gather = pulse(time, 137, 982, release + 79);
    const recoil = pulse(time, release - 87, release + 84, release + 456);
    movePawn(token, forward.x * (-.19 * gather + .28 * recoil), .18 * gather + .07 * recoil,
      forward.z * .16 * recoil, -.16 * forward.x * recoil);

    const fade = 1 - smooth(time, release + 228, contact + 472);
    seal.visible = fade > .008;
    seal.position.copy(ritual);
    seal.scale.setScalar(1 + .045 * gather - .12 * (1 - fade));
    const [rim, frame, runes] = seal.children;
    showLine(rim, smooth(time, 45, 628) * fade);
    showLine(frame, smooth(time, 230, 967) * fade);
    showLine(runes, smooth(time, 290, 1128) * fade);
    runes.rotation.y = t * .42;

    const arise = smooth(time, 485, 1158);
    const charge = pulse(time, 1140, 1595, release + 224);
    const travel = smooth(time, release, contact);
    const presence = smooth(time, 478, 850) * (1 - smooth(time, contact + 20, contact + 209));
    const end = hit.clone().addScaledVector(forward, -.58);
    const head = ritual.clone().setY(lerp(.56, 2.52, arise)).lerp(end, travel);
    head.y += .105 * Math.sin(4.1 * t) * (1 - travel) + .56 * Math.sin(Math.PI * travel);
    const open = .18 + .38 * arise + .43 * smooth(time, release - 226, release + 189);
    const bite = open * (1 - smooth(time, contact - 130, contact));
    const scale = lerp(.35, .94, arise) + .14 * Math.sin(Math.PI * travel) + .08 * charge;
    const yaw = lerp(.32, forwardYaw * .81, smooth(time, release - 224, release + 422));
    skull.draw(head, scale, yaw, .045 * Math.sin(5.8 * t) + .14 * travel, bite, t, presence, charge + .64 * pulse(age, -.05, .028, .16));

    const art = token.model.getObjectByName("wraith-art");
    art.getWorldPosition(lamp);
    art.getWorldScale(size);
    right.setFromMatrixColumn(camera.matrixWorld, 0);
    up.setFromMatrixColumn(camera.matrixWorld, 1);
    lamp.addScaledVector(right, .365 * size.x).addScaledVector(up, -.10 * size.y);
    light.position.copy(lamp).lerp(head, arise);
    light.intensity = (1.9 + arise * 5.8 + charge * 3.65) * fade;

    const haze = smooth(time, 164, 823) * (1 - smooth(time, contact + 110, duration - 24));
    for (const [i, wisp] of smoke.entries()) {
      const angle = i * 2.39996 + t * (.48 + .09 * (i % 4));
      const following = i >= 7 ? smooth(time, release + i * 8, contact + 121) : 0;
      const veil = i >= 12;
      const p = veil ? head.clone() : ritual.clone().lerp(head, .68 * following);
      const radius = veil ? .85 + .10 * (i % 3) : lerp(1.18 + .135 * (i % 6), .56 + .083 * (i % 5), following);
      p.add(new T.Vector3(Math.cos(angle) * radius, (veil ? -.30 : .35) + .145 * (i % 3) + .17 * Math.sin(angle * 2),
        Math.sin(angle) * radius - (veil ? .28 : 0)));
      wisp.position.copy(p);
      wisp.scale.set(1.64 + .29 * (i % 4) + .42 * following, .86 + .21 * (i % 4), 1);
      wisp.material.rotation = Math.sin(angle) * .38 + i * .19;
      wisp.material.opacity = haze * (veil ? .34 * arise : .54 + .086 * (i % 3)) * (1 - following * .22);
      wisp.visible = haze > .008;
    }

    const spiral = smooth(time, 325, 971) * (1 - smooth(time, contact - 30, contact + 187));
    for (let i = 0; i < 28 && spiral > .005; i++) {
      const phase = (i / 28 + t * (.31 + i % 3 * .03)) % 1;
      const angle = tau * (phase * 1.39 + i * .382);
      const radius = lerp(1.68, .90, phase) * (1 - .38 * travel);
      const p = head.clone().add(new T.Vector3(radius * Math.cos(angle), phase * 2.36 - 1.17, radius * Math.sin(angle)));
      const tail = p.clone().add(new T.Vector3(.24 * Math.sin(angle), -.12, -.24 * Math.cos(angle)));
      const glint = (.034 + .022 * (i % 4)) * spiral;
      bar(tail, p, i % 3 ? spirit[1] : 0xc19cf1, glint * .58);
      dot("shard", spirit[i % 3], p, glint * 1.46, glint, glint, t * 3, angle, i);
    }

    if (age < 0 || age > .53) return;
    impactSparks(hit, age * .93, spirit, 1.16);
    flecks(hit, age - .039, [0x755d9d, 0x4a976e, spirit[2]], 10);
    const shatter = 1 - smooth(age, .052, .50);
    for (let i = 0; i < 18 && shatter > .005; i++) {
      const turn = i * 2.39996;
      const out = new T.Vector3(Math.cos(turn), .15 + .61 * Math.sin(turn * 2), Math.sin(turn));
      const at = hit.clone().addScaledVector(out, .31 + age * (2.25 + .12 * i)).addScaledVector(forward, age * .96);
      at.y = Math.max(.25, at.y + age * .72 - age * age * 3.1);
      const part = (.113 + .036 * (i % 5)) * shatter;
      dot("chip", spirit[i % 3], at, part, part * 1.78, part * .73, age * 7 + i, turn * 2, age * 8);
    }
  }
  return {draw, clear};
}
