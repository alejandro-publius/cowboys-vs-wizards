import * as T from "three";
import { HOLLOW_STAR_TIMING } from "./event-positions.js";
import { EFFECT_COLOR_ALPHA } from "./graphics/pixel-renderer.js";
import { zone } from "./layout.js";

const {smoothstep: smooth, lerp} = T.MathUtils;
const {release, contact, duration} = HOLLOW_STAR_TIMING;
const tau = Math.PI * 2;
const flameSegments = 6;
const clawSegments = 14;
const pulse = (time, lo, peak, hi) => smooth(time, lo, peak) * (1 - smooth(time, peak, hi));
const ground = mark => new T.Vector3(...zone(mark.side, mark.at ?? "troop", mark.slot));
const violet = {rim: 0x8b59df, edge: 0xc287ff, panel: 0x291e40, runes: 0xffd17a};
const jade = [0x317a71, 0x66eeb4, 0xcaffdf];
const amber = [0x924471, 0xf6a250, 0xffe7a7];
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
const radial = (angle, radius) => [radius * Math.sin(angle), -radius * Math.cos(angle)];
const tipAngle = index => tau * index / 5 + .14;

export function hollowStarShot(beat, time, closeup = true) {
  const from = ground(beat.from);
  const target = ground(beat.targets[0]);
  const rise = smooth(time, 230, 990);
  const cross = smooth(time, release - 115, contact + 35);
  const wide = pulse(time, release - 150, release + 274, contact + 90);
  const punch = pulse(time, contact - 1, contact + 29, contact + 127);
  const reset = smooth(time, contact + 384, duration - 45);
  const mix = smooth(time, 0, 162) * (1 - reset) * (closeup ? 1 : .88);
  if (mix < .001) return null;
  const wideSpan = Math.max(12.6, from.distanceTo(target) + 2.5);
  return {
    focus: from.lerp(target, .02 + .87 * cross).add(new T.Vector3(.12 * punch, lerp(1.32, .64, rise * (1 - cross)), .05)),
    yaw: lerp(.32, -.19, cross) + .045 * punch,
    tilt: lerp(lerp(.36, .98, rise), .37, cross),
    span: lerp(7.9, wideSpan, wide) + .18 * punch,
    mix,
  };
}

// Keep the original five-point silhouette hollow with a dark face and etched edge.
function stroke(vertices, a, b, width, divisions = 1) {
  const dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz);
  const x = -dz * width / (2 * length), z = dx * width / (2 * length);
  for (let i = 0; i < divisions; i++) {
    const ax = a[0] + dx * i / divisions, az = a[1] + dz * i / divisions;
    const bx = a[0] + dx * (i + 1) / divisions, bz = a[1] + dz * (i + 1) / divisions;
    vertices.push(ax - x, 0, az - z, ax + x, 0, az + z, bx + x, 0, bz + z,
      ax - x, 0, az - z, bx + x, 0, bz + z, bx - x, 0, bz - z);
  }
}

function litInk(color) {
  const material = new T.MeshBasicMaterial({color, side: T.DoubleSide});
  material.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace("#include <opaque_fragment>",
      "#include <opaque_fragment>\ngl_FragColor.a = " + EFFECT_COLOR_ALPHA + ";");
  };
  return material;
}

function inscribe(vertices, color, y) {
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  const mesh = new T.Mesh(geometry, litInk(color));
  mesh.position.y = y;
  return mesh;
}

function makeSeal() {
  const root = new T.Group();
  root.name = "hollow-star-seal";
  root.visible = false;

  const circles = [];
  for (const radius of [1.79, 2.39]) {
    for (let i = 0; i < 95; i++) {
      if (i % 19 > 15 && radius > 2) continue;
      stroke(circles, radial(tau * i / 95, radius), radial(tau * (i + 1) / 95, radius), radius > 2 ? .041 : .062);
    }
  }
  const rim = inscribe(circles, violet.rim, .026);
  const points = Array.from({length: 5}, (_, i) => {
    const angle = tipAngle(i);
    const outline = [radial(angle - .59, 1.32), radial(angle, 2.37), radial(angle + .59, 1.32), radial(angle, 1.49)];
    const border = [];
    const [a, b, c, d] = outline;
    const fill = inscribe([a[0], 0, a[1], b[0], 0, b[1], d[0], 0, d[1],
      b[0], 0, b[1], c[0], 0, c[1], d[0], 0, d[1]], violet.panel, .015);
    stroke(border, a, b, .064, 10);
    stroke(border, b, c, .064, 10);
    stroke(border, c, d, .045, 5);
    stroke(border, d, a, .045, 5);
    const edge = inscribe(border, violet.edge, .04);
    root.add(fill, edge);
    return {fill, edge};
  });
  const stamps = [];
  for (const [i, glyph] of glyphs.entries()) {
    const at = tau * (i + .5) / glyphs.length;
    const [x, z] = radial(at, 2.08);
    const sign = glyph.map(([u, v]) => [x + .177 * (u * Math.cos(at) + v * Math.sin(at)),
      z + .177 * (v * Math.cos(at) - u * Math.sin(at))]);
    for (let j = 1; j < sign.length; j++) stroke(stamps, sign[j - 1], sign[j], .051);
  }
  const runes = inscribe(stamps, violet.runes, .062);
  root.add(rim, runes);
  return {root, rim, points, runes};
}

