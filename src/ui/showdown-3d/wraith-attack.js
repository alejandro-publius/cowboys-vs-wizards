import * as T from "three";
import { HOLLOW_STAR_TIMING } from "./event-positions.js";
import { EFFECT_COLOR_ALPHA } from "./graphics/pixel-renderer.js";
import { zone } from "./layout.js";
import { createSpectralHand } from "./wraith-hand.js";

const {smoothstep: smooth, lerp} = T.MathUtils;
const {release, contact, duration} = HOLLOW_STAR_TIMING;
const tau = Math.PI * 2;
const flameSegments = 6;
const shadowSegments = 14;
const arrival = release + 398;
const liftStart = arrival + 302;
const dropStart = contact - 154;
const vertical = new T.Vector3(0, 1, 0);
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
  const cross = smooth(time, release - 90, arrival + 123);
  const wide = pulse(time, release - 138, release + 191, arrival + 143);
  const reveal = smooth(time, arrival - 42, arrival + 286);
  const lifting = pulse(time, liftStart, dropStart, contact);
  const punch = pulse(time, contact - 1, contact + 29, contact + 127);
  const reset = smooth(time, contact + 384, duration - 45);
  const mix = smooth(time, 0, 162) * (1 - reset) * (closeup ? 1 : .88);
  if (mix < .001) return null;
  const wideSpan = Math.max(13.9, from.distanceTo(target) + 4.1);
  const height = lerp(lerp(1.38, .66, rise), 1.52 + .62 * lifting, reveal);
  return {
    focus: from.lerp(target, .025 + .947 * cross).add(new T.Vector3(.13 * punch, height - .18 * punch, .10 - .22 * reveal)),
    yaw: lerp(.35, -.31, cross) + .06 * punch,
    tilt: lerp(lerp(.36, .98, rise), .32, reveal) + .073 * punch,
    span: lerp(8.1 + .6 * reveal, wideSpan, wide) + .32 * punch,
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
  const impactSeal = makeSeal();
  impactSeal.root.name = "hollow-star-impact-seal";
  const hand = createSpectralHand(parent, litInk);
  const light = new T.PointLight(0x89ffb5, 0, 5.6, 2);
  const flames = Array.from({length: 5}, () => [ribbon(flameSegments), ribbon(flameSegments)]);
  const shadows = Array.from({length: 3}, () => [ribbon(shadowSegments), ribbon(shadowSegments)]);
  const strips = [...flames.flat(), ...shadows.flat()];
  parent.add(seal.root, impactSeal.root, light, ...strips);
  const hit = new T.Vector3(), lamp = new T.Vector3(), right = new T.Vector3(), up = new T.Vector3();
  const size = new T.Vector3(), normal = new T.Vector3();
  let actor;

  function clear() {
    seal.root.visible = false;
    impactSeal.root.visible = false;
    hand.clear();
    light.intensity = 0;
    for (const strip of strips) strip.visible = false;
    actor = null;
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

  function stretchShadow(start, target, axis, cross, time) {
    const progress = smooth(time, release - 52, arrival);
    const life = smooth(time, release - 77, release + 59) * (1 - smooth(time, arrival + 34, arrival + 243));
    if (life <= .005) return;
    const head = start.clone().lerp(target, progress);
    const reach = lerp(.51, 3.48, smooth(progress, 0, .42));
    for (let lane = -1; lane <= 1; lane++) {
      const path = Array.from({length: shadowSegments + 1}, (_, step) => {
        const u = step / shadowSegments;
        const spread = lane * (.17 + .63 * Math.sin(Math.PI * u));
        return head.clone().addScaledVector(axis, -reach * (1 - u))
          .addScaledVector(cross, spread + .19 * Math.sin(step * 1.15 + lane * 3 + time / 137))
          .setY(.188 + (lane + 1) * .009);
      });
      const [rim, core] = shadows[lane + 1];
      paintRibbon(rim, path, vertical, u => (.018 + .57 * Math.sin(Math.PI * u)) * life);
      paintRibbon(core, path.map(p => p.clone().addScaledVector(vertical, .006)), vertical,
        u => (.012 + .50 * Math.sin(Math.PI * u)) * life);
    }
  }

  function draw(token, victim, origin, target, time, captured) {
    if (!token) return;
    if (actor !== token) {
      clear();
      actor = token;
      hit.copy(target);
      light.color.setHex(captured ? 0xffad56 : 0x89ffb5);
      const palette = captured ? amber : jade;
      hand.tint(palette);
      for (const [rim, core] of flames) {
        rim.material.color.setHex(palette[1]);
        core.material.color.setHex(palette[2]);
      }
      for (const [rim, core] of shadows) {
        rim.material.color.setHex(violet.rim);
        core.material.color.setHex(violet.panel);
      }
    }
    for (const strip of strips) strip.visible = false;
    normal.setFromMatrixColumn(camera.matrixWorld, 2);
    const palette = captured ? amber : jade;
    const axis = hit.clone().sub(origin).setY(0).normalize();
    const cross = new T.Vector3(-axis.z, 0, axis.x);
    const charge = smooth(time, 125, release - 140);
    const recoil = pulse(time, release - 30, release + 91, arrival + 74)
      + .46 * pulse(time, contact - 139, contact, contact + 331);
    movePawn(token, axis.x * (.28 * recoil - .11 * charge), .16 * pulse(time, 65, 1010, 2300) + .09 * recoil,
      axis.z * .28 * recoil, -axis.x * .20 * recoil, axis.x * (.22 * charge - .31 * recoil));
    const art = token.model.getObjectByName("wraith-art");
    if (art) {
      art.getWorldPosition(lamp);
      art.getWorldScale(size);
      right.setFromMatrixColumn(camera.matrixWorld, 0);
      up.setFromMatrixColumn(camera.matrixWorld, 1);
      lamp.addScaledVector(right, size.x * .365).addScaledVector(up, size.y * -.10);
    } else lamp.copy(origin).setY(1.13);
    light.position.copy(lamp);
    light.intensity = (2.5 + 8.2 * charge + 5.4 * recoil) * (1 - smooth(time, contact + 235, duration));

    const recede = 1 - smooth(time, release + 169, arrival + 237);
    seal.root.visible = recede > .006;
    seal.root.position.set(origin.x, .181, origin.z);
    seal.root.scale.setScalar(1 - .18 * (1 - recede));
    showTrace(seal.rim, smooth(time, 78, 1160) * recede);
    showTrace(seal.runes, smooth(time, 345, 1140) * recede);
    seal.runes.rotation.y = time * .00039;

    const launch = origin.clone().addScaledVector(axis, .44).setY(.19);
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

    const feet = hit.clone().setY(.19);
    stretchShadow(launch, feet, axis, cross, time);
    const rise = smooth(time, arrival - 26, arrival + 287);
    const curl = smooth(time, arrival + 258, dropStart) * (1 - smooth(time, contact + 13, contact + 291));
    const drop = smooth(time, dropStart, contact);
    const lift = smooth(time, liftStart, dropStart - 24) * (1 - drop);
    const disappear = smooth(time, contact + 81, contact + 532);
    hand.draw(feet, axis, rise, curl, lift, drop, disappear);
    if (victim && time < contact) {
      movePawn(victim, axis.x * .27 * lift, .94 * lift, axis.z * .27 * lift - .11 * lift, -.38 * axis.x * lift);
    }

    const imprint = smooth(time, arrival - 115, arrival + 164) * (1 - disappear);
    impactSeal.root.visible = imprint > .006;
    impactSeal.root.position.copy(feet).setY(.183);
    impactSeal.root.scale.setScalar(.91 + .135 * pulse(time, contact - 12, contact + 34, contact + 219));
    showTrace(impactSeal.rim, imprint);
    showTrace(impactSeal.runes, imprint);
    impactSeal.runes.rotation.y = -time * .00031;
    for (const {fill, edge} of impactSeal.points) {
      fill.visible = imprint > .51;
      showTrace(edge, imprint);
    }

    const age = (time - contact) / 1000;
    if (age < 0 || age > .58) return;
    const strike = feet.clone().setY(.48);
    impactSparks(strike, age * .9, palette, .89);
    flecks(strike, age - .045, [0x866585, palette[0], palette[2]], 11);
    const burst = 1 - smooth(age, .025, .38);
    for (let i = 0; i < 13 && burst > 0; i++) {
      const angle = i * 2.39996;
      const direction = new T.Vector3(Math.cos(angle), .40 + .72 * Math.sin(angle), Math.sin(angle));
      const base = strike.clone().addScaledVector(direction, .29 + age * 3.91);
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