function showTrace(mesh, amount) {
  mesh.visible = amount > .005;
  const total = mesh.geometry.attributes.position.count;
  mesh.geometry.setDrawRange(0, Math.ceil(total * amount / 6) * 6);
}

function ribbon(segments) {
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.BufferAttribute(new Float32Array((segments + 1) * 6), 3));
  const indices = [];
  for (let i = 0; i < segments * 2; i += 2) indices.push(i, i + 1, i + 2, i + 1, i + 3, i + 2);
  geometry.setIndex(indices);
  const mesh = new T.Mesh(geometry, litInk(0xffffff));
  mesh.frustumCulled = false;
  mesh.visible = false;
  return mesh;
}

function paintRibbon(mesh, path, normal, width) {
  const vertices = mesh.geometry.attributes.position;
  const across = new T.Vector3();
  for (let i = 0; i < path.length; i++) {
    const p = path[i];
    across.subVectors(path[Math.min(i + 1, path.length - 1)], path[Math.max(0, i - 1)])
      .cross(normal).normalize().multiplyScalar(width(i / (path.length - 1)) * .5);
    vertices.setXYZ(i * 2, p.x - across.x, p.y - across.y, p.z - across.z);
    vertices.setXYZ(i * 2 + 1, p.x + across.x, p.y + across.y, p.z + across.z);
  }
  vertices.needsUpdate = true;
  mesh.visible = true;
}

export function createWraithAttack(parent, camera, {bar, dot, movePawn, flecks, impactSparks}) {
  const seal = makeSeal();
  const light = new T.PointLight(0x89ffb5, 0, 5.6, 2);
  const flames = Array.from({length: 5}, () => [ribbon(flameSegments), ribbon(flameSegments)]);
  const claws = Array.from({length: 3}, () => [ribbon(clawSegments), ribbon(clawSegments)]);
  const strips = [...flames.flat(), ...claws.flat()];
  parent.add(seal.root, light, ...strips);
  const hit = new T.Vector3(), lamp = new T.Vector3(), right = new T.Vector3(), up = new T.Vector3();
  const size = new T.Vector3(), normal = new T.Vector3();
  let actor, chain;

  function clear() {
    seal.root.visible = false;
    chain?.rotation.set(0, 0, 0);
    light.intensity = 0;
    for (const strip of strips) strip.visible = false;
    actor = chain = null;
  }

  function kindle(center, time, strength, index) {
    const path = Array.from({length: flameSegments + 1}, (_, k) => {
      const lift = k / flameSegments;
      const bend = Math.sin(time / 153 + index * 2.1 + k * 1.87);
      return center.clone().add(new T.Vector3(.225 * bend * lift,
        (1.02 + .19 * Math.sin(index * 2)) * strength * lift, .202 * Math.cos(k * 2 + time / 171) * lift));
    });
    const [rim, core] = flames[index];
    paintRibbon(rim, path, normal, u => (.19 * (1 - u) + .012) * strength);
    paintRibbon(core, path.map(p => p.clone().addScaledVector(normal, .014)), normal,
      u => (.082 * (1 - u) + .005) * strength);
  }

  function claw(start, target, axis, cross, time, palette) {
    const age = (time - contact) / 1000;
    const life = smooth(time, release - 62, release + 75) * (1 - smooth(age, .01, .20));
    if (life <= .005) return;
    const progress = smooth(time, release, contact);
    const head = start.clone().lerp(target, progress);
    head.y += .42 * Math.sin(progress * Math.PI);
    head.addScaledVector(axis, .71 * smooth(age, 0, .25));
    const reach = lerp(.72, 3.62, smooth(progress, 0, .55));
    for (let finger = -1; finger <= 1; finger++) {
      const path = Array.from({length: clawSegments + 1}, (_, step) => {
        const u = step / clawSegments;
        const bend = Math.sin(Math.PI * u);
        const point = head.clone().addScaledVector(axis, -reach * (1 - u) ** 1.35)
          .addScaledVector(cross, (finger * (.39 + .40 * bend) + .045 * Math.sin(time / 78 + step)) * life);
        point.y += (bend * .62 + finger * .48 - .31 * (1 - u)) * life;
        return point;
      });
      const [rim, core] = claws[finger + 1];
      paintRibbon(rim, path, normal, u => (.030 + .43 * Math.sin(Math.PI * u)) * life);
      paintRibbon(core, path.map(p => p.clone().addScaledVector(normal, .023)), normal,
        u => (.006 + .20 * Math.sin(Math.PI * u) ** 1.47) * life);
    }
    flecks(head, age + .064, [palette[0], violet.edge, palette[2]], 6);
  }

  function draw(token, origin, target, time, captured) {
    if (!token) return;
    if (actor !== token) {
      clear();
      actor = token;
      chain = token.model.getObjectByName("lantern-chain");
      hit.copy(target);
      light.color.setHex(captured ? 0xffad56 : 0x89ffb5);
      const palette = captured ? amber : jade;
      for (const [rim, core] of flames) {
        rim.material.color.setHex(palette[1]);
        core.material.color.setHex(palette[2]);
      }
      for (const [rim, core] of claws) {
        rim.material.color.setHex(palette[1]);
        core.material.color.setHex(palette[2]);
      }
    }
    for (const strip of strips) strip.visible = false;
    normal.setFromMatrixColumn(camera.matrixWorld, 2);
    const palette = captured ? amber : jade;
    const axis = hit.clone().sub(origin).setY(0).normalize();
    const cross = new T.Vector3(-axis.z, 0, axis.x);
    const charge = smooth(time, 125, release - 140);
    const recoil = pulse(time, release - 30, release + 91, contact + 258);
    movePawn(token, axis.x * (.28 * recoil - .11 * charge), .16 * pulse(time, 65, 1010, 2300) + .09 * recoil,
      axis.z * .28 * recoil, -axis.x * .20 * recoil, axis.x * (.22 * charge - .31 * recoil));
    chain?.rotation.set(-.30 * charge + .29 * recoil, 0, axis.x * (.38 * recoil - .17 * charge));
    const art = token.model.getObjectByName("captured-wraith-art");
    if (art) {
      art.getWorldPosition(lamp);
      art.getWorldScale(size);
      right.setFromMatrixColumn(camera.matrixWorld, 0);
      up.setFromMatrixColumn(camera.matrixWorld, 1);
      lamp.addScaledVector(right, size.x * .365).addScaledVector(up, size.y * -.10);
    } else {
      chain?.getObjectByName("lantern-flame")?.getWorldPosition(lamp);
    }
    light.position.copy(lamp);
    light.intensity = (2.5 + 8.2 * charge + 5.4 * recoil) * (1 - smooth(time, contact + 235, duration));

    const recede = 1 - smooth(time, release + 169, contact + 379);
    seal.root.visible = recede > .006;
    seal.root.position.set(origin.x, .181, origin.z);
    seal.root.scale.setScalar(1 - .18 * (1 - recede));
    showTrace(seal.rim, smooth(time, 78, 1160) * recede);
    showTrace(seal.runes, smooth(time, 345, 1140) * recede);
    seal.runes.rotation.y = time * .00039;

    const launch = origin.clone().addScaledVector(axis, .55).setY(.77);
    const feeding = smooth(time, release - 131, release + 96);
    for (let i = 0; i < seal.points.length; i++) {
      const at = tipAngle(i);
      const grow = smooth(time, 164 + i * 96, 562 + i * 96);
      const {fill, edge} = seal.points[i];
      fill.visible = grow > .55 && recede > .32;
      showTrace(edge, grow * recede);
      const strength = smooth(time, 647 + 105 * i, 841 + 105 * i) * (1 - smooth(time, release + 35, release + 205));
      if (strength <= .003) continue;
      const [x, z] = radial(at, 2.13);
      const vein = origin.clone().add(new T.Vector3(x, .215, z)).lerp(launch, feeding * .82);
      kindle(vein, time, strength, i);
    }

    claw(launch, hit, axis, cross, time, palette);
    const age = (time - contact) / 1000;
    if (age < 0 || age > .58) return;
    impactSparks(hit, age * .9, palette, .89);
    flecks(hit, age - .045, [0x866585, palette[0], palette[2]], 11);
    const burst = 1 - smooth(age, .025, .38);
    for (let i = 0; i < 13 && burst > 0; i++) {
      const angle = i * 2.39996;
      const direction = new T.Vector3(Math.cos(angle), .40 + .72 * Math.sin(angle), Math.sin(angle));
      const base = hit.clone().addScaledVector(direction, .29 + age * 3.91);
      const end = base.clone().addScaledVector(direction, (.26 + .15 * (i % 3)) * burst);
      bar(base, end, palette[i % 3], .104 * burst);
    }
    if (age > .035) {
      const dust = hit.clone().setY(.23);
      for (let i = 0; i < 7; i++) {
        const angle = i * 2.39996 + .4;
        const reach = age * (2.7 + .32 * i);
        const point = dust.clone().add(new T.Vector3(Math.cos(angle) * reach, .4 * Math.sin(age * 4), Math.sin(angle) * reach));
        dot("chip", 0x655875, point, .33 * (1 - age / .59), .16, .19, age * 5, angle, i * .6);
      }
    }
  }
  return {draw, clear};
}
